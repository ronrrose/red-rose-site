/**
 * Shared shapes for the Complimentary Practice Website Check (Red Rose Studio).
 * Safe to import from client components: no Node APIs here.
 *
 * The check reads a practice's public website the way a visitor's browser
 * does and grades five things: accessibility, phone speed, patient privacy
 * (tracking tools on booking and portal pages), search and AI readability,
 * and security basics. The network work reuses the Security Check's SSRF
 * fences (lib/security-check/target.ts, safe-fetch.ts).
 */

export type SiteCheckId = "accessibility" | "speed" | "privacy" | "findability" | "security";
export type SiteCheckStatus = "pass" | "warn" | "fail" | "skipped" | "error";
export type SiteSeverity = "fail" | "warn";

export type SiteFindingId =
  // accessibility
  | "a11y_score_low"
  | "a11y_lang_missing"
  | "a11y_images_no_alt"
  | "a11y_inputs_no_label"
  | "a11y_links_no_name"
  | "a11y_buttons_no_name"
  | "a11y_zoom_blocked"
  | "a11y_no_h1"
  | "a11y_title_missing"
  // speed
  | "speed_score_low"
  | "speed_lcp_slow"
  | "speed_cls_high"
  | "speed_inp_slow"
  | "speed_page_heavy"
  | "speed_no_viewport"
  // privacy
  | "trackers_on_booking"
  | "trackers_on_public"
  | "session_replay"
  | "tag_manager_present"
  // findability
  | "seo_title_missing"
  | "seo_description_missing"
  | "schema_missing"
  | "schema_no_local_business"
  | "schema_no_nap"
  | "sitemap_missing"
  | "robots_blocks_all"
  | "robots_blocks_ai"
  | "noindex_home"
  // security
  | "https_missing"
  | "http_no_redirect"
  | "headers_missing";

export type SiteFindingRef = {
  id: SiteFindingId;
  severity: SiteSeverity;
  /**
   * What we saw, built only from fixed vocabulary, counts, scores, tool names
   * from our own list and hostnames that passed a strict pattern.
   * Never raw page text.
   */
  detail?: string;
};

export type SiteCheckResult = {
  id: SiteCheckId;
  label: string;
  status: SiteCheckStatus;
  weight: number;
  /** One plain sentence for the results card. */
  summary: string;
  /** Short facts, fixed vocabulary only (counts, scores, tool names, page kinds). */
  details: string[];
  findings: SiteFindingRef[];
};

export type ResolvedSiteFinding = SiteFindingRef & {
  check: SiteCheckId;
  title: string;
  why: string;
  fix: string;
};

export type SiteStrength = { check: SiteCheckId; title: string; summary: string };

/** The kinds of page the check reads. Booking and portal pages matter most for privacy. */
export type PageKind = "home" | "booking" | "portal" | "forms" | "contact";

export type PageRead = {
  kind: PageKind;
  /** Path only, for display (the host is the result's host). */
  path: string;
  status: number | null;
  bytes: number | null;
  /** Tracking tools found on this page, by our own display names. */
  trackers: string[];
};

export type SiteRequestRecord = {
  method: "GET" | "HEAD";
  url: string;
  status: number | null;
  error?: string;
};

/** Google PageSpeed Insights, mobile. Null fields mean not measured. */
export type SpeedMeasure = {
  source: "pagespeed";
  /** Lighthouse category scores, 0 to 100. */
  performance: number | null;
  accessibility: number | null;
  seo: number | null;
  /** Lab values from the mobile run. */
  lcpMs: number | null;
  cls: number | null;
  tbtMs: number | null;
  /** Real-visitor data (Chrome UX Report) when Google has enough of it. */
  field: { lcpMs: number | null; inpMs: number | null; cls: number | null } | null;
  /** Failing Lighthouse accessibility audits: Google's own titles, at most 8. */
  failingAudits: Array<{ id: string; title: string }>;
};

export type WebsiteCheckResult = {
  version: 1;
  kind: "website";
  host: string;
  domain: string;
  scannedAt: string;
  score: number;
  grade: "A" | "B" | "C" | "D" | "F";
  checks: SiteCheckResult[];
  /** Top three to five, most serious first. */
  findings: ResolvedSiteFinding[];
  /** Shown only when there are fewer than three findings. */
  strengths: SiteStrength[];
  /** The pages read, for the "what we looked at" list. */
  pages: PageRead[];
  /** Booking or portal links that leave the site: hostnames only, pattern-checked. Not fetched. */
  externalBooking: string[];
  /** Null when PageSpeed Insights could not run in time or is not configured. */
  speed: SpeedMeasure | null;
  /** Every request the check made to the practice's site, for the visitor and for audit. */
  requests: SiteRequestRecord[];
  /** The homepage URL after redirects. */
  pageUrl: string | null;
};

export const SITE_CHECK_LABELS: Record<SiteCheckId, string> = {
  accessibility: "Accessibility",
  speed: "Speed on phones",
  privacy: "Patient privacy",
  findability: "Found in search and AI answers",
  security: "Security basics",
};

/** Weights add to 100. */
export const SITE_CHECK_WEIGHTS: Record<SiteCheckId, number> = {
  accessibility: 25,
  privacy: 20,
  speed: 20,
  findability: 20,
  security: 15,
};

export const SITE_CHECK_ORDER: SiteCheckId[] = ["accessibility", "speed", "privacy", "findability", "security"];

/** The disclaimer every result carries. */
export const SITE_RESULT_DISCLAIMER =
  "This complimentary check reads public pages only. It is not a full accessibility audit, a legal opinion or a HIPAA compliance determination.";

/** The checkbox text. Versioned so a stored authorization proves what was agreed. */
export const SITE_AUTHORIZATION_TEXT =
  "I own or manage this website and ask Red Rose Technologies to run a public check of it.";
export const SITE_AUTHORIZATION_VERSION = "2026-12-14";

/** What the scan API returns. */
export type WebsiteCheckResponse =
  | { ok: true; result: WebsiteCheckResult; signature: string | null; message?: string }
  | { ok: false; error: string; /** Set when the check is closed (production without a database). */ unavailable?: true };

/** POST /api/website-check/scan body. */
export type WebsiteCheckRequest = {
  domain: string;
  /** The authorization checkbox. Must be exactly true. */
  authorized: true;
  /** Honeypot: a real browser leaves it empty. */
  website?: string;
};

export const SITE_REPORT_ROLES = ["Owner or doctor", "Office manager", "Front desk", "Marketing", "Other"] as const;
export type SiteReportRole = (typeof SITE_REPORT_ROLES)[number];

/** POST /api/website-check/report body: the result exactly as the scan returned it, plus contact details. */
export type WebsiteReportRequest = {
  result: WebsiteCheckResult;
  signature: string | null;
  name: string;
  practice: string;
  email: string;
  phone?: string;
  role: SiteReportRole;
  /** Honeypot. */
  website?: string;
};

export type WebsiteReportResponse =
  | { ok: true; message: string }
  | { ok: false; error: string; field?: "name" | "practice" | "email" | "phone" | "role" };
