import { describe, expect, it } from "vitest";
import {
  checkAccessibility,
  checkFindability,
  checkPrivacy,
  checkSecurity,
  checkSpeed,
  parseRobots,
  readPage,
  viewportBlocksZoom,
  type PageFacts,
} from "@/lib/website-check/checks";
import { detectTrackers, TRACKER_CATALOGUE } from "@/lib/website-check/trackers";
import { planPages } from "@/lib/website-check/scan";
import { gradeFor, scoreChecks, strengths, topFindings } from "@/lib/website-check/scoring";
import { SITE_CHECK_WEIGHTS, type SiteCheckResult, type SpeedMeasure } from "@/lib/website-check/types";

/**
 * Every pass, warn and fail edge of the five Website Check grades, on small
 * HTML fixtures. No network.
 */

const GOOD_HEADERS = {
  "strict-transport-security": "max-age=63072000; includeSubDomains",
  "content-security-policy": "default-src 'self'; frame-ancestors 'self'",
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
  "x-frame-options": "SAMEORIGIN",
};

const DENTIST_LD = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "Dentist",
  name: "Smile Dental",
  telephone: "+1-555-0100",
  address: { "@type": "PostalAddress", streetAddress: "1 Main St", addressLocality: "Miramar" },
});

function page(opts: { head?: string; body?: string; lang?: string | null; ld?: string | null; viewport?: string | null; title?: string | null } = {}): string {
  const lang = opts.lang === undefined ? ' lang="en"' : opts.lang === null ? "" : ` lang="${opts.lang}"`;
  const viewport = opts.viewport === undefined ? "width=device-width, initial-scale=1" : opts.viewport;
  const title = opts.title === undefined ? "Smile Dental, family dentist in Miramar" : opts.title;
  const ld = opts.ld === undefined ? DENTIST_LD : opts.ld;
  return [
    `<!doctype html><html${lang}><head><meta charset="utf-8">`,
    viewport === null ? "" : `<meta name="viewport" content="${viewport}">`,
    title === null ? "" : `<title>${title}</title>`,
    '<meta name="description" content="Family dentistry in Miramar. Book online or call.">',
    ld === null ? "" : `<script type="application/ld+json">${ld}</script>`,
    opts.head ?? "",
    "</head><body>",
    opts.body ?? '<h1>Smile Dental</h1><img src="/dr.jpg" alt="Dr. Lee"><img src="/line.svg" alt=""><a href="/book">Book a visit</a>',
    "</body></html>",
  ].join("");
}

const CLEAN = readPage(page());

function speedOf(over: Partial<SpeedMeasure> = {}): SpeedMeasure {
  return {
    source: "pagespeed",
    performance: 95,
    accessibility: 96,
    seo: 100,
    lcpMs: 1800,
    cls: 0.01,
    tbtMs: 50,
    field: { lcpMs: 1900, inpMs: 120, cls: 0.02 },
    failingAudits: [],
    ...over,
  };
}

const ids = (r: SiteCheckResult) => r.findings.map((f) => f.id);

/* ── Reading a page ─────────────────────────────────────────────────────── */

describe("readPage", () => {
  it("reads a clean page with no issues", () => {
    expect(CLEAN).toMatchObject({
      lang: true,
      hasH1: true,
      images: 2,
      imagesNoAlt: 0,
      fieldsNoLabel: 0,
      linksNoName: 0,
      buttonsNoName: 0,
      viewport: true,
      zoomBlocked: false,
      description: true,
      noindex: false,
      schema: { jsonLdBlocks: 1, unreadable: 0, localBusiness: true, nap: true },
    });
    expect(CLEAN.titleLength).toBeGreaterThan(10);
  });

  it("counts images with no alt attribute, but not empty alt, hidden images or noscript pixels", () => {
    const f = readPage(
      page({
        body:
          '<h1>x</h1><img src="a.jpg"><img src="b.jpg" alt=""><img src="c.jpg" aria-hidden="true"><img src="d.jpg" role="presentation">' +
          '<noscript><img height="1" width="1" src="https://www.facebook.com/tr?id=1&ev=PageView"></noscript><IMG SRC="e.jpg">',
      })
    );
    expect(f.imagesNoAlt).toBe(2);
    expect(f.images).toBe(3);
  });

  it("finds form fields with no label, and accepts every labelling method", () => {
    const f = readPage(
      page({
        body:
          '<h1>x</h1><form>' +
          '<label for="a">Name</label><input id="a">' +
          "<label>Phone <input type=\"tel\"></label>" +
          '<input aria-label="Email"><input aria-labelledby="lbl"><input title="Date of birth">' +
          '<input type="hidden" name="t"><input type="submit"><input type="button" value="Go">' +
          '<input placeholder="Insurance"><select name="s"></select><textarea></textarea>' +
          "</form>",
      })
    );
    expect(f.fields).toBe(8);
    expect(f.fieldsNoLabel).toBe(3);
  });

  it("finds links and buttons with no name, and accepts text, labels and image alt", () => {
    const f = readPage(
      page({
        body:
          '<h1>x</h1><a href="/a"><i class="icon-phone"></i></a><a href="/b"><img src="i.png" alt="Map"></a>' +
          '<a href="/c"><span class="sr-only">Call us</span><svg></svg></a><a href="/d" aria-label="Facebook"><svg></svg></a>' +
          '<a href="/e"><svg><title>Instagram</title></svg></a><a name="top"></a><a href="/f" aria-hidden="true"></a>' +
          '<button><svg></svg></button><button aria-label="Open menu"><svg></svg></button><button>Send</button><input type="button">',
      })
    );
    expect(f.linksNoName).toBe(1);
    expect(f.buttonsNoName).toBe(2);
  });

  it("does not take an SVG title for the page title", () => {
    const f = readPage(page({ title: null, body: "<h1>x</h1><svg><title>Logo of the practice</title></svg>" }));
    expect(f.titleLength).toBe(0);
  });

  it("ignores markup inside comments and scripts", () => {
    const f = readPage(page({ body: '<h1>x</h1><!-- <img src="old.jpg"> --><script>document.write("<img src=x>")</script>' }));
    expect(f.images).toBe(0);
  });

  it("stays fast on hostile markup: unclosed tags, unclosed quotes, thousands of fields and labels", () => {
    const size = 1_400_000;
    const hostile = [
      "<a href=x>".repeat(size / 10 / 4),
      "<input".repeat(size / 6 / 4),
      `<a href="/y"><span aria-label="${" x".repeat(size / 2 / 8)}`,
      "<label>a</label><input>".repeat(size / 23 / 4),
    ].join("");
    const started = Date.now();
    const f = readPage(hostile);
    detectTrackers(hostile + "<img src=".repeat(20_000));
    expect(Date.now() - started).toBeLessThan(3000);
    expect(f.fields).toBeGreaterThan(10_000);
  });

  it("spots blocked zoom: user-scalable=no or 0, or maximum-scale under 2", () => {
    expect(viewportBlocksZoom("width=device-width, initial-scale=1, user-scalable=no")).toBe(true);
    expect(viewportBlocksZoom("width=device-width,user-scalable=0")).toBe(true);
    expect(viewportBlocksZoom("width=device-width, maximum-scale=1")).toBe(true);
    expect(viewportBlocksZoom("width=device-width, maximum-scale=1.5")).toBe(true);
    expect(viewportBlocksZoom("width=device-width, maximum-scale=2")).toBe(false);
    expect(viewportBlocksZoom("width=device-width, initial-scale=1")).toBe(false);
  });
});

/* ── 1. Accessibility ───────────────────────────────────────────────────── */

describe("check 1: accessibility", () => {
  it("passes a clean page with a Google score of 90 or more", () => {
    const r = checkAccessibility({ home: CLEAN, pages: [], speed: speedOf({ accessibility: 90 }) });
    expect(r.status).toBe("pass");
    expect(r.summary).toMatch(/90 of 100/);
  });

  it("warns at a Google score of 70 to 89 and lists Google's failing audits", () => {
    const r = checkAccessibility({
      home: CLEAN,
      pages: [],
      speed: speedOf({ accessibility: 89, failingAudits: [{ id: "color-contrast", title: "Background and foreground colors do not have a sufficient contrast ratio." }] }),
    });
    expect(r.status).toBe("warn");
    expect(r.findings[0]).toMatchObject({ id: "a11y_score_low", severity: "warn", detail: "Google accessibility score 89 of 100" });
    expect(r.details).toContain("Google flagged: Background and foreground colors do not have a sufficient contrast ratio.");
    expect(checkAccessibility({ home: CLEAN, pages: [], speed: speedOf({ accessibility: 70 }) }).status).toBe("warn");
  });

  it("fails under 70", () => {
    const r = checkAccessibility({ home: CLEAN, pages: [], speed: speedOf({ accessibility: 69 }) });
    expect(r.status).toBe("fail");
    expect(r.findings[0]).toMatchObject({ id: "a11y_score_low", severity: "fail" });
    expect(r.summary).toBe("Google scores the homepage 69 of 100 for accessibility; 90 or more is the goal.");
  });

  it("fails when zoom is blocked, even with a good score", () => {
    const r = checkAccessibility({ home: readPage(page({ viewport: "width=device-width, maximum-scale=1, user-scalable=no" })), pages: [], speed: speedOf() });
    expect(r.status).toBe("fail");
    expect(ids(r)).toEqual(["a11y_zoom_blocked"]);
  });

  it("warns on homepage issues: language, title, alt text, link and button names, no main heading", () => {
    const home = readPage(page({ lang: null, title: null, body: '<img src="a.jpg"><a href="/x"><i></i></a><button></button>' }));
    const r = checkAccessibility({ home, pages: [], speed: null });
    expect(r.status).toBe("warn");
    expect(ids(r).sort()).toEqual(["a11y_buttons_no_name", "a11y_images_no_alt", "a11y_lang_missing", "a11y_links_no_name", "a11y_no_h1", "a11y_title_missing"]);
    expect(r.findings.find((f) => f.id === "a11y_images_no_alt")?.detail).toBe("1 image of 1 with no alt text");
  });

  it("warns for unlabeled fields on the homepage, fails for them on a booking or forms page", () => {
    const withField = readPage(page({ body: '<h1>x</h1><form><input name="q"></form>' }));
    const home = checkAccessibility({ home: withField, pages: [], speed: null });
    expect(home.findings).toEqual([{ id: "a11y_inputs_no_label", severity: "warn", detail: "1 field on the homepage" }]);

    const booking = checkAccessibility({ home: CLEAN, pages: [{ kind: "booking", facts: withField }], speed: null });
    expect(booking.status).toBe("fail");
    expect(booking.findings[0]).toEqual({ id: "a11y_inputs_no_label", severity: "fail", detail: "1 field on the booking page" });

    const contact = checkAccessibility({ home: CLEAN, pages: [{ kind: "contact", facts: withField }], speed: null });
    expect(contact.status).toBe("warn");
  });

  it("says when Google's measure is missing and grades on the page checks", () => {
    const r = checkAccessibility({ home: CLEAN, pages: [], speed: null });
    expect(r.status).toBe("pass");
    expect(r.details[0]).toMatch(/did not run this time/);
  });

  it("is skipped with no homepage", () => {
    expect(checkAccessibility({ home: null, pages: [], speed: null }).status).toBe("skipped");
  });
});

/* ── 2. Speed ───────────────────────────────────────────────────────────── */

describe("check 2: speed on phones", () => {
  it("passes a performance score of 90 or more with good field data", () => {
    expect(checkSpeed({ home: CLEAN, speed: speedOf({ performance: 90 }) }).status).toBe("pass");
  });

  it("warns at 50 to 89 and fails under 50", () => {
    expect(checkSpeed({ home: CLEAN, speed: speedOf({ performance: 89 }) }).findings).toEqual([
      { id: "speed_score_low", severity: "warn", detail: "Performance score 89 of 100" },
    ]);
    expect(checkSpeed({ home: CLEAN, speed: speedOf({ performance: 50 }) }).status).toBe("warn");
    expect(checkSpeed({ home: CLEAN, speed: speedOf({ performance: 49 }) }).status).toBe("fail");
  });

  it("grades real-visitor LCP, CLS and INP at Google's thresholds", () => {
    const at = (field: NonNullable<SpeedMeasure["field"]>) => checkSpeed({ home: CLEAN, speed: speedOf({ field }) });
    expect(at({ lcpMs: 2500, inpMs: 200, cls: 0.1 }).status).toBe("pass");
    expect(ids(at({ lcpMs: 2600, inpMs: 120, cls: 0.02 }))).toEqual(["speed_lcp_slow"]);
    expect(at({ lcpMs: 4100, inpMs: 120, cls: 0.02 }).findings[0]).toMatchObject({ severity: "fail", detail: "Real visitors wait 4.1 s for the main content" });
    expect(at({ lcpMs: 1900, inpMs: 120, cls: 0.11 }).findings[0]).toMatchObject({ id: "speed_cls_high", severity: "warn" });
    expect(at({ lcpMs: 1900, inpMs: 120, cls: 0.26 }).findings[0]).toMatchObject({ id: "speed_cls_high", severity: "fail" });
    expect(at({ lcpMs: 1900, inpMs: 201, cls: 0.02 }).findings[0]).toMatchObject({ id: "speed_inp_slow", severity: "warn" });
    expect(at({ lcpMs: 1900, inpMs: 501, cls: 0.02 }).findings[0]).toMatchObject({ id: "speed_inp_slow", severity: "fail", detail: "Real visitors wait 501 ms after a tap" });
  });

  it("fails a page with no viewport, measured or not", () => {
    const home = readPage(page({ viewport: null }));
    expect(ids(checkSpeed({ home, speed: speedOf() }))).toEqual(["speed_no_viewport"]);
    expect(checkSpeed({ home, speed: null }).status).toBe("fail");
  });

  it("warns on homepage HTML over 500 KB", () => {
    const heavy: PageFacts = { ...CLEAN, bytes: 600_000 };
    expect(checkSpeed({ home: heavy, speed: speedOf() }).findings).toEqual([{ id: "speed_page_heavy", severity: "warn", detail: "Homepage HTML is 600 KB" }]);
    expect(checkSpeed({ home: { ...CLEAN, bytes: 500_000 }, speed: speedOf() }).status).toBe("pass");
  });

  it("is skipped, not scored, when PageSpeed is missing and nothing failed", () => {
    const r = checkSpeed({ home: { ...CLEAN, bytes: 600_000 }, speed: null });
    expect(r.status).toBe("skipped");
    expect(r.findings).toEqual([]);
    expect(r.summary).toMatch(/could not be measured just now/);
    expect(r.details).toContain("Homepage HTML: 600 KB");
  });

  it("says when Google has no real-visitor data", () => {
    const r = checkSpeed({ home: CLEAN, speed: speedOf({ field: null }) });
    expect(r.status).toBe("pass");
    expect(r.details).toContain("Google does not have enough real-visitor data for this site yet");
  });
});

/* ── 3. Privacy and tracker detection ───────────────────────────────────── */

const META_PIXEL =
  "<script>!function(f,b,e,v,n,t,s){n=f.fbq=function(){};t=b.createElement(e);t.async=!0;t.src=v;}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init', '1234567890');fbq('track', 'PageView');</script>";
const GA4 = '<script async src="https://www.googletagmanager.com/gtag/js?id=G-ABC123"></script><script>gtag("config", "G-ABC123");</script>';
const GOOGLE_ADS = '<script async src="https://www.googletagmanager.com/gtag/js?id=AW-999"></script>';
const GTM = "<script>(function(w,d,s,l,i){w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});j.src='https://www.googletagmanager.com/gtm.js?id='+i;})(window,document,'script','dataLayer','GTM-ABCD');</script>";
const HOTJAR = "<script>(function(h,o,t,j,a,r){h._hjSettings={hjid:123,hjsv:6};r.src=t+h._hjSettings.hjid+j;})(window,document,'https://static.hotjar.com/c/hotjar-','.js?sv=');</script>";
const CLARITY = '<script type="text/javascript">(function(c,l,a,r,i,t,y){t.src="https://www.clarity.ms/tag/"+i;})(window, document, "clarity", "script", "abc");</script>';

describe("tracker detection", () => {
  it("finds tools by script address and by their loader snippets", () => {
    expect(detectTrackers(page({ head: META_PIXEL }))).toEqual(["Meta Pixel"]);
    expect(detectTrackers(page({ head: GA4 }))).toEqual(["Google Analytics"]);
    expect(detectTrackers(page({ head: GOOGLE_ADS }))).toEqual(["Google Ads"]);
    expect(detectTrackers(page({ head: GTM }))).toEqual(["Google Tag Manager"]);
    expect(detectTrackers(page({ head: HOTJAR }))).toEqual(["Hotjar"]);
    expect(detectTrackers(page({ head: CLARITY }))).toEqual(["Microsoft Clarity"]);
    expect(detectTrackers(page({ body: '<noscript><img height="1" width="1" src="https://www.facebook.com/tr?id=1&ev=PageView&noscript=1"></noscript>' }))).toEqual(["Meta Pixel"]);
    expect(detectTrackers(page({ head: '<script src="//snap.licdn.com/li.lms-analytics/insight.min.js"></script><script src="https://s.pinimg.com/ct/core.js"></script>' }))).toEqual([
      "LinkedIn Insight Tag",
      "Pinterest Tag",
    ]);
  });

  it("does not count a mention in page text, a prefetch hint or JSON-LD", () => {
    const html = page({
      head: '<link rel="dns-prefetch" href="//connect.facebook.net"><link rel="preconnect" href="https://static.hotjar.com">',
      ld: JSON.stringify({ "@type": "Dentist", sameAs: ["https://www.facebook.com/tr?id=1"] }),
      body: "<h1>x</h1><p>We removed fbq('init') and static.hotjar.com/c/hotjar- from our site.</p>",
    });
    expect(detectTrackers(html)).toEqual([]);
  });

  it("has a category and company for every catalogue entry", () => {
    for (const t of TRACKER_CATALOGUE) {
      expect(["advertising", "analytics", "session_replay", "tag_manager"]).toContain(t.category);
      expect(t.company.length).toBeGreaterThan(0);
    }
    expect(TRACKER_CATALOGUE.map((t) => t.name)).toEqual([
      "Meta Pixel", "Google Analytics", "Google Ads", "Google Tag Manager", "TikTok Pixel", "LinkedIn Insight Tag",
      "Microsoft Advertising", "X (Twitter) Pixel", "Snap Pixel", "Pinterest Tag", "Nextdoor Pixel", "Microsoft Clarity",
      "Hotjar", "FullStory", "Mouseflow", "Lucky Orange", "Smartlook", "LogRocket", "Crazy Egg",
    ]);
  });
});

describe("check 3: patient privacy", () => {
  it("fails Meta Pixel on a booking page, naming the tool and the page", () => {
    const r = checkPrivacy({
      pages: [
        { kind: "home", trackers: ["Meta Pixel"] },
        { kind: "booking", trackers: detectTrackers(page({ head: META_PIXEL })) },
      ],
    });
    expect(r.status).toBe("fail");
    expect(r.findings).toEqual([{ id: "trackers_on_booking", severity: "fail", detail: "Meta Pixel on the booking page" }]);
    expect(r.details).toContain("Meta Pixel reports to Meta");
  });

  it("warns for Google Analytics on the homepage only", () => {
    const r = checkPrivacy({ pages: [{ kind: "home", trackers: detectTrackers(page({ head: GA4 })) }, { kind: "contact", trackers: [] }] });
    expect(r.status).toBe("warn");
    expect(r.findings).toEqual([{ id: "trackers_on_public", severity: "warn", detail: "Google Analytics" }]);
  });

  it("fails a session replay tool anywhere", () => {
    const r = checkPrivacy({ pages: [{ kind: "home", trackers: detectTrackers(page({ head: HOTJAR })) }] });
    expect(r.status).toBe("fail");
    expect(r.findings).toEqual([{ id: "session_replay", severity: "fail", detail: "Hotjar" }]);
  });

  it("raises both findings for session replay on a portal page", () => {
    const r = checkPrivacy({ pages: [{ kind: "home", trackers: [] }, { kind: "portal", trackers: ["FullStory"] }, { kind: "forms", trackers: ["Google Analytics", "FullStory"] }] });
    expect(r.findings).toEqual([
      { id: "trackers_on_booking", severity: "fail", detail: "FullStory on the patient portal page and patient forms page; Google Analytics on the patient forms page" },
      { id: "session_replay", severity: "fail", detail: "FullStory" },
    ]);
  });

  it("warns that Google Tag Manager can load tools we cannot see", () => {
    const r = checkPrivacy({ pages: [{ kind: "home", trackers: ["Google Tag Manager"] }, { kind: "booking", trackers: ["Google Tag Manager"] }] });
    expect(r.status).toBe("warn");
    expect(r.findings).toEqual([{ id: "tag_manager_present", severity: "warn", detail: "Google Tag Manager on the homepage and booking page" }]);
  });

  it("passes with no tools, notes outside booking hosts, and ignores names outside the catalogue", () => {
    const r = checkPrivacy({ pages: [{ kind: "home", trackers: ["Something Else"] }], externalBooking: ["www.zocdoc.com"] });
    expect(r.status).toBe("pass");
    expect(r.details).toContain("Homepage: no tracking tools found");
    expect(r.details).toContain("Booking or portal hosted elsewhere, not read: www.zocdoc.com");
  });

  it("never says the practice violates HIPAA", () => {
    const r = checkPrivacy({ pages: [{ kind: "booking", trackers: ["Meta Pixel", "Hotjar"] }] });
    expect([r.summary, ...r.details, ...r.findings.map((f) => f.detail ?? "")].join(" ")).not.toMatch(/violat|illegal|unlawful|breach/i);
  });
});

/* ── 4. Findability ─────────────────────────────────────────────────────── */

describe("robots.txt", () => {
  it("reads groups, sitemaps and the AI crawlers it turns away", () => {
    const r = parseRobots(
      ["User-agent: *", "Disallow: /wp-admin/", "Allow: /wp-admin/admin-ajax.php", "", "User-agent: GPTBot", "User-agent: ClaudeBot", "Disallow: /", "", "User-agent: Google-Extended", "Disallow: /private", "Sitemap: https://smile.com/sitemap_index.xml"].join("\n")
    );
    expect(r).toEqual({ blocksAll: false, blockedAi: ["GPTBot", "ClaudeBot"], sitemaps: 1 });
  });

  it("sees a whole-site block for every crawler, unless Allow: / undoes it", () => {
    expect(parseRobots("User-agent: *\nDisallow: /").blocksAll).toBe(true);
    expect(parseRobots("user-agent: *\r\ndisallow: /* # everything").blocksAll).toBe(true);
    expect(parseRobots("User-agent: *\nDisallow: /\nAllow: /").blocksAll).toBe(false);
    expect(parseRobots("User-agent: *\nDisallow:").blocksAll).toBe(false);
    expect(parseRobots("User-agent: Googlebot\nDisallow: /").blocksAll).toBe(false);
  });
});

describe("check 4: found in search and AI answers", () => {
  const ok = { headers: {}, robots: { status: "found" as const, text: "User-agent: *\nDisallow:\nSitemap: https://smile.com/sitemap.xml" }, sitemap: "unknown" as const };

  it("passes a page with a title, description, local business schema, open robots and a sitemap", () => {
    const r = checkFindability({ home: CLEAN, ...ok });
    expect(r.status).toBe("pass");
    expect(r.details).toContain("Sitemap: named in robots.txt");
  });

  it("warns on a missing or short title and a missing description", () => {
    const short = readPage(page({ title: "Home" }).replace(/<meta name="description"[^>]*>/, ""));
    const r = checkFindability({ home: short, ...ok });
    expect(r.status).toBe("warn");
    expect(r.findings).toEqual([
      { id: "seo_title_missing", severity: "warn", detail: "Page title is 4 characters" },
      { id: "seo_description_missing", severity: "warn" },
    ]);
    expect(checkFindability({ home: readPage(page({ title: null })), ...ok }).findings[0]).toMatchObject({ id: "seo_title_missing", detail: "No page title" });
  });

  it("grades structured data: none, no local type, no address or phone, then complete in a @graph", () => {
    expect(ids(checkFindability({ home: readPage(page({ ld: null })), ...ok }))).toEqual(["schema_missing"]);
    expect(ids(checkFindability({ home: readPage(page({ ld: '{"@type":"Organization","name":"x"' })), ...ok }))).toEqual(["schema_missing"]);
    expect(ids(checkFindability({ home: readPage(page({ ld: JSON.stringify({ "@type": ["Organization", "WebSite"], name: "x" }) })), ...ok }))).toEqual([
      "schema_no_local_business",
    ]);
    const noPhone = JSON.stringify({ "@context": "https://schema.org", "@graph": [{ "@type": "WebSite" }, { "@type": "MedicalClinic", address: "1 Main St" }] });
    expect(ids(checkFindability({ home: readPage(page({ ld: noPhone })), ...ok }))).toEqual(["schema_no_nap"]);
    const full = JSON.stringify([{ "@type": "WebPage" }, { "@type": "http://schema.org/Physician", address: { streetAddress: "1 Main" }, contactPoint: { telephone: "+1 555 0100" } }]);
    expect(checkFindability({ home: readPage(page({ ld: full })), ...ok }).status).toBe("pass");
  });

  it("fails a homepage marked noindex, in a meta tag or an X-Robots-Tag header", () => {
    const meta = readPage(page({ head: '<meta name="robots" content="noindex, follow">' }));
    expect(checkFindability({ home: meta, ...ok }).findings[0]).toEqual({ id: "noindex_home", severity: "fail" });
    expect(checkFindability({ home: CLEAN, ...ok, headers: { "x-robots-tag": "noindex" } }).status).toBe("fail");
  });

  it("fails robots.txt that blocks every crawler, and warns when it turns away AI tools", () => {
    expect(ids(checkFindability({ home: CLEAN, ...ok, robots: { status: "found", text: "User-agent: *\nDisallow: /\nSitemap: /s.xml" } }))).toEqual(["robots_blocks_all"]);
    const ai = checkFindability({ home: CLEAN, ...ok, robots: { status: "found", text: "User-agent: PerplexityBot\nDisallow: /\n\nUser-agent: OAI-SearchBot\nDisallow: /\nSitemap: /s.xml" } });
    expect(ai.findings).toEqual([{ id: "robots_blocks_ai", severity: "warn", detail: "OAI-SearchBot and PerplexityBot" }]);
  });

  it("warns when there is no sitemap and robots.txt names none", () => {
    const r = checkFindability({ home: CLEAN, headers: {}, robots: { status: "missing" }, sitemap: "missing" });
    expect(r.findings).toEqual([{ id: "sitemap_missing", severity: "warn" }]);
    expect(checkFindability({ home: CLEAN, headers: {}, robots: { status: "unknown" }, sitemap: "unknown" }).status).toBe("pass");
    expect(checkFindability({ home: CLEAN, headers: {}, robots: { status: "missing" }, sitemap: "found" }).status).toBe("pass");
  });
});

/* ── 5. Security ────────────────────────────────────────────────────────── */

describe("check 5: security basics", () => {
  it("passes HTTPS, an HTTP redirect and all five headers", () => {
    expect(checkSecurity({ https: "ok", http: "to_https", homeProtocol: "https:", headers: GOOD_HEADERS }).status).toBe("pass");
  });

  it("warns when plain HTTP serves the page instead of moving to HTTPS", () => {
    const r = checkSecurity({ https: "ok", http: "serves_page", homeProtocol: "https:", headers: GOOD_HEADERS });
    expect(r.findings).toEqual([{ id: "http_no_redirect", severity: "warn" }]);
  });

  it("fails a homepage that is not on HTTPS, without also raising the redirect finding", () => {
    const r = checkSecurity({ https: "unreachable", http: "serves_page", homeProtocol: "http:", headers: GOOD_HEADERS });
    expect(r.status).toBe("fail");
    expect(ids(r)).toContain("https_missing");
    expect(ids(r)).not.toContain("http_no_redirect");
    expect(checkSecurity({ https: "certificate", http: "serves_page", homeProtocol: "http:", headers: GOOD_HEADERS }).findings[0].detail).toBe("certificate problem");
  });

  it("maps the Security Check's header grade to headers_missing", () => {
    const some = checkSecurity({ https: "ok", http: "to_https", homeProtocol: "https:", headers: { ...GOOD_HEADERS, "referrer-policy": undefined } });
    expect(some.findings).toEqual([{ id: "headers_missing", severity: "warn", detail: "Referrer-Policy" }]);
    const none = checkSecurity({ https: "ok", http: "no_answer", homeProtocol: "https:", headers: {} });
    expect(none.findings).toEqual([
      { id: "headers_missing", severity: "fail", detail: "HSTS, Content-Security-Policy, X-Frame-Options, X-Content-Type-Options, Referrer-Policy" },
    ]);
  });

  it("does not score a secure address that only timed out", () => {
    expect(checkSecurity({ https: "timeout", http: "serves_page", homeProtocol: "http:", headers: {} }).status).toBe("error");
  });
});

/* ── Page discovery ─────────────────────────────────────────────────────── */

describe("page discovery", () => {
  const links = (...pairs: Array<[string, string]>) => pairs.map(([href, words]) => ({ href, words: words.toLowerCase() }));

  it("picks one page per kind, at most three, booking before portal before forms before contact", () => {
    const plan = planPages(
      links(["/contact-us", "Contact"], ["/new-patients", "New patients"], ["/patient-portal", "Patient login"], ["/book-online", "Book now"], ["/book-online", "Book"]),
      "https://smile.com/",
      "smile.com"
    );
    expect(plan.pages).toEqual([
      { kind: "booking", url: "https://smile.com/book-online", path: "/book-online" },
      { kind: "portal", url: "https://smile.com/patient-portal", path: "/patient-portal" },
      { kind: "forms", url: "https://smile.com/new-patients", path: "/new-patients" },
    ]);
  });

  it("treats the www twin as the same site and skips the homepage, anchors, files, mail and admin links", () => {
    const plan = planPages(
      links(
        ["/", "Contact"], ["/#contact", "Contact"], ["mailto:hi@smile.com", "Contact"], ["tel:5550100", "Book by phone"],
        ["/forms/intake.pdf", "Patient forms"], ["/wp-login.php", "Login"], ["https://www.smile.com/contact.html", "Contact"]
      ),
      "https://smile.com/",
      "smile.com"
    );
    expect(plan.pages).toEqual([{ kind: "contact", url: "https://www.smile.com/contact.html", path: "/contact.html" }]);
  });

  it("lists outside booking and portal hosts without fetching them, and ignores other outside links", () => {
    const plan = planPages(
      links(
        ["https://www.zocdoc.com/practice/smile-123", "Reviews"], ["https://facebook.com/smiledental", "Facebook"],
        ["https://calendly.com/smile", "Book now"], ["https://mychart.bighealth.org/", "Portal"], ["http://10.0.0.1/book", "Book"],
        ["https://portal.smile.com/login", "Patient login"]
      ),
      "https://smile.com/",
      "smile.com",
      ["https://app.nexhealth.com/appt/smile", "https://www.youtube.com/embed/x"]
    );
    expect(plan.pages).toEqual([]);
    expect(plan.externalBooking).toEqual(["www.zocdoc.com", "calendly.com", "mychart.bighealth.org", "portal.smile.com", "app.nexhealth.com"]);
  });
});

/* ── Scoring ────────────────────────────────────────────────────────────── */

describe("scoring", () => {
  const check = (id: SiteCheckResult["id"], status: SiteCheckResult["status"], findings: SiteCheckResult["findings"] = []): SiteCheckResult => ({
    id,
    label: id,
    status,
    weight: SITE_CHECK_WEIGHTS[id],
    summary: `${id} summary`,
    details: [],
    findings,
  });

  it("gives full weight for pass, half for warn, none for fail, and leaves out skipped checks", () => {
    const all = (["accessibility", "speed", "privacy", "findability", "security"] as const).map((id) => check(id, "pass"));
    expect(scoreChecks(all)).toBe(100);
    expect(scoreChecks([check("accessibility", "fail"), check("speed", "skipped"), check("privacy", "pass"), check("findability", "warn"), check("security", "pass")])).toBe(
      Math.round(((20 + 10 + 15) / 80) * 100)
    );
    expect([gradeFor(90), gradeFor(89), gradeFor(70), gradeFor(60), gradeFor(59)]).toEqual(["A", "B", "C", "D", "F"]);
  });

  it("puts fails first, then the heavier check, at most five, with library copy", () => {
    const checks = [
      check("accessibility", "warn", [{ id: "a11y_no_h1", severity: "warn" }, { id: "a11y_lang_missing", severity: "warn" }]),
      check("speed", "warn", [{ id: "speed_page_heavy", severity: "warn" }]),
      check("privacy", "fail", [{ id: "trackers_on_booking", severity: "fail", detail: "Meta Pixel on the booking page" }]),
      check("findability", "warn", [{ id: "sitemap_missing", severity: "warn" }]),
      check("security", "fail", [{ id: "https_missing", severity: "fail" }]),
    ];
    const top = topFindings(checks);
    expect(top.map((f) => f.id)).toEqual(["trackers_on_booking", "https_missing", "a11y_no_h1", "a11y_lang_missing", "speed_page_heavy"]);
    expect(top[0]).toMatchObject({ check: "privacy", detail: "Meta Pixel on the booking page" });
    expect(top[0].title.length).toBeGreaterThan(0);
  });

  it("fills strengths to three from passed checks, heaviest first", () => {
    const checks = [check("accessibility", "pass"), check("speed", "pass"), check("privacy", "pass"), check("findability", "pass"), check("security", "warn", [{ id: "headers_missing", severity: "warn" }])];
    expect(strengths(checks, 0).map((x) => x.check)).toEqual(["accessibility", "speed", "privacy"]);
    expect(strengths(checks, 1).map((x) => x.check)).toEqual(["accessibility", "speed"]);
    expect(strengths(checks, 3)).toEqual([]);
  });
});
