import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import http from "node:http";
import { readFileSync } from "node:fs";
import type { AddressInfo } from "node:net";
import { isBlockedAddress } from "@/lib/security-check/ip";
import type { NetDeps } from "@/lib/security-check/safe-fetch";
import { MAX_EXTRA_PAGES, PAGESPEED_TIMEOUT_MS, WEBSITE_CHECK_BUDGET_MS, runWebsiteCheck } from "@/lib/website-check/scan";
import { fetchPageSpeed, pageSpeedRequestUrl, parsePageSpeed } from "@/lib/website-check/pagespeed";
import { gradeFor, scoreChecks } from "@/lib/website-check/scoring";
import type { SpeedMeasure, WebsiteCheckResult } from "@/lib/website-check/types";

/**
 * End to end through the real SSRF fenced client (lib/security-check/
 * safe-fetch.ts) against two local fake servers, so no test touches the
 * network. safe-fetch speaks TLS to https:// addresses; to keep it in the
 * loop without certificates, node:https is swapped for plain HTTP here and
 * NetDeps.portFor sends "https" to one local server and "http" to the other.
 * Everything else (URL vetting, DNS vetting, address pinning, redirects, byte
 * caps, the request log) is the production code path.
 */
vi.mock("node:https", async () => {
  const actual = await vi.importActual<typeof import("node:http")>("node:http");
  const request = (options: http.RequestOptions, cb?: (res: http.IncomingMessage) => void) => actual.request({ ...options, protocol: "http:" }, cb);
  return { default: { request }, request };
});

type Scheme = "https" | "http";
type Handler = (req: http.IncomingMessage, res: http.ServerResponse) => void;

const seen: Array<{ scheme: Scheme; method: string; host: string; path: string }> = [];
let routes: Record<string, Handler> = {};
const servers: Partial<Record<Scheme, http.Server>> = {};
const ports: Record<Scheme, number> = { https: 0, http: 0 };

function serve(scheme: Scheme): http.Server {
  return http.createServer((req, res) => {
    const host = String(req.headers.host ?? "");
    const path = req.url ?? "";
    seen.push({ scheme, method: req.method ?? "", host, path });
    const handler = routes[`${scheme}://${host}${path}`];
    if (handler) return handler(req, res);
    res.writeHead(404, { "Content-Type": "text/html" });
    res.end("<html><body><h1>Not found</h1></body></html>");
  });
}

beforeAll(async () => {
  for (const scheme of ["https", "http"] as const) {
    const s = serve(scheme);
    await new Promise<void>((r) => s.listen(0, "127.0.0.1", () => r()));
    servers[scheme] = s;
    ports[scheme] = (s.address() as AddressInfo).port;
  }
});
afterAll(() => {
  for (const s of Object.values(servers)) {
    s?.closeAllConnections?.();
    s?.close();
  }
});
beforeEach(() => {
  seen.length = 0;
  routes = {};
  delete process.env.PAGESPEED_API_KEY;
});

const LOCAL_HOSTS = new Set(["smile-dental.com", "www.smile-dental.com", "plain-practice.com", "www.plain-practice.com", "busy-practice.com", "www.busy-practice.com"]);

const deps = (): NetDeps => ({
  resolve: async (h) => (LOCAL_HOSTS.has(h) ? [{ address: "127.0.0.1", family: 4 }] : []),
  isBlocked: (a) => (a === "127.0.0.1" ? false : isBlockedAddress(a)),
  portFor: (p) => (p === "https:" ? ports.https : ports.http),
});

const GOOD_HEADERS = {
  "Strict-Transport-Security": "max-age=63072000; includeSubDomains",
  "Content-Security-Policy": "default-src 'self'; frame-ancestors 'self'",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "SAMEORIGIN",
};

const html =
  (body: string, headers: Record<string, string> = {}, status = 200): Handler =>
  (_req, res) => {
    res.writeHead(status, { "Content-Type": "text/html; charset=utf-8", ...headers });
    res.end(body);
  };
const text =
  (body: string, type: string): Handler =>
  (_req, res) => {
    res.writeHead(200, { "Content-Type": type });
    res.end(body);
  };
const redirect =
  (location: string, status = 301): Handler =>
  (_req, res) => {
    res.writeHead(status, { Location: location });
    res.end();
  };
const hangUp: Handler = (req) => req.socket.destroy();

/** Words that only ever appear inside the fake pages. If one reaches a result, page text leaked. */
const CANARY = "Zanzibarquill";

const DENTIST_LD = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "Dentist",
  name: `${CANARY} Dental`,
  telephone: "+1-555-0100",
  address: { "@type": "PostalAddress", streetAddress: "1 Main St" },
});

const SMILE_HOME = `<!doctype html><html lang="en"><head>
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${CANARY} Dental, family dentist</title>
<meta name="description" content="${CANARY} family dentistry.">
<script type="application/ld+json">${DENTIST_LD}</script>
<script async src="https://www.googletagmanager.com/gtag/js?id=G-TEST1"></script>
</head><body><h1>${CANARY} Dental</h1><img src="/team.jpg" alt="${CANARY} team">
<nav>
<a href="/book-online">Book online ${CANARY}</a>
<a href="/patient-portal">Patient portal</a>
<a href="/new-patients">New patients</a>
<a href="/contact">Contact</a>
<a href="/book-online?utm_source=nav">Book now</a>
<a href="/schedule">Schedule a visit</a>
<a href="/blog/visit-us">${CANARY} blog</a>
<a href="https://www.zocdoc.com/practice/smile-dental-1">Book on Zocdoc</a>
<a href="mailto:hi@smile-dental.com">Email us</a>
</nav></body></html>`;

const BOOKING = `<!doctype html><html lang="en"><head><title>Book</title>
<script>!function(f,b,e,v){f.fbq=function(){};}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','42');</script>
</head><body><h1>Book</h1><form><input name="${CANARY}" placeholder="Your name"><label for="p">Phone</label><input id="p" type="tel"></form></body></html>`;

const FORMS = `<!doctype html><html lang="en"><head><title>New patients</title></head><body><h1>Forms</h1>
<form><label>Name <input name="n"></label></form></body></html>`;

function smileSite(robots = "User-agent: *\nDisallow: /wp-admin/\n\nUser-agent: GPTBot\nDisallow: /\n") {
  routes = {
    "https://smile-dental.com/": redirect("https://www.smile-dental.com/"),
    "https://www.smile-dental.com/": html(SMILE_HOME, GOOD_HEADERS),
    "http://smile-dental.com/": redirect("https://www.smile-dental.com/"),
    "https://smile-dental.com/robots.txt": redirect("https://www.smile-dental.com/robots.txt"),
    "https://www.smile-dental.com/robots.txt": text(robots, "text/plain"),
    "https://smile-dental.com/sitemap.xml": redirect("https://www.smile-dental.com/sitemap.xml"),
    "https://www.smile-dental.com/sitemap.xml": text('<?xml version="1.0"?><urlset></urlset>', "application/xml"),
    "https://www.smile-dental.com/book-online": html(BOOKING),
    "https://www.smile-dental.com/patient-portal": redirect("https://portal.vendor-ehr.com/login", 302),
    "https://www.smile-dental.com/new-patients": html(FORMS),
    "https://www.smile-dental.com/contact": html("<html><body>contact</body></html>"),
  };
}

const SPEED: SpeedMeasure = {
  source: "pagespeed",
  performance: 92,
  accessibility: 95,
  seo: 100,
  lcpMs: 1900,
  cls: 0.02,
  tbtMs: 80,
  field: { lcpMs: 2100, inpMs: 150, cls: 0.03 },
  failingAudits: [],
};

const fakeSpeed = () => vi.fn(async (url: string) => (url ? SPEED : null));

/** Every string a visitor can see in a result, for the copy rules. */
function visibleStrings(r: WebsiteCheckResult): string[] {
  return [
    ...r.checks.flatMap((c) => [c.label, c.summary, ...c.details, ...c.findings.map((f) => f.detail ?? "")]),
    ...r.findings.flatMap((f) => [f.title, f.why, f.fix, f.detail ?? ""]),
    ...r.strengths.flatMap((s) => [s.title, s.summary]),
    ...r.externalBooking,
    ...r.pages.map((p) => p.path),
  ];
}

describe("runWebsiteCheck against a fake practice site", () => {
  it("returns a sane result: version 1, kind website, score and grade consistent", async () => {
    smileSite();
    const pagespeed = fakeSpeed();
    const out = await runWebsiteCheck("https://Smile-Dental.com/", { deps: deps(), pagespeed, budgetMs: 8000, now: new Date("2026-12-14T15:00:00Z") });
    expect(out.ok).toBe(true);
    if (!out.ok) return;
    const r = out.result;

    expect(r).toMatchObject({ version: 1, kind: "website", host: "smile-dental.com", domain: "smile-dental.com", scannedAt: "2026-12-14T15:00:00.000Z" });
    expect(r.pageUrl).toBe("https://www.smile-dental.com/");
    expect(r.score).toBe(scoreChecks(r.checks));
    expect(r.grade).toBe(gradeFor(r.score));
    expect(r.speed).toEqual(SPEED);
    expect(pagespeed).toHaveBeenCalledTimes(1);
    expect(pagespeed).toHaveBeenCalledWith("https://smile-dental.com/");

    const status = Object.fromEntries(r.checks.map((c) => [c.id, c.status]));
    expect(status).toEqual({ accessibility: "fail", speed: "pass", privacy: "fail", findability: "warn", security: "pass" });
    expect(r.checks.map((c) => c.id)).toEqual(["accessibility", "speed", "privacy", "findability", "security"]);
    expect(r.score).toBe(45);
    expect(r.grade).toBe("F");

    const privacy = r.checks.find((c) => c.id === "privacy")!;
    expect(privacy.findings).toEqual([
      { id: "trackers_on_booking", severity: "fail", detail: "Meta Pixel on the booking page" },
      { id: "trackers_on_public", severity: "warn", detail: "Google Analytics" },
    ]);
    expect(r.checks.find((c) => c.id === "accessibility")!.findings).toEqual([{ id: "a11y_inputs_no_label", severity: "fail", detail: "1 field on the booking page" }]);
    expect(r.checks.find((c) => c.id === "findability")!.findings).toEqual([{ id: "robots_blocks_ai", severity: "warn", detail: "GPTBot" }]);

    // Top findings: fails first, heavier check first, three to five.
    expect(r.findings.map((f) => f.id)).toEqual(["a11y_inputs_no_label", "trackers_on_booking", "trackers_on_public", "robots_blocks_ai"]);
    expect(r.findings.every((f) => f.title && f.why && f.fix)).toBe(true);
    expect(r.strengths).toEqual([]);

    expect(r.pages).toEqual([
      { kind: "home", path: "/", status: 200, bytes: Buffer.byteLength(SMILE_HOME), trackers: ["Google Analytics"] },
      { kind: "booking", path: "/book-online", status: 200, bytes: Buffer.byteLength(BOOKING), trackers: ["Meta Pixel"] },
      { kind: "portal", path: "/patient-portal", status: 302, bytes: null, trackers: [] },
      { kind: "forms", path: "/new-patients", status: 200, bytes: Buffer.byteLength(FORMS), trackers: [] },
    ]);
    expect(r.externalBooking).toEqual(["www.zocdoc.com", "portal.vendor-ehr.com"]);
    expect(privacy.details).toEqual(
      expect.arrayContaining([
        "Homepage: Google Analytics",
        "Booking page: Meta Pixel",
        "Patient portal page: moves to another site, not read",
        "Patient forms page: no tracking tools found",
        "Booking or portal hosted elsewhere, not read: www.zocdoc.com, portal.vendor-ehr.com",
      ])
    );
  });

  it("makes only the five kinds of request, all GET, with at most three extra pages", async () => {
    smileSite();
    const out = await runWebsiteCheck("smile-dental.com", { deps: deps(), pagespeed: fakeSpeed(), budgetMs: 8000 });
    expect(out.ok).toBe(true);
    if (!out.ok) return;

    const sorted = (xs: string[]) => [...xs].sort();
    expect(sorted(seen.map((s) => `${s.method} ${s.scheme}://${s.host}${s.path}`))).toEqual(
      sorted([
        "GET https://smile-dental.com/", // 1. homepage, then its redirect
        "GET https://www.smile-dental.com/",
        "GET http://smile-dental.com/", // 2. one plain HTTP request, not followed
        "GET https://smile-dental.com/robots.txt", // 3. robots.txt and its same-site redirect
        "GET https://www.smile-dental.com/robots.txt",
        "GET https://smile-dental.com/sitemap.xml", // 4. sitemap
        "GET https://www.smile-dental.com/sitemap.xml",
        "GET https://www.smile-dental.com/book-online", // 5. extra pages
        "GET https://www.smile-dental.com/patient-portal",
        "GET https://www.smile-dental.com/new-patients",
      ])
    );
    // The log the visitor sees matches what the servers saw.
    expect(out.result.requests).toHaveLength(seen.length);
    expect(out.result.requests.every((q) => q.method === "GET")).toBe(true);

    const allowed = /^(?:\/|\/robots\.txt|\/sitemap\.xml|\/book-online|\/patient-portal|\/new-patients)$/;
    for (const q of out.result.requests) {
      const u = new URL(q.url);
      expect(["smile-dental.com", "www.smile-dental.com"]).toContain(u.hostname);
      expect(u.pathname).toMatch(allowed);
    }
    const extra = new Set(seen.map((s) => s.path).filter((p) => !["/", "/robots.txt", "/sitemap.xml"].includes(p)));
    expect(extra.size).toBeLessThanOrEqual(MAX_EXTRA_PAGES);
    // Never the fourth kind, a second page of one kind, a blog link, or the outside portal it redirected to.
    expect(seen.some((s) => ["/contact", "/schedule", "/blog/visit-us"].includes(s.path))).toBe(false);
    expect(seen.some((s) => s.host.includes("vendor-ehr") || s.host.includes("zocdoc"))).toBe(false);
    expect(seen.filter((s) => s.scheme === "http")).toEqual([{ scheme: "http", method: "GET", host: "smile-dental.com", path: "/" }]);
  });

  it("skips sitemap.xml when robots.txt names a sitemap", async () => {
    smileSite("User-agent: *\nDisallow:\nSitemap: https://www.smile-dental.com/sitemap_index.xml\n");
    const out = await runWebsiteCheck("smile-dental.com", { deps: deps(), pagespeed: fakeSpeed(), budgetMs: 8000 });
    if (!out.ok) throw new Error(out.message);
    expect(seen.some((s) => s.path.includes("sitemap"))).toBe(false);
    const findability = out.result.checks.find((c) => c.id === "findability")!;
    expect(findability.status).toBe("pass");
    expect(findability.details).toContain("Sitemap: named in robots.txt");
  });

  it("never copies page text into the result, and its copy follows the house rules", async () => {
    smileSite();
    const out = await runWebsiteCheck("smile-dental.com", { deps: deps(), pagespeed: fakeSpeed(), budgetMs: 8000 });
    if (!out.ok) throw new Error(out.message);
    expect(JSON.stringify(out.result)).not.toContain(CANARY);
    for (const s of visibleStrings(out.result)) {
      expect({ s, free: /\bfree\b/i.test(s), dash: /[–—]/.test(s), bang: s.includes("!") }).toEqual({ s, free: false, dash: false, bang: false });
    }
  });

  it("reads a site with no working HTTPS over plain HTTP and fails security", async () => {
    routes = {
      "https://plain-practice.com/": hangUp,
      "https://plain-practice.com/robots.txt": hangUp,
      "https://plain-practice.com/sitemap.xml": hangUp,
      "http://plain-practice.com/": html(
        '<html><head><title>Plain Practice of Medicine</title></head><body><h1>Hi</h1><a href="/contact-us">Contact us</a><a href="/about">About</a></body></html>'
      ),
      "http://plain-practice.com/contact-us": html("<html><body><form><input name=q></form></body></html>"),
    };
    const out = await runWebsiteCheck("plain-practice.com", { deps: deps(), pagespeed: async () => null, budgetMs: 8000 });
    if (!out.ok) throw new Error(out.message);
    const r = out.result;
    expect(r.pageUrl).toBe("http://plain-practice.com/");
    const status = Object.fromEntries(r.checks.map((c) => [c.id, c.status]));
    expect(status.security).toBe("fail");
    expect(r.checks.find((c) => c.id === "security")!.findings.map((f) => f.id)).toEqual(["https_missing", "headers_missing"]);
    expect(status.speed).toBe("fail"); // no viewport, even without PageSpeed
    expect(r.speed).toBeNull();
    expect(r.pages.map((p) => [p.kind, p.path, p.status])).toEqual([
      ["home", "/", 200],
      ["contact", "/contact-us", 200],
    ]);
    expect(seen.map((s) => `${s.scheme} ${s.path}`).sort()).toEqual(["http /", "http /contact-us", "https /", "https /robots.txt", "https /sitemap.xml"]);
    expect(r.requests.filter((q) => q.status === null).every((q) => typeof q.error === "string")).toBe(true);
  });

  it("does not score speed when PageSpeed fails, and still returns a result", async () => {
    smileSite();
    const out = await runWebsiteCheck("smile-dental.com", {
      deps: deps(),
      pagespeed: async () => {
        throw new Error("quota");
      },
      budgetMs: 8000,
    });
    if (!out.ok) throw new Error(out.message);
    expect(out.result.speed).toBeNull();
    const speed = out.result.checks.find((c) => c.id === "speed")!;
    expect(speed.status).toBe("skipped");
    expect(out.result.checks.find((c) => c.id === "accessibility")!.details[0]).toMatch(/did not run this time/);
    expect(out.result.score).toBe(scoreChecks(out.result.checks));
  });

  it("treats an HTML page at robots.txt or sitemap.xml as missing, and reads a robots.txt mislabelled as HTML", async () => {
    const homeHtml = '<html lang="en"><head><meta name="viewport" content="width=device-width"><title>Busy practice home</title></head><body><h1>x</h1></body></html>';
    routes = {
      "https://busy-practice.com/": html(homeHtml, GOOD_HEADERS),
      "https://busy-practice.com/robots.txt": html(homeHtml),
      "https://busy-practice.com/sitemap.xml": html(homeHtml),
    };
    const soft = await runWebsiteCheck("busy-practice.com", { deps: deps(), pagespeed: async () => null, budgetMs: 8000 });
    if (!soft.ok) throw new Error(soft.message);
    const f1 = soft.result.checks.find((c) => c.id === "findability")!;
    expect(f1.findings.map((f) => f.id)).toContain("sitemap_missing");
    expect(f1.details).toContain("No robots.txt, which lets every search engine in");

    routes["https://busy-practice.com/robots.txt"] = html("User-agent: *\nDisallow: /\n");
    const blocked = await runWebsiteCheck("busy-practice.com", { deps: deps(), pagespeed: async () => null, budgetMs: 8000 });
    if (!blocked.ok) throw new Error(blocked.message);
    expect(blocked.result.checks.find((c) => c.id === "findability")!.findings.map((f) => f.id)).toContain("robots_blocks_all");
  });

  it("does not follow robots.txt or a same-site page when it redirects off the site", async () => {
    routes = {
      "https://busy-practice.com/": html('<html><head><title>Busy practice home</title></head><body><a href="/book">Book</a></body></html>'),
      "https://busy-practice.com/robots.txt": redirect("https://cdn.elsewhere-host.com/robots.txt"),
      "https://busy-practice.com/book": redirect("https://booking.vendor-scheduler.com/busy", 302),
    };
    const out = await runWebsiteCheck("busy-practice.com", { deps: deps(), pagespeed: async () => null, budgetMs: 8000 });
    if (!out.ok) throw new Error(out.message);
    expect(seen.every((s) => s.host === "busy-practice.com")).toBe(true);
    expect(out.result.checks.find((c) => c.id === "findability")!.details).toContain("robots.txt could not be read");
    expect(out.result.externalBooking).toEqual(["booking.vendor-scheduler.com"]);
    expect(out.result.pages[1]).toEqual({ kind: "booking", path: "/book", status: 302, bytes: null, trackers: [] });
  });

  it("reads at most one page per kind even when the homepage links to many", async () => {
    const many = Array.from({ length: 12 }, (_, i) => `<a href="/book-${i}">Book now</a><a href="/contact-${i}">Contact</a>`).join("");
    routes = {
      "https://busy-practice.com/": html(`<html lang="en"><head><meta name="viewport" content="width=device-width"><title>Busy practice home</title></head><body><h1>x</h1>${many}</body></html>`),
    };
    const out = await runWebsiteCheck("busy-practice.com", { deps: deps(), pagespeed: async () => null, budgetMs: 8000 });
    if (!out.ok) throw new Error(out.message);
    expect(out.result.pages.map((p) => [p.kind, p.path])).toEqual([
      ["home", "/"],
      ["booking", "/book-0"],
      ["contact", "/contact-0"],
    ]);
    expect(seen.filter((s) => /^\/(book|contact)-/.test(s.path)).map((s) => s.path)).toEqual(expect.arrayContaining(["/book-0", "/contact-0"]));
    expect(seen.filter((s) => /^\/(book|contact)-/.test(s.path))).toHaveLength(2);
  });
});

describe("runWebsiteCheck refusals", () => {
  it("refuses an invalid target with no request and no PageSpeed call", async () => {
    const pagespeed = fakeSpeed();
    const out = await runWebsiteCheck("http://127.0.0.1/", { deps: deps(), pagespeed });
    expect(out).toMatchObject({ ok: false, reason: "invalid_target" });
    expect(seen).toEqual([]);
    expect(pagespeed).not.toHaveBeenCalled();
  });

  it("refuses a name that resolves to a private address", async () => {
    const pagespeed = fakeSpeed();
    const out = await runWebsiteCheck("smile-dental.com", { deps: { ...deps(), isBlocked: isBlockedAddress }, pagespeed });
    expect(out).toMatchObject({ ok: false, reason: "refused" });
    expect(seen).toEqual([]);
    expect(pagespeed).not.toHaveBeenCalled();
  });

  it("reports a name that does not resolve as not found", async () => {
    const out = await runWebsiteCheck("no-such-practice.com", { deps: deps(), pagespeed: fakeSpeed() });
    expect(out).toMatchObject({ ok: false, reason: "not_found" });
    expect(seen).toEqual([]);
  });

  it("says so when the homepage answers with an error", async () => {
    routes = {
      "https://smile-dental.com/": html("<html><body>Access denied</body></html>", {}, 403),
      "http://smile-dental.com/": redirect("https://smile-dental.com/"),
    };
    const out = await runWebsiteCheck("smile-dental.com", { deps: deps(), pagespeed: async () => null, budgetMs: 8000 });
    expect(out.ok).toBe(false);
    if (out.ok) return;
    expect(out.reason).toBe("not_found");
    expect(out.message).toMatch(/answered with an error/);
  });
});

/* ── PageSpeed Insights ─────────────────────────────────────────────────── */

const PSI_FIXTURE = {
  id: "https://smile-dental.com/",
  loadingExperience: {
    id: "https://smile-dental.com/",
    metrics: {
      LARGEST_CONTENTFUL_PAINT_MS: { percentile: 3100, category: "AVERAGE" },
      INTERACTION_TO_NEXT_PAINT: { percentile: 180, category: "FAST" },
      CUMULATIVE_LAYOUT_SHIFT_SCORE: { percentile: 12, category: "AVERAGE" },
      FIRST_CONTENTFUL_PAINT_MS: { percentile: 1800, category: "FAST" },
    },
    overall_category: "AVERAGE",
  },
  lighthouseResult: {
    categories: {
      performance: { id: "performance", score: 0.62, auditRefs: [{ id: "largest-contentful-paint", weight: 25 }] },
      accessibility: {
        id: "accessibility",
        score: 0.78,
        auditRefs: [
          { id: "color-contrast", weight: 7 },
          { id: "image-alt", weight: 10 },
          { id: "html-has-lang", weight: 7 },
          { id: "label", weight: 10 },
          { id: "aria-allowed-attr", weight: 10 },
        ],
      },
      seo: { id: "seo", score: 0.92 },
    },
    audits: {
      "largest-contentful-paint": { numericValue: 5234.6, score: 0.2 },
      "cumulative-layout-shift": { numericValue: 0.12345, score: 0.8 },
      "total-blocking-time": { numericValue: 431.2, score: 0.6 },
      "color-contrast": { score: 0, title: "Background and foreground colors do not have a sufficient contrast ratio." },
      "image-alt": { score: 0, title: "Image elements do not have `[alt]` attributes" },
      "html-has-lang": { score: 1, title: "`<html>` element has a `[lang]` attribute" },
      label: { score: null, scoreDisplayMode: "notApplicable", title: "Form elements have associated labels" },
      "aria-allowed-attr": { score: 0, title: "`[aria-*]` attributes do not match their roles" },
    },
  },
};

describe("PageSpeed Insights", () => {
  it("parses a response into scores, lab values, field data and failing audits", () => {
    expect(parsePageSpeed(PSI_FIXTURE)).toEqual({
      source: "pagespeed",
      performance: 62,
      accessibility: 78,
      seo: 92,
      lcpMs: 5235,
      cls: 0.123,
      tbtMs: 431,
      field: { lcpMs: 3100, inpMs: 180, cls: 0.12 },
      failingAudits: [
        { id: "image-alt", title: "Image elements do not have [alt] attributes" },
        { id: "aria-allowed-attr", title: "[aria-*] attributes do not match their roles" },
        { id: "color-contrast", title: "Background and foreground colors do not have a sufficient contrast ratio." },
      ],
    });
  });

  it("gives null field data when Google has none, and at most eight failing audits", () => {
    const refs = Array.from({ length: 12 }, (_, i) => ({ id: `audit-${i}`, weight: 1 }));
    const audits = Object.fromEntries(refs.map((r) => [r.id, { score: 0, title: `Audit ${r.id}` }]));
    const parsed = parsePageSpeed({
      loadingExperience: { id: "x", initial_url: "x" },
      lighthouseResult: { categories: { accessibility: { score: 0.5, auditRefs: refs } }, audits },
    });
    expect(parsed?.field).toBeNull();
    expect(parsed?.performance).toBeNull();
    expect(parsed?.failingAudits).toHaveLength(8);
  });

  it("returns null for a run error or a response with no Lighthouse result", () => {
    expect(parsePageSpeed({ lighthouseResult: { runtimeError: { code: "FAILED_DOCUMENT_REQUEST" }, categories: { performance: { score: null } } } })).toBeNull();
    expect(parsePageSpeed({ error: { code: 500 } })).toBeNull();
    expect(parsePageSpeed(null)).toBeNull();
    expect(parsePageSpeed("nope")).toBeNull();
  });

  it("asks Google for the mobile run and the three categories, with the key only when one is set", async () => {
    expect(pageSpeedRequestUrl("https://smile-dental.com/")).toBe(
      "https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url=https%3A%2F%2Fsmile-dental.com%2F&strategy=mobile&category=performance&category=accessibility&category=seo"
    );
    const calls: string[] = [];
    const fetchImpl = (async (url: string) => {
      calls.push(url);
      return new Response(JSON.stringify(PSI_FIXTURE), { status: 200, headers: { "Content-Type": "application/json" } });
    }) as unknown as typeof fetch;
    expect((await fetchPageSpeed("https://smile-dental.com/", { fetchImpl }))?.performance).toBe(62);
    expect(new URL(calls[0]).searchParams.has("key")).toBe(false);
    process.env.PAGESPEED_API_KEY = "test-key-123";
    await fetchPageSpeed("https://smile-dental.com/", { fetchImpl });
    expect(new URL(calls[1]).searchParams.get("key")).toBe("test-key-123");
    expect(new URL(calls[1]).host).toBe("www.googleapis.com");
  });

  it("returns null on a 429, an error status, a thrown error or a body that is not JSON", async () => {
    const respond = (body: string, status: number) => (async () => new Response(body, { status })) as unknown as typeof fetch;
    expect(await fetchPageSpeed("https://smile-dental.com/", { fetchImpl: respond('{"error":{"code":429}}', 429) })).toBeNull();
    expect(await fetchPageSpeed("https://smile-dental.com/", { fetchImpl: respond("oops", 500) })).toBeNull();
    expect(await fetchPageSpeed("https://smile-dental.com/", { fetchImpl: respond("<html>not json</html>", 200) })).toBeNull();
    const thrower = (async () => {
      throw new TypeError("fetch failed");
    }) as unknown as typeof fetch;
    expect(await fetchPageSpeed("https://smile-dental.com/", { fetchImpl: thrower })).toBeNull();
  });

  it("returns null on a timeout, even if the fetch ignores the abort signal", async () => {
    const never = (() => new Promise<Response>(() => undefined)) as unknown as typeof fetch;
    const started = Date.now();
    expect(await fetchPageSpeed("https://smile-dental.com/", { fetchImpl: never, timeoutMs: 50 })).toBeNull();
    expect(Date.now() - started).toBeLessThan(2000);

    let sawAbort = false;
    const listens = ((_url: string, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => {
          sawAbort = true;
          reject(new DOMException("aborted", "AbortError"));
        });
      })) as unknown as typeof fetch;
    expect(await fetchPageSpeed("https://smile-dental.com/", { fetchImpl: listens, timeoutMs: 50 })).toBeNull();
    expect(sawAbort).toBe(true);
  });
});

/* ── The request list as written ────────────────────────────────────────── */

describe("the documented request list", () => {
  it("keeps the budgets the API routes rely on", () => {
    expect(WEBSITE_CHECK_BUDGET_MS).toBe(20_000);
    expect(PAGESPEED_TIMEOUT_MS).toBe(40_000);
    expect(MAX_EXTRA_PAGES).toBe(3);
  });

  it("documents the five requests in scan.ts, sends no HEAD, and uses fetch only for Google", () => {
    const scan = readFileSync("lib/website-check/scan.ts", "utf8");
    for (const item of ["GET https://host/", "One GET http://host/", "GET https://host/robots.txt", "GET https://host/sitemap.xml", "At most 3 more pages"]) {
      expect(scan).toContain(item);
    }
    expect(scan).not.toMatch(/method:\s*"HEAD"/);
    for (const f of ["scan.ts", "checks.ts", "trackers.ts", "scoring.ts", "finding-library.ts"]) {
      expect({ f, fetch: /\bfetch\s*\(/.test(readFileSync(`lib/website-check/${f}`, "utf8")) }).toEqual({ f, fetch: false });
    }
    const psi = readFileSync("lib/website-check/pagespeed.ts", "utf8");
    expect(Array.from(new Set(psi.match(/https:\/\/[a-z0-9.-]+/g)))).toEqual(["https://www.googleapis.com"]);
  });
});
