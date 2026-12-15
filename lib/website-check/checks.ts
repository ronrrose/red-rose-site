import {
  SITE_CHECK_LABELS,
  SITE_CHECK_WEIGHTS,
  type PageKind,
  type SiteCheckId,
  type SiteCheckResult,
  type SiteCheckStatus,
  type SiteFindingRef,
  type SpeedMeasure,
} from "@/lib/website-check/types";
import { checkHeaders } from "@/lib/security-check/checks";
import { isSessionReplay, reportsVisits, trackerByName } from "@/lib/website-check/trackers";

/**
 * The five Website Check grades, as pure functions over evidence the scan
 * gathered. Nothing here touches the network, so every pass, warn and fail
 * edge can be tested with small HTML fixtures.
 *
 * Fetched HTML is read, never echoed: summaries, details and finding details
 * are built only from fixed text, counts, scores, tool names from our own
 * catalogue, page kinds and Google's audit titles. readPage keeps a page's
 * title and link text in memory to classify and measure them, and no check
 * puts that text in a result.
 */

type Headers = Record<string, string | string[] | undefined>;

function worst(findings: SiteFindingRef[]): SiteCheckStatus {
  if (findings.some((f) => f.severity === "fail")) return "fail";
  if (findings.some((f) => f.severity === "warn")) return "warn";
  return "pass";
}

function result(id: SiteCheckId, status: SiteCheckStatus, summary: string, details: string[], findings: SiteFindingRef[]): SiteCheckResult {
  return { id, label: SITE_CHECK_LABELS[id], status, weight: SITE_CHECK_WEIGHTS[id], summary, details, findings };
}

function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

function list(items: string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

/** How each page kind is named in results. */
export const PAGE_KIND_LABELS: Record<PageKind, string> = {
  home: "homepage",
  booking: "booking page",
  portal: "patient portal page",
  forms: "patient forms page",
  contact: "contact page",
};

/* ── Reading a page ─────────────────────────────────────────────────────── */

export type LinkFact = {
  /** The href as written. Used to plan which pages to read; never shown. */
  href: string;
  /** Visible text plus aria-label and title, lowercased. Used to classify; never shown. */
  words: string;
};

export type PageFacts = {
  bytes: number;
  lang: boolean;
  /** Length of the page title text, 0 when there is none. */
  titleLength: number;
  hasH1: boolean;
  images: number;
  imagesNoAlt: number;
  fields: number;
  fieldsNoLabel: number;
  linksNoName: number;
  buttonsNoName: number;
  viewport: boolean;
  zoomBlocked: boolean;
  description: boolean;
  noindex: boolean;
  schema: SchemaFacts;
  links: LinkFact[];
  /** iframe src values, for spotting embedded booking tools. Never shown. */
  iframes: string[];
};

export type SchemaFacts = {
  /** JSON-LD blocks found, and how many could not be parsed. */
  jsonLdBlocks: number;
  unreadable: number;
  /** A local business or medical practice type, in JSON-LD or microdata. */
  localBusiness: boolean;
  /** That business carries both an address and a telephone. */
  nap: boolean;
};

type Block = { attrs: Map<string, string>; inner: string; start: number; end: number };

const ATTR = /([^\s"'=<>/`]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;

/** Attributes of one start tag, names lowercased. */
export function parseAttrs(tag: string): Map<string, string> {
  const out = new Map<string, string>();
  const m0 = /^<\s*[a-zA-Z][a-zA-Z0-9-]*/.exec(tag);
  const body = tag.slice(m0 ? m0[0].length : 0).replace(/\/?>$/, "");
  for (const m of Array.from(body.matchAll(ATTR))) {
    const name = m[1].toLowerCase();
    if (!out.has(name)) out.set(name, m[2] ?? m[3] ?? m[4] ?? "");
  }
  return out;
}

/** Lowercase ASCII letters only, so indexes in the copy line up with the original. */
export function asciiLower(s: string): string {
  return s.replace(/[A-Z]+/g, (m) => m.toLowerCase());
}

function isTagBoundary(code: number): boolean {
  return code === 62 || code === 47 || code === 32 || (code >= 9 && code <= 13) || Number.isNaN(code);
}

/** Remove whole elements (comments too) by plain index scanning. Linear in the page size. */
function stripElements(html: string, tags: string[]): string {
  let out = html;
  // Comments first, so a commented-out script does not hide the rest of the page.
  out = removeBetween(out, "<!--", "-->");
  for (const tag of tags) out = removeBetween(out, `<${tag}`, `</${tag}`, true);
  return out;
}

function removeBetween(html: string, open: string, close: string, isTag = false): string {
  const lower = asciiLower(html);
  let i = 0;
  let out = "";
  for (;;) {
    let at = lower.indexOf(open, i);
    while (isTag && at !== -1 && !isTagBoundary(lower.charCodeAt(at + open.length))) at = lower.indexOf(open, at + open.length);
    if (at === -1) {
      out += html.slice(i);
      return out;
    }
    out += html.slice(i, at) + " ";
    const end = lower.indexOf(close, at + open.length);
    if (end === -1) return out;
    const gt = isTag ? lower.indexOf(">", end) : end + close.length - 1;
    if (gt === -1) return out;
    i = gt + 1;
  }
}

/**
 * Elements with content, such as a, button and label. Unclosed ones are left
 * out. Linear in the page size: the next closing tag is searched for once and
 * reused, so a page full of unclosed tags cannot make this quadratic.
 */
function blocks(html: string, lower: string, tag: string, maxInner = 50_000): Block[] {
  const out: Block[] = [];
  const open = `<${tag}`;
  const close = `</${tag}`;
  let nextClose = -2;
  let i = 0;
  while ((i = lower.indexOf(open, i)) !== -1) {
    if (!isTagBoundary(lower.charCodeAt(i + open.length))) {
      i += open.length;
      continue;
    }
    const tagEnd = lower.indexOf(">", i);
    if (tagEnd === -1) break;
    if (nextClose < tagEnd) nextClose = lower.indexOf(close, tagEnd);
    // No closing tag anywhere after this point, so none for any later element either.
    if (nextClose === -1) break;
    const closeAt = nextClose;
    if (closeAt - tagEnd > maxInner) {
      i = tagEnd + 1;
      continue;
    }
    out.push({ attrs: parseAttrs(html.slice(i, tagEnd + 1)), inner: html.slice(tagEnd + 1, closeAt), start: i, end: closeAt });
    i = closeAt + close.length;
  }
  return out;
}

function startTags(html: string, tag: string): Array<{ attrs: Map<string, string>; index: number }> {
  // [^<>] rather than [^>]: each try stops at the next "<", so unclosed tags stay linear.
  const re = new RegExp(`<${tag}\\b[^<>]*>`, "gi");
  return Array.from(html.matchAll(re)).map((m) => ({ attrs: parseAttrs(m[0]), index: m.index ?? 0 }));
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]{1,6}|#[0-9]{1,7}|[a-z]{2,8});/gi, (all, e: string) => {
    const k = e.toLowerCase();
    if (k.startsWith("#x")) return safeChar(parseInt(k.slice(2), 16));
    if (k.startsWith("#")) return safeChar(parseInt(k.slice(1), 10));
    return ENTITIES[k] ?? all;
  });
}

function safeChar(code: number): string {
  if (!Number.isFinite(code) || code <= 0 || code > 0x10ffff) return " ";
  try {
    return String.fromCodePoint(code);
  } catch {
    return " ";
  }
}

/** Visible text of a fragment, whitespace collapsed. */
function textOf(fragment: string): string {
  return decodeEntities(fragment.replace(/<[^>]*>/g, " "))
    .replace(/[\s ​]+/g, " ")
    .trim();
}

function nonEmpty(v: string | undefined): boolean {
  return typeof v === "string" && v.trim().length > 0;
}

function hiddenFromAll(attrs: Map<string, string>): boolean {
  if ((attrs.get("aria-hidden") ?? "").toLowerCase() === "true") return true;
  if (attrs.has("hidden")) return true;
  const style = (attrs.get("style") ?? "").toLowerCase().replace(/\s+/g, "");
  return style.includes("display:none") || style.includes("visibility:hidden");
}

/** Whether a link or button has an accessible name we can see in the markup. */
function hasName(attrs: Map<string, string>, inner: string): boolean {
  if (nonEmpty(attrs.get("aria-label")) || nonEmpty(attrs.get("aria-labelledby")) || nonEmpty(attrs.get("title"))) return true;
  if (textOf(inner)) return true;
  for (const img of startTags(inner, "img")) if (nonEmpty(img.attrs.get("alt"))) return true;
  for (const inp of startTags(inner, "input")) if (nonEmpty(inp.attrs.get("alt")) || nonEmpty(inp.attrs.get("value"))) return true;
  if (/<title\b[^>]*>\s*[^<\s]/i.test(inner)) return true;
  for (const m of Array.from(inner.matchAll(/\saria-label(?:ledby)?\s*=\s*(?:"([^"<>]*)"|'([^'<>]*)')/gi))) {
    if (nonEmpty(m[1] ?? m[2])) return true;
  }
  return false;
}

/** Whether a position falls inside a label element. Labels come in document order and do not overlap. */
function insideLabel(labels: Block[], index: number): boolean {
  let lo = 0;
  let hi = labels.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (labels[mid].start < index) lo = mid + 1;
    else hi = mid - 1;
  }
  const l = labels[hi];
  return !!l && index > l.start && index < l.end;
}

const FIELD_SKIP = new Set(["hidden", "submit", "button", "image", "reset"]);

const LOCAL_TYPES = new Set(
  [
    "LocalBusiness", "MedicalBusiness", "MedicalClinic", "Dentist", "Physician", "MedicalOrganization",
    "Optician", "Pharmacy", "VeterinaryCare", "HealthAndBeautyBusiness", "ProfessionalService",
    // Schema.org subtypes of the ones above that practices use.
    "CommunityHealth", "Dermatology", "DietNutrition", "Emergency", "Geriatric", "Gynecologic", "Midwifery",
    "Nursing", "Obstetric", "Oncologic", "Optometric", "Otolaryngologic", "Pediatric", "Physiotherapy",
    "PlasticSurgery", "Podiatric", "PrimaryCare", "Psychiatric", "PublicHealth", "Hospital", "DiagnosticLab",
    "DaySpa", "HealthClub", "BeautySalon", "HairSalon", "NailSalon", "IndividualPhysician", "MedicalOrganization",
  ].map((t) => t.toLowerCase())
);

function typeNames(v: unknown): string[] {
  const raw = Array.isArray(v) ? v : [v];
  return raw
    .filter((t): t is string => typeof t === "string")
    .map((t) => t.split(/[/#:]/).pop()!.trim().toLowerCase())
    .filter(Boolean);
}

function hasValue(v: unknown): boolean {
  if (typeof v === "string") return v.trim().length > 0;
  if (Array.isArray(v)) return v.some(hasValue);
  return !!v && typeof v === "object";
}

function telephoneOf(node: Record<string, unknown>): boolean {
  if (hasValue(node.telephone)) return true;
  const cps = Array.isArray(node.contactPoint) ? node.contactPoint : [node.contactPoint];
  return cps.some((cp) => !!cp && typeof cp === "object" && hasValue((cp as Record<string, unknown>).telephone));
}

function addressOf(node: Record<string, unknown>): boolean {
  if (hasValue(node.address)) return true;
  const loc = node.location;
  return !!loc && typeof loc === "object" && hasValue((loc as Record<string, unknown>).address);
}

/** Walk parsed JSON-LD (arrays, @graph and nested objects) for local business nodes. */
function scanJsonLd(data: unknown, out: { local: boolean; nap: boolean }, depth = 0): void {
  if (depth > 8 || !data || typeof data !== "object") return;
  if (Array.isArray(data)) {
    for (const d of data.slice(0, 200)) scanJsonLd(d, out, depth + 1);
    return;
  }
  const node = data as Record<string, unknown>;
  if (typeNames(node["@type"]).some((t) => LOCAL_TYPES.has(t))) {
    out.local = true;
    if (addressOf(node) && telephoneOf(node)) out.nap = true;
  }
  for (const key of Object.keys(node).slice(0, 200)) {
    if (key === "@context") continue;
    const v = node[key];
    if (v && typeof v === "object") scanJsonLd(v, out, depth + 1);
  }
}

function readSchema(raw: string, cleaned: string): SchemaFacts {
  const facts: SchemaFacts = { jsonLdBlocks: 0, unreadable: 0, localBusiness: false, nap: false };
  const lower = asciiLower(raw);
  const found = { local: false, nap: false };
  for (const b of blocks(raw, lower, "script", 2_000_000)) {
    if (!(b.attrs.get("type") ?? "").toLowerCase().includes("ld+json")) continue;
    facts.jsonLdBlocks++;
    const text = b.inner.replace(/^\s*(?:<!--|<!\[CDATA\[)/, "").replace(/(?:-->|\]\]>)\s*$/, "");
    try {
      scanJsonLd(JSON.parse(text), found);
    } catch {
      facts.unreadable++;
    }
  }
  // Microdata, for older sites that mark up the practice in the HTML itself.
  for (const m of Array.from(cleaned.matchAll(/\bitemtype\s*=\s*["']?https?:\/\/schema\.org\/([A-Za-z]{2,40})/g))) {
    if (LOCAL_TYPES.has(m[1].toLowerCase())) {
      found.local = true;
      if (/\bitemprop\s*=\s*["']?telephone\b/i.test(cleaned) && /\bitemprop\s*=\s*["']?address\b/i.test(cleaned)) found.nap = true;
      break;
    }
  }
  facts.localBusiness = found.local;
  facts.nap = found.nap;
  return facts;
}

const MAX_LINKS = 600;

/** Read the facts the checks need from one page of HTML. */
export function readPage(html: string, bytes: number = Buffer.byteLength(html)): PageFacts {
  const cleaned = stripElements(html, ["script", "style", "noscript", "template"]);
  const lower = asciiLower(cleaned);

  const htmlTag = startTags(cleaned, "html")[0];
  const lang = !!htmlTag && nonEmpty(htmlTag.attrs.get("lang") ?? htmlTag.attrs.get("xml:lang"));

  // The document title, not an SVG's: SVG titles are removed first.
  const noSvg = removeBetween(cleaned, "<svg", "</svg", true);
  const titleMatch = /<title\b[^>]*>([\s\S]*?)<\/title\s*>/i.exec(noSvg);
  const titleLength = titleMatch ? textOf(titleMatch[1]).length : 0;

  const hasH1 = /<h1\b/i.test(cleaned) || /\brole\s*=\s*["']?heading["']?[^>]*\baria-level\s*=\s*["']?1\b/i.test(cleaned);

  let images = 0;
  let imagesNoAlt = 0;
  for (const img of startTags(cleaned, "img")) {
    const role = (img.attrs.get("role") ?? "").toLowerCase();
    if (hiddenFromAll(img.attrs) || role === "presentation" || role === "none") continue;
    images++;
    if (!img.attrs.has("alt")) imagesNoAlt++;
  }

  // Form fields and their labels.
  const labels = blocks(cleaned, lower, "label");
  const labelFor = new Set(labels.map((l) => l.attrs.get("for") ?? "").filter(Boolean));
  let fields = 0;
  let fieldsNoLabel = 0;
  for (const tag of ["input", "select", "textarea"]) {
    for (const f of startTags(cleaned, tag)) {
      if (tag === "input" && FIELD_SKIP.has((f.attrs.get("type") ?? "text").toLowerCase())) continue;
      if (hiddenFromAll(f.attrs)) continue;
      fields++;
      const id = f.attrs.get("id");
      const labelled =
        (!!id && labelFor.has(id)) ||
        insideLabel(labels, f.index) ||
        nonEmpty(f.attrs.get("aria-label")) ||
        nonEmpty(f.attrs.get("aria-labelledby")) ||
        nonEmpty(f.attrs.get("title"));
      if (!labelled) fieldsNoLabel++;
    }
  }

  // Links (a with href) and buttons with no accessible name.
  const links: LinkFact[] = [];
  let linksNoName = 0;
  for (const a of blocks(cleaned, lower, "a")) {
    const href = a.attrs.get("href");
    if (href === undefined) continue;
    if (links.length < MAX_LINKS) {
      const words = [textOf(a.inner).slice(0, 200), a.attrs.get("aria-label") ?? "", a.attrs.get("title") ?? ""].join(" ");
      links.push({ href: href.trim().slice(0, 2000), words: words.toLowerCase() });
    }
    if (hiddenFromAll(a.attrs)) continue;
    if (!hasName(a.attrs, a.inner)) linksNoName++;
  }
  let buttonsNoName = 0;
  for (const b of blocks(cleaned, lower, "button")) {
    if (hiddenFromAll(b.attrs)) continue;
    if (!hasName(b.attrs, b.inner)) buttonsNoName++;
  }
  for (const inp of startTags(cleaned, "input")) {
    const type = (inp.attrs.get("type") ?? "").toLowerCase();
    if (hiddenFromAll(inp.attrs)) continue;
    const named = nonEmpty(inp.attrs.get("aria-label")) || nonEmpty(inp.attrs.get("aria-labelledby")) || nonEmpty(inp.attrs.get("title"));
    if (type === "button" && !named && !nonEmpty(inp.attrs.get("value"))) buttonsNoName++;
    if (type === "image" && !named && !nonEmpty(inp.attrs.get("alt"))) buttonsNoName++;
  }

  // Meta tags.
  let viewport = false;
  let zoomBlocked = false;
  let description = false;
  let noindex = false;
  for (const meta of startTags(cleaned, "meta")) {
    const name = (meta.attrs.get("name") ?? "").toLowerCase().trim();
    const content = meta.attrs.get("content") ?? "";
    if (name === "viewport") {
      viewport = true;
      if (viewportBlocksZoom(content)) zoomBlocked = true;
    } else if (name === "description") {
      if (nonEmpty(content)) description = true;
    } else if (name === "robots" || name === "googlebot") {
      if (/\b(noindex|none)\b/i.test(content)) noindex = true;
    }
  }

  const iframes = startTags(cleaned, "iframe")
    .map((f) => (f.attrs.get("src") ?? "").trim())
    .filter(Boolean)
    .slice(0, 50);

  return {
    bytes,
    lang,
    titleLength,
    hasH1,
    images,
    imagesNoAlt,
    fields,
    fieldsNoLabel,
    linksNoName,
    buttonsNoName,
    viewport,
    zoomBlocked,
    description,
    noindex,
    schema: readSchema(html, cleaned),
    links,
    iframes,
  };
}

/** user-scalable=no (or 0), or a maximum-scale under 2, keeps people from zooming to 200 percent. */
export function viewportBlocksZoom(content: string): boolean {
  const parts = new Map<string, string>();
  for (const p of content.split(/[,;]/)) {
    const [k, v] = p.split("=").map((s) => (s ?? "").trim().toLowerCase());
    if (k) parts.set(k, v ?? "");
  }
  const scalable = parts.get("user-scalable");
  if (scalable === "no" || scalable === "0") return true;
  const max = parseFloat(parts.get("maximum-scale") ?? "");
  return Number.isFinite(max) && max < 2;
}

/* ── robots.txt ─────────────────────────────────────────────────────────── */

/** The AI crawlers we report on by name when robots.txt turns them away. */
export const AI_CRAWLERS = ["GPTBot", "OAI-SearchBot", "ClaudeBot", "PerplexityBot", "Google-Extended"] as const;

export type RobotsFacts = {
  /** The group for every crawler (User-agent: *) disallows the whole site. */
  blocksAll: boolean;
  /** AI crawlers with their own group that disallows the whole site. */
  blockedAi: string[];
  /** Sitemap lines. */
  sitemaps: number;
};

type RobotsGroup = { agents: string[]; rules: Array<{ allow: boolean; path: string }> };

export function parseRobots(text: string): RobotsFacts {
  const groups: RobotsGroup[] = [];
  let current: RobotsGroup | null = null;
  let lastWasAgent = false;
  let sitemaps = 0;
  for (const rawLine of text.split(/\r\n|\r|\n/).slice(0, 5000)) {
    const line = rawLine.replace(/#.*$/, "").trim();
    const colon = line.indexOf(":");
    if (colon < 1) continue;
    const key = line.slice(0, colon).trim().toLowerCase();
    const value = line.slice(colon + 1).trim();
    if (key === "user-agent") {
      if (!current || !lastWasAgent) {
        current = { agents: [], rules: [] };
        groups.push(current);
      }
      current.agents.push(value.toLowerCase());
      lastWasAgent = true;
    } else if (key === "allow" || key === "disallow") {
      if (current) current.rules.push({ allow: key === "allow", path: value });
      lastWasAgent = false;
    } else if (key === "sitemap") {
      if (value) sitemaps++;
    } else {
      lastWasAgent = false;
    }
  }

  const rulesFor = (agent: string) => groups.filter((g) => g.agents.includes(agent)).flatMap((g) => g.rules);
  const blocksSite = (rules: RobotsGroup["rules"]) =>
    rules.some((r) => !r.allow && (r.path === "/" || r.path === "/*")) && !rules.some((r) => r.allow && (r.path === "/" || r.path === "/*"));

  return {
    blocksAll: blocksSite(rulesFor("*")),
    blockedAi: AI_CRAWLERS.filter((name) => blocksSite(rulesFor(name.toLowerCase()))),
    sitemaps,
  };
}

/* ── 1. Accessibility ───────────────────────────────────────────────────── */

export type AccessibilityEvidence = {
  home: PageFacts | null;
  /** The other pages read, for their form fields. */
  pages: Array<{ kind: PageKind; facts: PageFacts | null }>;
  speed: SpeedMeasure | null;
};

export const A11Y_SCORE_PASS = 90;
export const A11Y_SCORE_FAIL = 70;

export function checkAccessibility(ev: AccessibilityEvidence): SiteCheckResult {
  const { home, speed } = ev;
  if (!home) return result("accessibility", "skipped", "Could not be checked because the homepage did not load.", [], []);
  const findings: SiteFindingRef[] = [];
  const details: string[] = [];

  const score = speed?.accessibility ?? null;
  if (score !== null) {
    details.push(`Google accessibility score: ${score} of 100`);
    if (score < A11Y_SCORE_FAIL) findings.push({ id: "a11y_score_low", severity: "fail", detail: `Google accessibility score ${score} of 100` });
    else if (score < A11Y_SCORE_PASS) findings.push({ id: "a11y_score_low", severity: "warn", detail: `Google accessibility score ${score} of 100` });
    for (const a of speed?.failingAudits ?? []) details.push(`Google flagged: ${a.title}`);
  } else {
    details.push("Google's accessibility test did not run this time, so this grade uses our own page checks only");
  }

  if (home.zoomBlocked) findings.push({ id: "a11y_zoom_blocked", severity: "fail" });

  // Form fields: unlabeled fields on booking or patient forms pages fail, elsewhere they warn.
  const fieldPages = [{ kind: "home" as PageKind, facts: home }, ...ev.pages].filter((p) => p.facts && p.facts.fieldsNoLabel > 0);
  if (fieldPages.length) {
    const critical = fieldPages.some((p) => p.kind === "booking" || p.kind === "forms");
    findings.push({
      id: "a11y_inputs_no_label",
      severity: critical ? "fail" : "warn",
      detail: fieldPages.map((p) => `${plural(p.facts!.fieldsNoLabel, "field", "fields")} on the ${PAGE_KIND_LABELS[p.kind]}`).join(", "),
    });
  }

  if (!home.lang) findings.push({ id: "a11y_lang_missing", severity: "warn" });
  if (home.titleLength === 0) findings.push({ id: "a11y_title_missing", severity: "warn" });
  if (home.imagesNoAlt > 0) {
    findings.push({ id: "a11y_images_no_alt", severity: "warn", detail: `${plural(home.imagesNoAlt, "image", "images")} of ${home.images} with no alt text` });
  }
  if (home.linksNoName > 0) findings.push({ id: "a11y_links_no_name", severity: "warn", detail: plural(home.linksNoName, "link", "links") });
  if (home.buttonsNoName > 0) findings.push({ id: "a11y_buttons_no_name", severity: "warn", detail: plural(home.buttonsNoName, "button", "buttons") });
  if (!home.hasH1) findings.push({ id: "a11y_no_h1", severity: "warn" });

  details.push(`Page language: ${home.lang ? "declared" : "not declared"}`);
  details.push(`Images without alt text: ${home.imagesNoAlt} of ${home.images}`);
  for (const p of [{ kind: "home" as PageKind, facts: home }, ...ev.pages]) {
    if (p.facts && p.facts.fields > 0) details.push(`Form fields without a label on the ${PAGE_KIND_LABELS[p.kind]}: ${p.facts.fieldsNoLabel} of ${p.facts.fields}`);
  }
  details.push(`Links without a name: ${home.linksNoName}`);
  details.push(`Buttons without a name: ${home.buttonsNoName}`);
  details.push(`Zoom on phones: ${home.zoomBlocked ? "blocked" : "allowed"}`);

  const status = worst(findings);
  const issues = findings.filter((f) => f.id !== "a11y_score_low").length;
  let summary: string;
  if (status === "pass") {
    summary = score !== null ? `Google scores the homepage ${score} of 100 for accessibility, and our checks found no barriers.` : "Our checks found no accessibility barriers on the homepage.";
  } else if (score !== null) {
    summary = issues
      ? `Google scores the homepage ${score} of 100 for accessibility, and our checks found ${plural(issues, "issue", "issues")}.`
      : `Google scores the homepage ${score} of 100 for accessibility; ${A11Y_SCORE_PASS} or more is the goal.`;
  } else {
    summary = `Our checks found ${plural(issues, "accessibility issue", "accessibility issues")} on the pages we read.`;
  }
  return result("accessibility", status, summary, details, findings);
}

/* ── 2. Speed on phones ─────────────────────────────────────────────────── */

export type SpeedEvidence = {
  home: PageFacts | null;
  speed: SpeedMeasure | null;
};

export const PERF_PASS = 90;
export const PERF_FAIL = 50;
export const LCP_WARN_MS = 2500;
export const LCP_FAIL_MS = 4000;
export const CLS_WARN = 0.1;
export const CLS_FAIL = 0.25;
export const INP_WARN_MS = 200;
export const INP_FAIL_MS = 500;
export const HEAVY_HTML_BYTES = 500_000;

function seconds(ms: number): string {
  return `${(Math.round(ms / 100) / 10).toFixed(1)} s`;
}

export function checkSpeed(ev: SpeedEvidence): SiteCheckResult {
  const { home, speed } = ev;
  if (!home) return result("speed", "skipped", "Could not be checked because the homepage did not load.", [], []);
  const findings: SiteFindingRef[] = [];
  const details: string[] = [];
  const perf = speed?.performance ?? null;
  const field = speed?.field ?? null;
  const measured = perf !== null || field !== null;

  if (!home.viewport) findings.push({ id: "speed_no_viewport", severity: "fail" });

  if (perf !== null) {
    details.push(`Google performance score on phones: ${perf} of 100`);
    if (perf < PERF_FAIL) findings.push({ id: "speed_score_low", severity: "fail", detail: `Performance score ${perf} of 100` });
    else if (perf < PERF_PASS) findings.push({ id: "speed_score_low", severity: "warn", detail: `Performance score ${perf} of 100` });
  }
  if (speed?.lcpMs != null) details.push(`Main content appears in ${seconds(speed.lcpMs)} in Google's phone test`);
  if (speed?.tbtMs != null) details.push(`Page busy for ${Math.round(speed.tbtMs)} ms in Google's phone test`);

  if (field) {
    if (field.lcpMs !== null) {
      details.push(`Real visitors: main content in ${seconds(field.lcpMs)}`);
      if (field.lcpMs > LCP_FAIL_MS) findings.push({ id: "speed_lcp_slow", severity: "fail", detail: `Real visitors wait ${seconds(field.lcpMs)} for the main content` });
      else if (field.lcpMs > LCP_WARN_MS) findings.push({ id: "speed_lcp_slow", severity: "warn", detail: `Real visitors wait ${seconds(field.lcpMs)} for the main content` });
    }
    if (field.cls !== null) {
      details.push(`Real visitors: layout shift ${field.cls.toFixed(2)}`);
      if (field.cls > CLS_FAIL) findings.push({ id: "speed_cls_high", severity: "fail", detail: `Layout shift ${field.cls.toFixed(2)} for real visitors` });
      else if (field.cls > CLS_WARN) findings.push({ id: "speed_cls_high", severity: "warn", detail: `Layout shift ${field.cls.toFixed(2)} for real visitors` });
    }
    if (field.inpMs !== null) {
      details.push(`Real visitors: response to a tap in ${field.inpMs} ms`);
      if (field.inpMs > INP_FAIL_MS) findings.push({ id: "speed_inp_slow", severity: "fail", detail: `Real visitors wait ${field.inpMs} ms after a tap` });
      else if (field.inpMs > INP_WARN_MS) findings.push({ id: "speed_inp_slow", severity: "warn", detail: `Real visitors wait ${field.inpMs} ms after a tap` });
    }
  } else if (speed) {
    details.push("Google does not have enough real-visitor data for this site yet");
  }

  const kb = Math.round(home.bytes / 1000);
  details.push(`Homepage HTML: ${kb} KB`);
  details.push(`Set up for phones: ${home.viewport ? "yes" : "no"}`);
  if (home.bytes > HEAVY_HTML_BYTES) findings.push({ id: "speed_page_heavy", severity: "warn", detail: `Homepage HTML is ${kb} KB` });

  if (!measured && !findings.some((f) => f.severity === "fail")) {
    // Not scored: one heavy page is not enough to grade speed on.
    return result("speed", "skipped", "Speed could not be measured just now, so it is not part of the score.", details, []);
  }

  const status = worst(findings);
  let summary: string;
  if (!measured) summary = "The site is not set up for phones. Google's speed test did not finish in time.";
  else if (status === "pass") summary = perf !== null ? `Google scores the homepage ${perf} of 100 for speed on phones.` : "Real visitors on phones get a quick, stable page.";
  else if (perf !== null) summary = `Google scores the homepage ${perf} of 100 for speed on phones, with ${plural(findings.length, "issue", "issues")} to fix.`;
  else summary = `Real visitors on phones run into ${plural(findings.length, "speed issue", "speed issues")}.`;
  return result("speed", status, summary, details, findings);
}

/* ── 3. Patient privacy ─────────────────────────────────────────────────── */

export type PrivacyEvidence = {
  /**
   * Every page we tried, with the catalogue tools found on it. state says
   * whether we read it ("read", the default), it moved to another site
   * ("elsewhere"), or it did not load ("failed").
   */
  pages: Array<{ kind: PageKind; trackers: string[]; state?: "read" | "elsewhere" | "failed" }>;
  /** Booking or portal sites on other hosts, which we do not read. */
  externalBooking?: string[];
};

const SENSITIVE: PageKind[] = ["booking", "portal", "forms"];

export function checkPrivacy(ev: PrivacyEvidence): SiteCheckResult {
  const findings: SiteFindingRef[] = [];
  const details: string[] = [];
  const pages = ev.pages;
  if (!pages.length) return result("privacy", "skipped", "Could not be checked because the homepage did not load.", [], []);

  // Only names from our own catalogue are ever reported.
  const known = (names: string[]) => names.filter((n) => !!trackerByName(n));

  // Tool name to the sensitive page kinds it runs on.
  const onSensitive = new Map<string, PageKind[]>();
  const everywhere = new Set<string>();
  for (const p of pages) {
    for (const name of known(p.trackers)) {
      everywhere.add(name);
      if (SENSITIVE.includes(p.kind) && reportsVisits(name)) onSensitive.set(name, [...(onSensitive.get(name) ?? []), p.kind]);
    }
  }
  const all = Array.from(everywhere);
  const replay = all.filter(isSessionReplay);
  const publicOnly = all.filter((n) => reportsVisits(n) && !isSessionReplay(n) && !onSensitive.has(n));
  const tagManager = all.includes("Google Tag Manager");

  if (onSensitive.size) {
    const parts = Array.from(onSensitive.entries()).map(([name, kinds]) => `${name} on the ${list(kinds.map((k) => PAGE_KIND_LABELS[k]))}`);
    findings.push({ id: "trackers_on_booking", severity: "fail", detail: parts.join("; ") });
  }
  if (replay.length) findings.push({ id: "session_replay", severity: "fail", detail: list(replay) });
  if (publicOnly.length) findings.push({ id: "trackers_on_public", severity: "warn", detail: list(publicOnly) });
  if (tagManager) {
    const where = pages.filter((p) => p.trackers.includes("Google Tag Manager")).map((p) => PAGE_KIND_LABELS[p.kind]);
    findings.push({ id: "tag_manager_present", severity: "warn", detail: `Google Tag Manager on the ${list(where)}` });
  }

  for (const p of pages) {
    const names = known(p.trackers);
    const label = PAGE_KIND_LABELS[p.kind];
    const state = p.state ?? "read";
    const what =
      state === "elsewhere" ? "moves to another site, not read" : state === "failed" ? "could not be read" : names.length ? names.join(", ") : "no tracking tools found";
    details.push(`${label.charAt(0).toUpperCase()}${label.slice(1)}: ${what}`);
  }
  for (const name of all) {
    const t = trackerByName(name)!;
    if (t.category !== "tag_manager") details.push(`${name} reports to ${t.company}`);
  }
  if (!pages.some((p) => SENSITIVE.includes(p.kind))) {
    details.push("No booking, patient portal or patient forms page on this site was linked from the homepage");
  }
  const external = ev.externalBooking ?? [];
  if (external.length) details.push(`Booking or portal hosted elsewhere, not read: ${external.join(", ")}`);

  const status = worst(findings);
  let summary: string;
  if (onSensitive.size) summary = "Advertising or analytics tools run on pages where patients book or sign in.";
  else if (replay.length) summary = "A session recording tool runs on the site and can capture what visitors do.";
  else if (publicOnly.length) summary = "Advertising or analytics tools run on public pages only, not on booking or patient pages.";
  else if (tagManager) summary = "Google Tag Manager is installed, and it can load tools the page code does not show.";
  else summary = "No advertising, analytics or session recording tools turned up on the pages we read.";
  return result("privacy", status, summary, details, findings);
}

/* ── 4. Found in search and AI answers ──────────────────────────────────── */

export type RobotsEvidence = { status: "found"; text: string } | { status: "missing" } | { status: "unknown" };
export type SitemapEvidence = "named" | "found" | "missing" | "unknown";

export type FindabilityEvidence = {
  home: PageFacts | null;
  headers: Headers | null;
  robots: RobotsEvidence;
  sitemap: SitemapEvidence;
  speed?: SpeedMeasure | null;
};

export const TITLE_MIN_CHARS = 10;

export function checkFindability(ev: FindabilityEvidence): SiteCheckResult {
  const { home } = ev;
  if (!home) return result("findability", "skipped", "Could not be checked because the homepage did not load.", [], []);
  const findings: SiteFindingRef[] = [];
  const details: string[] = [];

  const xRobots = ev.headers ? ev.headers["x-robots-tag"] : undefined;
  const headerNoindex = (Array.isArray(xRobots) ? xRobots.join(", ") : xRobots ?? "").toLowerCase();
  if (home.noindex || /\b(noindex|none)\b/.test(headerNoindex)) {
    findings.push({ id: "noindex_home", severity: "fail" });
    details.push("The homepage asks search engines not to list it");
  }

  let robotsFacts: RobotsFacts | null = null;
  if (ev.robots.status === "found") {
    robotsFacts = parseRobots(ev.robots.text);
    if (robotsFacts.blocksAll) {
      findings.push({ id: "robots_blocks_all", severity: "fail" });
      details.push("robots.txt turns away every search engine");
    } else {
      details.push("robots.txt lets search engines in");
    }
    if (robotsFacts.blockedAi.length) {
      findings.push({ id: "robots_blocks_ai", severity: "warn", detail: list(robotsFacts.blockedAi) });
      details.push(`robots.txt turns away: ${list(robotsFacts.blockedAi)}`);
    }
  } else if (ev.robots.status === "missing") {
    details.push("No robots.txt, which lets every search engine in");
  } else {
    details.push("robots.txt could not be read");
  }

  if (home.titleLength < TITLE_MIN_CHARS) {
    findings.push({ id: "seo_title_missing", severity: "warn", detail: home.titleLength ? `Page title is ${plural(home.titleLength, "character", "characters")}` : "No page title" });
  }
  details.push(home.titleLength ? `Page title: ${plural(home.titleLength, "character", "characters")}` : "Page title: missing");

  if (!home.description) findings.push({ id: "seo_description_missing", severity: "warn" });
  details.push(`Search description: ${home.description ? "present" : "missing"}`);

  const s = home.schema;
  if (!s.localBusiness && s.jsonLdBlocks - s.unreadable <= 0) {
    findings.push({ id: "schema_missing", severity: "warn", detail: s.unreadable ? `${plural(s.unreadable, "block", "blocks")} of structured data could not be read` : undefined });
    details.push(s.unreadable ? "Structured data: present but could not be read" : "Structured data: none found");
  } else if (!s.localBusiness) {
    findings.push({ id: "schema_no_local_business", severity: "warn" });
    details.push("Structured data: found, with no local practice type");
  } else if (!s.nap) {
    findings.push({ id: "schema_no_nap", severity: "warn" });
    details.push("Structured data: local practice, missing the address or phone");
  } else {
    details.push("Structured data: local practice with address and phone");
  }

  const sitemap: SitemapEvidence = robotsFacts && robotsFacts.sitemaps > 0 ? "named" : ev.sitemap;
  if (sitemap === "missing") {
    findings.push({ id: "sitemap_missing", severity: "warn" });
    details.push("Sitemap: not found");
  } else if (sitemap === "named") {
    details.push("Sitemap: named in robots.txt");
  } else if (sitemap === "found") {
    details.push("Sitemap: found");
  } else {
    details.push("Sitemap: could not be checked");
  }

  const seoScore = ev.speed?.seo ?? null;
  if (seoScore !== null) details.push(`Google search readiness score: ${seoScore} of 100`);

  const status = worst(findings);
  let summary: string;
  if (status === "pass") summary = "Search engines and AI tools can read the homepage, and your practice details are marked up for them.";
  else if (findings.some((f) => f.id === "noindex_home" || f.id === "robots_blocks_all")) summary = "The site tells search engines to stay away, which can keep the practice out of results.";
  else summary = `Search engines and AI tools can read the site, with ${plural(findings.length, "gap", "gaps")} that ${findings.length === 1 ? "makes" : "make"} the practice harder to find.`;
  return result("findability", status, summary, details, findings);
}

/* ── 5. Security basics ─────────────────────────────────────────────────── */

export type HttpsOutcome = "ok" | "certificate" | "timeout" | "unreachable";
export type HttpOutcome = "to_https" | "serves_page" | "redirect_other" | "error_status" | "no_answer";

export type SecurityEvidence = {
  /** How the request to https://host/ ended. */
  https: HttpsOutcome;
  /** How the one request to http://host/ was answered. */
  http: HttpOutcome;
  /** The protocol the homepage was finally read over, null when it was not read. */
  homeProtocol: "https:" | "http:" | null;
  headers: Headers | null;
};

export function checkSecurity(ev: SecurityEvidence): SiteCheckResult {
  if (!ev.homeProtocol) return result("security", "skipped", "Could not be checked because the homepage did not load.", [], []);
  if (ev.homeProtocol === "http:" && ev.https === "timeout") {
    // Slow is not the same as insecure. Leave it out of the score.
    return result("security", "error", "The secure address took too long to answer, so we could not check security basics.", [], []);
  }
  const findings: SiteFindingRef[] = [];
  const details: string[] = [];

  if (ev.homeProtocol === "http:") {
    const why = ev.https === "certificate" ? "certificate problem" : ev.https === "ok" ? "the secure address sends visitors to plain HTTP" : "no secure connection";
    findings.push({ id: "https_missing", severity: "fail", detail: why });
    details.push(`Homepage loads over plain HTTP (${why})`);
  } else {
    details.push("Homepage loads over HTTPS");
    if (ev.http === "serves_page") {
      findings.push({ id: "http_no_redirect", severity: "warn" });
      details.push("Plain HTTP visits are served without moving to HTTPS");
    } else if (ev.http === "to_https") {
      details.push("Plain HTTP visits are sent to HTTPS");
    } else if (ev.http === "redirect_other") {
      details.push("Plain HTTP visits are redirected; we did not follow further");
    } else if (ev.http === "no_answer") {
      details.push("The site does not answer over plain HTTP, which is fine");
    }
  }

  const h = checkHeaders(ev.headers, ev.homeProtocol);
  if (h.status === "fail" || h.status === "warn") {
    findings.push({ id: "headers_missing", severity: h.status, detail: h.findings[0]?.detail });
  }
  details.push(...h.details);

  const status = worst(findings);
  let summary: string;
  if (status === "pass") summary = "The homepage loads securely and sets the main browser security headers.";
  else if (ev.homeProtocol === "http:") summary = "The homepage does not load over a working HTTPS connection.";
  else summary = `The homepage loads over HTTPS, with ${plural(findings.length, "gap", "gaps")} in the basics.`;
  return result("security", status, summary, details, findings);
}
