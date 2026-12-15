import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { FINDING_LIBRARY, STRENGTH_TITLES } from "@/lib/website-check/finding-library";
import { TRACKER_CATALOGUE } from "@/lib/website-check/trackers";
import { SITE_CHECK_LABELS, SITE_CHECK_ORDER, SITE_RESULT_DISCLAIMER, type SiteCheckId, type SiteFindingId } from "@/lib/website-check/types";

/**
 * The copy rules for the Website Check finding library: every finding has
 * reviewed wording, and that wording is plain, calm and safe to put in front
 * of a practice owner and in a PDF.
 */

// Written out by hand so a new SiteFindingId without copy fails here, not in front of a visitor.
const ALL_IDS: SiteFindingId[] = [
  "a11y_score_low", "a11y_lang_missing", "a11y_images_no_alt", "a11y_inputs_no_label", "a11y_links_no_name",
  "a11y_buttons_no_name", "a11y_zoom_blocked", "a11y_no_h1", "a11y_title_missing",
  "speed_score_low", "speed_lcp_slow", "speed_cls_high", "speed_inp_slow", "speed_page_heavy", "speed_no_viewport",
  "trackers_on_booking", "trackers_on_public", "session_replay", "tag_manager_present",
  "seo_title_missing", "seo_description_missing", "schema_missing", "schema_no_local_business", "schema_no_nap",
  "sitemap_missing", "robots_blocks_all", "robots_blocks_ai", "noindex_home",
  "https_missing", "http_no_redirect", "headers_missing",
];

const PREFIX_CHECK: Array<[RegExp, SiteCheckId]> = [
  [/^a11y_/, "accessibility"],
  [/^speed_/, "speed"],
  [/^(trackers_|session_replay|tag_manager)/, "privacy"],
  [/^(seo_|schema_|sitemap_|robots_|noindex_)/, "findability"],
  [/^(https_|http_|headers_)/, "security"],
];

const entries = Object.entries(FINDING_LIBRARY) as Array<[SiteFindingId, (typeof FINDING_LIBRARY)[SiteFindingId]]>;
const allCopy = [...entries.flatMap(([, c]) => [c.title, c.why, c.fix]), ...Object.values(STRENGTH_TITLES)];

const ENGINE_FILES = ["scan.ts", "checks.ts", "trackers.ts", "pagespeed.ts", "scoring.ts", "finding-library.ts"].map((f) => `lib/website-check/${f}`);

describe("Website Check finding library", () => {
  it("has an entry for every finding id, and nothing else", () => {
    expect(Object.keys(FINDING_LIBRARY).sort()).toEqual([...ALL_IDS].sort());
    for (const [id, c] of entries) {
      expect({ id, title: !!c.title, why: !!c.why, fix: !!c.fix }).toEqual({ id, title: true, why: true, fix: true });
    }
  });

  it("files every finding under the right check", () => {
    for (const [id, c] of entries) {
      const expected = PREFIX_CHECK.find(([re]) => re.test(id))?.[1];
      expect({ id, check: c.check }).toEqual({ id, check: expected });
    }
  });

  it("has a strength title for every check", () => {
    expect(Object.keys(STRENGTH_TITLES).sort()).toEqual([...SITE_CHECK_ORDER].sort());
    expect(Object.keys(SITE_CHECK_LABELS).sort()).toEqual([...SITE_CHECK_ORDER].sort());
  });

  it('never says "free" (Ron, 2026-12-13): it is complimentary', () => {
    for (const s of allCopy) expect({ s, free: /\bfree\b/i.test(s) }).toEqual({ s, free: false });
    expect(SITE_RESULT_DISCLAIMER).toContain("complimentary");
  });

  it("has no em dashes, en dashes or exclamation marks, in the copy or anywhere in the engine files", () => {
    for (const s of allCopy) expect({ s, dash: /[–—]|&mdash;|&ndash;/.test(s), bang: s.includes("!") }).toEqual({ s, dash: false, bang: false });
    for (const f of ENGINE_FILES) {
      const text = readFileSync(f, "utf8");
      expect({ f, dash: /[–—]|&mdash;|&ndash;|\\u2014|\\u2013/.test(text) }).toEqual({ f, dash: false });
    }
  });

  it("states no statistics or numbers", () => {
    for (const s of allCopy) {
      expect({ s, digits: /\d/.test(s) }).toEqual({ s, digits: false });
      expect({ s, stat: /\b(percent|most practices|studies show|on average)\b/i.test(s) }).toEqual({ s, stat: false });
    }
  });

  it('never says "certified" and never promises an outcome', () => {
    for (const s of allCopy) {
      // "certificate" (the HTTPS kind) is fine; a claim of certification is not.
      expect({ s, certified: /certified|certification|accredit/i.test(s) }).toEqual({ s, certified: false });
      expect({ s, promise: /guarantee|you will be (secure|compliant)|makes you (secure|compliant)|fully compliant|ensure compliance/i.test(s) }).toEqual({
        s,
        promise: false,
      });
    }
  });

  it("draws no legal conclusions, and says where HIPAA risk concentrates instead", () => {
    for (const s of allCopy) {
      expect({ s, legal: /violat|illegal|unlawful|against the law|non-?compliant|lawsuit|sued|liable|liability|penalt|fine[sd]?\b/i.test(s) }).toEqual({ s, legal: false });
    }
    expect(FINDING_LIBRARY.trackers_on_booking.why).toMatch(/where HIPAA risk concentrates/);
    // Privacy copy says what a tool can send and to whom.
    expect(FINDING_LIBRARY.trackers_on_booking.why).toMatch(/can send .* to the company that makes the tool/);
  });

  it("avoids banned marketing words", () => {
    const banned = /revolutioni[sz]e|supercharge|cutting[ -]edge|effortless|transform your|next level|harness the power|world[ -]class|seamless|learn more|unlock|game[ -]changer/i;
    for (const s of allCopy) expect({ s, banned: banned.test(s) }).toEqual({ s, banned: false });
  });

  it("uses sentence case titles and keeps each fix to one short line", () => {
    const proper = new Set(["Google", "Google's", "HTTPS", "HTTP", "AI", "Tag", "Manager", "HIPAA"]);
    for (const [id, c] of entries) {
      const capitalised = c.title.split(" ").slice(1).filter((w) => /^[A-Z][a-z]/.test(w) && !proper.has(w));
      expect({ id, capitalised }).toEqual({ id, capitalised: [] });
      expect({ id, fixLength: c.fix.length < 160 }).toEqual({ id, fixLength: true });
      expect(c.fix.includes("\n")).toBe(false);
      expect(c.why.split(/(?<=\.)\s+/).length).toBeLessThanOrEqual(3);
    }
  });

  it("mentions Red Rose Studio sparingly", () => {
    const mentions = entries.filter(([, c]) => /Red Rose/.test(`${c.why} ${c.fix}`));
    expect(mentions.length).toBeGreaterThan(0);
    expect(mentions.length).toBeLessThanOrEqual(4);
  });

  it("names tracking tools only from the catalogue, each once", () => {
    const names = TRACKER_CATALOGUE.map((t) => t.name);
    expect(new Set(names).size).toBe(names.length);
    for (const n of names) expect({ n, free: /\bfree\b/i.test(n) }).toEqual({ n, free: false });
  });
});
