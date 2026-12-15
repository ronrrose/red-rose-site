import {
  RefusedError,
  defaultDeps,
  errorCode,
  isTlsCertError,
  requestOnce,
  resolvePublic,
  vetUrl,
  MAX_REDIRECTS,
  type HopResponse,
  type NetDeps,
} from "@/lib/security-check/safe-fetch";
import { baseDomain, parseTarget, TARGET_REFUSAL_MESSAGES } from "@/lib/security-check/target";
import {
  asciiLower,
  checkAccessibility,
  checkFindability,
  checkPrivacy,
  checkSecurity,
  checkSpeed,
  parseRobots,
  readPage,
  type HttpOutcome,
  type HttpsOutcome,
  type LinkFact,
  type PageFacts,
  type RobotsEvidence,
  type SitemapEvidence,
} from "@/lib/website-check/checks";
import { detectTrackers } from "@/lib/website-check/trackers";
import { fetchPageSpeed, PAGESPEED_TIMEOUT_MS as PSI_TIMEOUT_MS } from "@/lib/website-check/pagespeed";
import { gradeFor, scoreChecks, strengths, topFindings } from "@/lib/website-check/scoring";
import type { PageKind, PageRead, SiteRequestRecord, SpeedMeasure, WebsiteCheckResult } from "@/lib/website-check/types";

/**
 * Run the Complimentary Practice Website Check against one hostname.
 *
 * Every request to the practice's site, and nothing else
 * (tests/website-check-scan.test.ts checks the request log against this list):
 *   1. GET https://host/, following at most 3 redirects, every hop re-vetted
 *      (up to 1.5 MB).
 *   2. One GET http://host/, not followed, only to see whether plain HTTP
 *      visits are sent to HTTPS. When HTTPS does not work at all, this is the
 *      page the checks read.
 *   3. GET https://host/robots.txt (up to 64 KB).
 *   4. GET https://host/sitemap.xml (up to 16 KB, only whether it exists
 *      matters). Skipped when robots.txt already names a sitemap.
 *   5. At most 3 more pages on the same site, picked from homepage links:
 *      one booking, portal, patient forms or contact page each, in that order
 *      of priority (up to 1 MB each).
 * Requests 3 to 5 follow at most 3 redirects and only while the redirect
 * stays on the same site (the host or its www twin). Every request goes
 * through the Security Check's SSRF fences (lib/security-check/safe-fetch.ts)
 * after parseTarget, inside a 20 second budget. Only GET is ever sent: no
 * HEAD probes, no logins, no forms submitted, no other path. Links that leave
 * the site are recorded as hostnames and never fetched.
 *
 * The only other call is Google PageSpeed Insights (pagespeed.ts), to
 * Google's fixed API host, in parallel with the site requests.
 */

export type WebsiteCheckOptions = {
  deps?: NetDeps;
  now?: Date;
  /** Time budget for requests to the practice's site. */
  budgetMs?: number;
  /** Measures speed and accessibility with Google PageSpeed Insights. Injected in tests. */
  pagespeed?: (url: string) => Promise<SpeedMeasure | null>;
};

export type WebsiteCheckOutcome =
  | { ok: true; result: WebsiteCheckResult }
  | { ok: false; reason: "invalid_target" | "refused" | "not_found"; message: string };

/** Site requests stop at 20 s; PageSpeed Insights runs alongside, up to 40 s. */
export const WEBSITE_CHECK_BUDGET_MS = 20_000;
export const PAGESPEED_TIMEOUT_MS = PSI_TIMEOUT_MS;

export const HOMEPAGE_MAX_BYTES = 1_500_000;
export const ROBOTS_MAX_BYTES = 64_000;
export const SITEMAP_MAX_BYTES = 16_000;
export const PAGE_MAX_BYTES = 1_000_000;
export const MAX_EXTRA_PAGES = 3;
const MAX_EXTERNAL_HOSTS = 5;

const REDIRECTS = [301, 302, 303, 307, 308];

const MESSAGES = {
  refused: "That address points to a private or reserved network, so we cannot check it.",
  notFound: "We could not find that website. Check the spelling and try again.",
  unreachable: "We could not load that website's homepage. Check the address, make sure the site is up, and try again.",
  certificate:
    "That website's security certificate did not check out, so browsers warn visitors and we could not read the page safely. Ask your web host to renew it, then run the check again.",
  errorStatus:
    "That website answered with an error, so we could not read its homepage. If it opens in your browser, it may be turning away automated checks.",
};

export async function runWebsiteCheck(raw: string, opts: WebsiteCheckOptions = {}): Promise<WebsiteCheckOutcome> {
  const target = parseTarget(raw);
  if (!target.ok) {
    return { ok: false, reason: "invalid_target", message: TARGET_REFUSAL_MESSAGES[target.reason] };
  }
  const deps = opts.deps ?? defaultDeps;
  const now = opts.now ?? new Date();
  const host = target.host;

  // Vet once up front so a refused name gets a clear answer, no requests and
  // no PageSpeed call.
  try {
    await resolvePublic(host, deps);
  } catch (err) {
    if (err instanceof RefusedError && err.code === "blocked_address") {
      return { ok: false, reason: "refused", message: MESSAGES.refused };
    }
    return { ok: false, reason: "not_found", message: MESSAGES.notFound };
  }

  const measure = opts.pagespeed ?? ((u: string) => fetchPageSpeed(u, { timeoutMs: PAGESPEED_TIMEOUT_MS }));
  // Never rejects, and never holds the check past the PageSpeed timeout.
  const speedPromise = withTimeout(
    Promise.resolve()
      .then(() => measure(`https://${host}/`))
      .catch(() => null),
    PAGESPEED_TIMEOUT_MS + 1000
  );

  const log: SiteRequestRecord[] = [];
  const deadlineAt = Date.now() + (opts.budgetMs ?? WEBSITE_CHECK_BUDGET_MS);
  const site = siteHosts(host);
  const onSite = (u: URL) => site.has(u.hostname);
  const base = { deps, deadlineAt, log };

  // Round one, in parallel: the homepage over HTTPS, one plain HTTP request, robots.txt.
  const [httpsHome, httpProbe, robotsGet] = await Promise.all([
    get(`https://${host}/`, { ...base, follow: true, maxBytes: HOMEPAGE_MAX_BYTES }),
    get(`http://${host}/`, { ...base, follow: false, maxBytes: HOMEPAGE_MAX_BYTES }),
    get(`https://${host}/robots.txt`, { ...base, follow: true, stayOn: onSite, maxBytes: ROBOTS_MAX_BYTES }),
  ]);

  let httpsOutcome: HttpsOutcome;
  let home: HopResponse | null = null;
  if (httpsHome.ok) {
    httpsOutcome = "ok";
    if (httpsHome.final.status < 400 && !REDIRECTS.includes(httpsHome.final.status)) home = httpsHome.final;
  } else {
    httpsOutcome = isTlsCertError(httpsHome.error) ? "certificate" : errorCode(httpsHome.error) === "TIMEOUT" ? "timeout" : "unreachable";
  }
  const httpOutcome = classifyHttp(httpProbe);
  if (!home && httpProbe.ok && httpOutcome === "serves_page") home = httpProbe.final;

  if (!home) {
    const message =
      httpsOutcome === "certificate" ? MESSAGES.certificate : httpsHome.ok && httpsHome.final.status >= 400 ? MESSAGES.errorStatus : MESSAGES.unreachable;
    return { ok: false, reason: "not_found", message };
  }

  const homeUrl = new URL(home.url);
  const homeHtml = home.body.toString("utf8");
  const homeFacts = readPage(homeHtml, home.body.length);
  const plan = planPages(homeFacts.links, homeUrl.toString(), host, homeFacts.iframes);
  const robots = robotsEvidence(robotsGet);
  const robotsNamesSitemap = robots.status === "found" && parseRobots(robots.text).sitemaps > 0;

  // Round two, in parallel: the sitemap (unless robots.txt names one) and up to three pages.
  const [sitemapGet, pageGets] = await Promise.all([
    robotsNamesSitemap
      ? Promise.resolve(null)
      : get(`https://${host}/sitemap.xml`, { ...base, follow: true, stayOn: onSite, maxBytes: SITEMAP_MAX_BYTES }),
    Promise.all(plan.pages.map((p) => get(p.url, { ...base, follow: true, stayOn: onSite, maxBytes: PAGE_MAX_BYTES }))),
  ]);
  const sitemap: SitemapEvidence = robotsNamesSitemap ? "named" : sitemapEvidence(sitemapGet);

  const external = plan.externalBooking.slice();
  const homePath = SAFE_PATH.test(homeUrl.pathname) ? homeUrl.pathname : "/";
  const pages: PageRead[] = [{ kind: "home", path: homePath, status: home.status, bytes: home.body.length, trackers: detectTrackers(homeHtml) }];
  const pageStates: Array<"read" | "elsewhere" | "failed"> = ["read"];
  const extraFacts: Array<{ kind: PageKind; facts: PageFacts | null }> = [];
  plan.pages.forEach((p, i) => {
    const g = pageGets[i];
    let facts: PageFacts | null = null;
    let read: PageRead = { kind: p.kind, path: p.path, status: null, bytes: null, trackers: [] };
    if (g.ok) {
      read.status = g.final.status;
      if (g.leftSite) {
        // A same-site link that redirects to a booking or portal vendor.
        const h = safeExternalHost(g.leftSite);
        if (h && (p.kind === "booking" || p.kind === "portal") && !external.includes(h) && !site.has(h)) external.push(h);
      } else if (g.final.status < 400 && !REDIRECTS.includes(g.final.status)) {
        const html = g.final.body.toString("utf8");
        facts = readPage(html, g.final.body.length);
        read = { ...read, bytes: g.final.body.length, trackers: detectTrackers(html) };
      }
    }
    pages.push(read);
    pageStates.push(g.ok && g.leftSite ? "elsewhere" : facts ? "read" : "failed");
    extraFacts.push({ kind: p.kind, facts });
  });
  const externalBooking = external.slice(0, MAX_EXTERNAL_HOSTS);

  const speed = await speedPromise;

  const checks = [
    checkAccessibility({ home: homeFacts, pages: extraFacts, speed }),
    checkSpeed({ home: homeFacts, speed }),
    checkPrivacy({ pages: pages.map((p, i) => ({ kind: p.kind, trackers: p.trackers, state: pageStates[i] })), externalBooking }),
    checkFindability({ home: homeFacts, headers: home.headers, robots, sitemap, speed }),
    checkSecurity({ https: httpsOutcome, http: httpOutcome, homeProtocol: homeUrl.protocol as "https:" | "http:", headers: home.headers }),
  ];

  const score = scoreChecks(checks);
  const findings = topFindings(checks);
  return {
    ok: true,
    result: {
      version: 1,
      kind: "website",
      host,
      domain: baseDomain(host),
      scannedAt: now.toISOString(),
      score,
      grade: gradeFor(score),
      checks,
      findings,
      strengths: strengths(checks, findings.length),
      pages,
      externalBooking,
      speed,
      requests: log,
      pageUrl: homeUrl.toString(),
    },
  };
}

function withTimeout<T>(p: Promise<T | null>, ms: number): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), ms);
    (timer as { unref?: () => void }).unref?.();
  });
  return Promise.race([p, timeout]).finally(() => clearTimeout(timer));
}

/* ── Requests ───────────────────────────────────────────────────────────── */

type GetOptions = {
  deps: NetDeps;
  deadlineAt: number;
  log: SiteRequestRecord[];
  maxBytes: number;
  /** Follow redirects (at most MAX_REDIRECTS). */
  follow: boolean;
  /** When set, a redirect is followed only if its target passes; otherwise we stop and report where it went. */
  stayOn?: (u: URL) => boolean;
};

type GetOutcome = { ok: true; final: HopResponse; leftSite: URL | null } | { ok: false; error: unknown };

/** GET through the SSRF fenced client, logging every request made. Never throws. */
async function get(startUrl: string, o: GetOptions): Promise<GetOutcome> {
  let current = startUrl;
  for (let hop = 0; ; hop++) {
    let r: HopResponse;
    try {
      r = await requestOnce(current, { method: "GET", deps: o.deps, deadlineAt: o.deadlineAt, maxBytes: o.maxBytes });
    } catch (err) {
      o.log.push({ method: "GET", url: current, status: null, error: err instanceof RefusedError ? `refused: ${err.code}` : errorCode(err) });
      return { ok: false, error: err };
    }
    o.log.push({ method: "GET", url: r.url, status: r.status });
    const loc = r.headers.location;
    if (!o.follow || !REDIRECTS.includes(r.status) || typeof loc !== "string") return { ok: true, final: r, leftSite: null };
    if (hop >= MAX_REDIRECTS) return { ok: false, error: new RefusedError("too_many_redirects", `More than ${MAX_REDIRECTS} redirects`) };
    let next: URL;
    try {
      next = vetUrl(loc, r.url);
    } catch (err) {
      return { ok: false, error: err };
    }
    if (o.stayOn && !o.stayOn(next)) return { ok: true, final: r, leftSite: next };
    current = next.toString();
  }
}

function classifyHttp(g: GetOutcome): HttpOutcome {
  if (!g.ok) return "no_answer";
  const r = g.final;
  const loc = r.headers.location;
  if (REDIRECTS.includes(r.status) && typeof loc === "string") {
    try {
      return new URL(loc, r.url).protocol === "https:" ? "to_https" : "redirect_other";
    } catch {
      return "redirect_other";
    }
  }
  if (r.status >= 300 && r.status < 400) return "redirect_other";
  return r.status < 400 ? "serves_page" : "error_status";
}

/** Judged by the body, not the content type: some hosts label a real robots.txt as text/html. */
function looksLikeHtml(r: HopResponse): boolean {
  return /<(?:!doctype\s+html|html|head|body)\b/i.test(r.body.subarray(0, 4096).toString("utf8"));
}

function robotsEvidence(g: GetOutcome): RobotsEvidence {
  if (!g.ok || g.leftSite) return { status: "unknown" };
  const r = g.final;
  if (r.status === 404 || r.status === 410) return { status: "missing" };
  // A 200 that is really an HTML page is a site answering every path, not a robots.txt.
  if (r.status === 200) return looksLikeHtml(r) ? { status: "missing" } : { status: "found", text: r.body.toString("utf8") };
  return { status: "unknown" };
}

function sitemapEvidence(g: GetOutcome | null): SitemapEvidence {
  if (!g || !g.ok || g.leftSite) return "unknown";
  const r = g.final;
  if (r.status === 404 || r.status === 410) return "missing";
  if (r.status !== 200) return "unknown";
  const type = String(r.headers["content-type"] ?? "").toLowerCase();
  if (type.includes("xml") || /<(?:urlset|sitemapindex)\b/i.test(r.body.toString("utf8"))) return "found";
  // A 200 HTML page at /sitemap.xml is a "page not found" page in disguise.
  return looksLikeHtml(r) ? "missing" : "found";
}

/* ── Page discovery ─────────────────────────────────────────────────────── */

export type ExtraPageKind = Exclude<PageKind, "home">;

export type PagePlan = {
  /** At most three same-site pages to read, one per kind. */
  pages: Array<{ kind: ExtraPageKind; url: string; path: string }>;
  /** Booking or portal hosts that leave the site. Never fetched. */
  externalBooking: string[];
};

/** Priority order when there are more kinds than room. */
export const PAGE_PRIORITY: ExtraPageKind[] = ["booking", "portal", "forms", "contact"];

const KIND_WORDS: Record<ExtraPageKind, RegExp> = {
  booking: /\bbook|appointment|\bschedul|\breserv/,
  portal: /\bportal\b|patient[\s_-]*log[\s_-]*in|\bmy[\s_-]?chart\b|\blog[\s_-]?in\b|\bsign[\s_-]?in\b/,
  forms: /new[\s_-]*patient|patient[\s_-]*forms?\b|\bforms\b|\bintake\b|\bregistration\b/,
  contact: /\bcontact/,
};

/** Booking and portal vendors practices link out to. Matched on whole hostname labels. */
const VENDOR_HOST = /(?:^|[.-])(?:zocdoc|nexhealth|localmed|solutionreach|getweave|weave|patientpop|mychart|athenahealth|healow|phreesia|modmed)(?:[.-]|$)/;

/** A hostname we are willing to show: plain DNS labels and a public name. */
const SAFE_HOST = /^(?=.{4,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;

/** A path we are willing to request and show: no query, no odd characters. */
const SAFE_PATH = /^\/[A-Za-z0-9\-._~/%]{0,150}$/;
const PAGE_EXTENSION = /\.(?:html?|php|aspx?|jsp|shtml|cfm)$/i;
const SKIP_PATH = /\/wp-(?:admin|login)|\/(?:cart|checkout|logout|feed)\b/i;

/** The host and its www twin. */
export function siteHosts(host: string): Set<string> {
  const out = new Set([host]);
  if (host.startsWith("www.") && host.split(".").length > 2) out.add(host.slice(4));
  else out.add(`www.${host}`);
  return out;
}

function safeExternalHost(u: URL): string | null {
  const h = u.hostname.toLowerCase();
  if (!SAFE_HOST.test(h)) return null;
  const t = parseTarget(h);
  return t.ok && t.host === h ? h : null;
}

function kindsOf(text: string): Set<ExtraPageKind> {
  const t = asciiLower(text);
  return new Set(PAGE_PRIORITY.filter((k) => KIND_WORDS[k].test(t)));
}

function safeDecode(s: string): string {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

/**
 * Choose which same-site pages to read and which outside booking or portal
 * hosts to list, from the homepage's links. Pure, for tests.
 */
export function planPages(links: LinkFact[], homeUrl: string, host: string, iframes: string[] = []): PagePlan {
  const base = new URL(homeUrl);
  const site = siteHosts(host);
  const candidates: Array<{ kinds: Set<ExtraPageKind>; url: string; path: string }> = [];
  const external: string[] = [];
  const addExternal = (h: string | null) => {
    if (h && !site.has(h) && !external.includes(h)) external.push(h);
  };

  for (const link of links) {
    const href = link.href.trim();
    if (!href || href.startsWith("#") || /^(?:mailto|tel|sms|javascript|data):/i.test(href)) continue;
    let u: URL;
    try {
      u = new URL(href, base);
    } catch {
      continue;
    }
    if (u.protocol !== "https:" && u.protocol !== "http:") continue;
    if (u.port !== "" || u.username || u.password) continue;
    const kinds = kindsOf(`${safeDecode(u.pathname)} ${link.words}`);

    if (!site.has(u.hostname)) {
      // The homepage itself lives off the site (a redirect to another name): its own links are not ours to list.
      if (u.hostname === base.hostname) continue;
      const h = safeExternalHost(u);
      if (h && (VENDOR_HOST.test(h) || kinds.has("booking") || kinds.has("portal"))) addExternal(h);
      continue;
    }
    if (!kinds.size) continue;
    const path = u.pathname;
    if (!SAFE_PATH.test(path) || SKIP_PATH.test(path)) continue;
    if (path === "/" || path === base.pathname) continue;
    const last = path.split("/").pop() ?? "";
    if (last.includes(".") && !PAGE_EXTENSION.test(last)) continue;
    const url = `${u.protocol}//${u.hostname}${path}`;
    const existing = candidates.find((c) => c.url === url);
    if (existing) {
      kinds.forEach((k) => existing.kinds.add(k));
      continue;
    }
    candidates.push({ kinds, url, path });
  }

  for (const src of iframes) {
    try {
      const h = safeExternalHost(new URL(src, base));
      if (h && VENDOR_HOST.test(h)) addExternal(h);
    } catch {
      // not a URL
    }
  }

  const pages: PagePlan["pages"] = [];
  for (const kind of PAGE_PRIORITY) {
    if (pages.length >= MAX_EXTRA_PAGES) break;
    const pick = candidates.find((c) => c.kinds.has(kind) && !pages.some((p) => p.url === c.url));
    if (pick) pages.push({ kind, url: pick.url, path: pick.path });
  }
  return { pages, externalBooking: external.slice(0, MAX_EXTERNAL_HOSTS) };
}
