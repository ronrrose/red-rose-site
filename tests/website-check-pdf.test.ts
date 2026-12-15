import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { PDFArray, PDFDict, PDFDocument, PDFName, PDFString, StandardFonts } from "pdf-lib";
import {
  CONFIDENTIALITY_NOTICE,
  CONTACT_LINKS,
  buildWebsiteReportPdf,
  formatCheckedAt,
  reportBlocks,
  toWinAnsi,
  wrap,
  type ReportInput,
} from "@/lib/website-check/pdf";
import { resultSummary, websiteCheckRecordEmail, websiteLeadAlertEmail, websiteReportEmail } from "@/lib/website-check/emails";
import {
  SITE_AUTHORIZATION_TEXT,
  SITE_AUTHORIZATION_VERSION,
  SITE_CHECK_LABELS,
  SITE_CHECK_ORDER,
  SITE_CHECK_WEIGHTS,
  SITE_RESULT_DISCLAIMER,
  type WebsiteCheckResult,
} from "@/lib/website-check/types";

/**
 * The emailed report: the PDF builds with and without PageSpeed data,
 * survives characters Helvetica cannot draw, and every sentence in the PDF
 * and the emails keeps to the copy rules.
 */

function sampleResult(overrides: Partial<WebsiteCheckResult> = {}): WebsiteCheckResult {
  return {
    version: 1,
    kind: "website",
    host: "smiledental.com",
    domain: "smiledental.com",
    scannedAt: "2026-12-14T20:04:00.000Z",
    score: 72,
    grade: "C",
    checks: SITE_CHECK_ORDER.map((id) => ({
      id,
      label: SITE_CHECK_LABELS[id],
      status: id === "privacy" ? "fail" : id === "speed" ? "warn" : "pass",
      weight: SITE_CHECK_WEIGHTS[id],
      summary: id === "privacy" ? "A tracking tool loads on the booking page." : "Looks good.",
      details: id === "privacy" ? ["Meta Pixel on the booking page", "1 booking page read"] : [],
      findings: [],
    })),
    findings: [
      {
        id: "trackers_on_booking",
        severity: "fail",
        check: "privacy",
        title: "A tracking tool loads on the booking page",
        why: "Booking pages can reveal that a person is a patient.",
        fix: "Remove the tracking tool from booking and portal pages.",
        detail: "Meta Pixel on the booking page",
      },
      {
        id: "speed_lcp_slow",
        severity: "warn",
        check: "speed",
        title: "The main content is slow to appear on phones",
        why: "Patients leave a page that takes more than a few seconds.",
        fix: "Compress the large homepage image and load it first.",
      },
    ],
    strengths: [{ check: "security", title: "HTTPS everywhere", summary: "Every page we read was served securely." }],
    pages: [
      { kind: "home", path: "/", status: 200, bytes: 1_460_000, trackers: [] },
      { kind: "booking", path: "/book-online", status: 200, bytes: 120_000, trackers: ["Meta Pixel", "Google Analytics"] },
      { kind: "contact", path: "/contact", status: null, bytes: null, trackers: [] },
    ],
    externalBooking: ["portal.example-booking.com"],
    speed: {
      source: "pagespeed",
      performance: 48,
      accessibility: 81,
      seo: 90,
      lcpMs: 4200,
      cls: 0.12,
      tbtMs: 610,
      field: { lcpMs: 3100, inpMs: 240, cls: 0.05 },
      failingAudits: [{ id: "image-alt", title: "Image elements do not have [alt] attributes" }],
    },
    requests: [
      { method: "GET", url: "https://smiledental.com/", status: 200 },
      { method: "GET", url: "https://smiledental.com/book-online", status: 200 },
      { method: "HEAD", url: "https://smiledental.com/sitemap.xml", status: null, error: "timeout" },
    ],
    pageUrl: "https://smiledental.com/",
    ...overrides,
  };
}

const input = (r: WebsiteCheckResult = sampleResult(), extra: Partial<ReportInput> = {}): ReportInput => ({
  result: r,
  practice: "Smile Dental",
  preparedFor: "Pat Lee",
  ...extra,
});

const blockText = (i: ReportInput) => reportBlocks(i).map((b) => b.text).join("\n");

async function pdfOk(bytes: Uint8Array) {
  expect(bytes.length).toBeGreaterThan(1500);
  expect(Buffer.from(bytes.subarray(0, 5)).toString()).toBe("%PDF-");
  const doc = await PDFDocument.load(bytes);
  expect(doc.getPageCount()).toBeGreaterThanOrEqual(1);
  expect(doc.getTitle()).toBe("Complimentary Practice Website Check: smiledental.com");
  return doc;
}

describe("the report PDF", () => {
  it("builds from a full result with speed data", async () => {
    await pdfOk(await buildWebsiteReportPdf(input()));
    const text = blockText(input());
    for (const s of [
      "Red Rose Technologies",
      "Website: smiledental.com",
      "Checked: December 14, 2026 at 3:04 PM ET",
      "Grade C, 72 out of 100",
      SITE_RESULT_DISCLAIMER,
      "1. A tracking tool loads on the booking page",
      "Why it matters: Booking pages can reveal that a person is a patient.",
      "Fix: Remove the tracking tool from booking and portal pages.",
      "Working well: HTTPS everywhere.",
      "3. Patient privacy: At risk",
      "- Meta Pixel on the booking page",
      "Performance score: 48 out of 100",
      "Main content shown after: 4.2 s",
      "Response to a tap or click: 240 ms for most real visitors",
      "- Image elements do not have [alt] attributes",
      "Booking page: /book-online (status 200, 120 KB)",
      "Tracking tools found: Meta Pixel, Google Analytics",
      "Homepage: / (status 200, 1.5 MB)",
      "Contact page: /contact (no answer)",
      "portal.example-booking.com",
      "Requests made to smiledental.com: 3",
      "HEAD https://smiledental.com/sitemap.xml: timeout",
      "Google PageSpeed Insights also loaded the homepage",
      "941-206-4709",
      "https://www.redrosetechnologies.com/studio",
      "A member from our team will reach out",
    ]) {
      expect(text).toContain(s);
    }
  });

  it("builds without speed data and says so plainly", async () => {
    const i = input(sampleResult({ speed: null }));
    await pdfOk(await buildWebsiteReportPdf(i));
    const text = blockText(i);
    expect(text).toContain("Google PageSpeed Insights could not measure this site in time, so speed figures are not included.");
    expect(text).not.toContain("Performance score");
    expect(text).not.toContain("also loaded the homepage");
  });

  it("lists only the speed figures that were measured", () => {
    const r = sampleResult();
    const text = blockText(input({ ...r, speed: { ...r.speed!, performance: null, tbtMs: null, field: null, failingAudits: [] } }));
    expect(text).not.toContain("Performance score");
    expect(text).not.toContain("too busy");
    expect(text).not.toContain("real visitors");
    expect(text).toContain("Accessibility score: 81 out of 100");
  });

  it("builds with no findings and no pages", async () => {
    const i = input(sampleResult({ findings: [], strengths: [], pages: [], requests: [], externalBooking: [] }));
    await pdfOk(await buildWebsiteReportPdf(i));
    expect(blockText(i)).toContain("Nothing in the five areas we check needs attention right now.");
  });

  it("survives characters Helvetica cannot draw", async () => {
    const odd = "李 小龙 \u{1F600} Zoë — “quoted” ‘x’ … → tab\there nbsp end";
    const r = sampleResult({
      findings: [{ ...sampleResult().findings[0], detail: odd, why: odd, title: odd }],
      checks: sampleResult().checks.map((c) => ({ ...c, summary: odd, details: [odd] })),
    });
    const i = input(r, { practice: "李 Dental \u{1F9B7}", preparedFor: "李 小龙" });
    await pdfOk(await buildWebsiteReportPdf(i));
    const text = blockText(i);
    // A name with no drawable letters is left out instead of printing blank.
    expect(text).not.toContain("Prepared for:");
    expect(text).toContain("Practice: 李 Dental");
    const cleaned = toWinAnsi(odd);
    expect(cleaned).toBe("   Zoë - \"quoted\" 'x' ...  tab here nbsp end");
    expect(/[^\x20-\x7E¡-ÿ\n]/.test(cleaned)).toBe(false);
  });

  it("wraps a long URL inside the page width and runs onto more pages when needed", async () => {
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica);
    const url = `https://smiledental.com/${"a-very-long-path-segment/".repeat(30)}?q=1`;
    const lines = wrap(`GET ${url}: 200`, font, 8.5, 480);
    expect(lines.length).toBeGreaterThan(3);
    for (const l of lines) expect(font.widthOfTextAtSize(l, 8.5)).toBeLessThanOrEqual(480);
    expect(lines.join(" ").replace(/\s/g, "")).toBe(`GET${url}:200`);

    const many = sampleResult({
      requests: Array.from({ length: 120 }, (_, n) => ({ method: "GET" as const, url: `${url}&n=${n}`, status: 200 })),
    });
    const pdf = await pdfOk(await buildWebsiteReportPdf(input(many)));
    expect(pdf.getPageCount()).toBeGreaterThan(3);
  });

  it("opens with the Red Rose header banner and closes with the signature card, links and confidentiality notice", () => {
    const blocks = reportBlocks(input());
    expect(blocks[0]).toMatchObject({ style: "image", image: "header" });
    expect(blocks[1]).toMatchObject({ style: "title", text: "Complimentary Practice Website Check" });
    const [card, links, notice] = blocks.slice(-3);
    expect(card).toMatchObject({ style: "image", image: "signature" });
    expect(links.style).toBe("links");
    expect(links.links).toEqual(CONTACT_LINKS);
    expect(notice).toMatchObject({ style: "fine", text: CONFIDENTIALITY_NOTICE });
    expect(CONTACT_LINKS.map((l) => l.url)).toEqual([
      "https://ro.am/ronrose/meeting",
      "tel:+19412064709",
      "mailto:rrose@redrosetechnologies.com",
      "https://www.redrosetechnologies.com/",
    ]);
  });

  it("uses the same status words as the results page", () => {
    const r = sampleResult();
    const checks = r.checks.map((c, i) => ({ ...c, status: (["pass", "warn", "fail", "skipped", "error"] as const)[i] }));
    const text = blockText(input({ ...r, checks }));
    expect(text).toContain(": Pass");
    expect(text).toContain(": Needs attention");
    expect(text).toContain(": At risk");
    expect(text).toContain(": Not measured");
    expect(text).not.toMatch(/: (Fail|Not run|Could not check)$/m);
  });

  it("embeds both brand images and makes every contact link clickable", async () => {
    const bytes = await buildWebsiteReportPdf(input());
    // Two PNGs, each stored with its transparency mask as a second image object.
    expect(Buffer.from(bytes).toString("latin1").match(/\/Subtype\s*\/Image/g)?.length).toBe(4);
    const doc = await PDFDocument.load(bytes);
    const uris: string[] = [];
    for (const page of doc.getPages()) {
      const annots = page.node.lookupMaybe(PDFName.of("Annots"), PDFArray);
      for (let i = 0; i < (annots?.size() ?? 0); i++) {
        const action = annots!.lookup(i, PDFDict).lookupMaybe(PDFName.of("A"), PDFDict);
        const uri = action?.lookupMaybe(PDFName.of("URI"), PDFString);
        if (uri) uris.push(uri.decodeText());
      }
    }
    expect(uris).toEqual(CONTACT_LINKS.map((l) => l.url));
  });

  it("formats the check time in Eastern time and falls back on a bad date", () => {
    expect(formatCheckedAt("2026-07-01T16:30:00.000Z")).toBe("July 1, 2026 at 12:30 PM ET");
    expect(formatCheckedAt("not a date")).toBe("not a date");
  });
});

describe("the emails", () => {
  const pdf = new Uint8Array([37, 80, 68, 70]);

  it("the report email carries the grade, the checks, the findings, the disclaimer and how to reach us", () => {
    const { subject, html, text } = websiteReportEmail({ to: "pat@smiledental.com", name: "Pat Lee", practice: "Smile Dental", result: sampleResult(), pdf });
    expect(subject).toBe("Your website check for smiledental.com: grade C");
    for (const s of ["Hi Pat,", "Grade C, 72 out of 100", SITE_RESULT_DISCLAIMER, "Patient privacy", "Fix: Remove the tracking tool", "(941) 206-4709", "www.redrosetechnologies.com/studio", "A member from our team will reach out", "Performance score: 48 out of 100"]) {
      expect(text).toContain(s);
    }
    expect(html).toContain("Grade C, 72 out of 100");
    expect(html).toContain('href="https://www.redrosetechnologies.com/studio"');
  });

  it("escapes what the visitor typed", () => {
    const { html } = websiteReportEmail({ to: "a@b.com", name: "<script>", practice: "A & B <b>", result: sampleResult(), pdf });
    expect(html).not.toContain("<script>");
    expect(html).toContain("A &amp; B &lt;b&gt;");
  });

  it("the lead alert has the contact, the summary and the authorization wording", () => {
    const { subject, html } = websiteLeadAlertEmail({
      lead: { name: "Pat Lee", practice: "Smile Dental", email: "pat@smiledental.com", phone: null, role: "Front desk" },
      result: sampleResult(),
      requestIp: "198.51.100.1",
      storeKind: "memory",
      reportStatus: "sent (re_1)",
      authorizationText: SITE_AUTHORIZATION_TEXT,
      authorizationVersion: SITE_AUTHORIZATION_VERSION,
      pdf,
    });
    expect(subject).toBe("Website check lead: Smile Dental (smiledental.com, grade C, 72/100)");
    for (const s of ["pat@smiledental.com", "Front desk", "sent (re_1)", "198.51.100.1", SITE_AUTHORIZATION_TEXT, SITE_AUTHORIZATION_VERSION, "portal.example-booking.com"]) {
      expect(html).toContain(s);
    }
  });

  it("the one-line summary for the CRM", () => {
    expect(resultSummary(sampleResult())).toBe(
      "Website check: grade C (72) for smiledental.com. Top findings: A tracking tool loads on the booking page; The main content is slow to appear on phones. Phone speed score 48."
    );
    expect(resultSummary(sampleResult({ findings: [], speed: null }))).toBe(
      "Website check: grade C (72) for smiledental.com. No findings needing attention."
    );
  });
});

describe("copy rules", () => {
  const BAD = /!|–|—|\bfree\b|certified|guarantee/i;

  it("no exclamation marks, dashes or banned words in any PDF block or email", () => {
    const sentences = [
      ...reportBlocks(input()).map((b) => b.text),
      ...reportBlocks(input(sampleResult({ speed: null, findings: [] }))).map((b) => b.text),
    ];
    const pdf = new Uint8Array([1]);
    const report = websiteReportEmail({ to: "a@b.com", name: "Pat", practice: "Smile", result: sampleResult(), pdf });
    const alert = websiteLeadAlertEmail({
      lead: { name: "Pat", practice: "Smile", email: "a@b.com", phone: null, role: "Other" },
      result: sampleResult(),
      requestIp: null,
      storeKind: "postgres",
      reportStatus: "sent",
      authorizationText: SITE_AUTHORIZATION_TEXT,
      authorizationVersion: SITE_AUTHORIZATION_VERSION,
      pdf,
    });
    const record = websiteCheckRecordEmail(
      { host: "a.com", domain: "a.com", ip: null, userAgent: null, authorizedAt: "x", authorizationText: SITE_AUTHORIZATION_TEXT, authorizationVersion: "v" },
      sampleResult()
    );
    for (const s of [...sentences, report.subject, report.text, report.html, alert.subject, alert.html, record.subject, record.html]) {
      expect({ s: s.slice(0, 80), bad: s.match(BAD)?.[0] ?? null }).toEqual({ s: s.slice(0, 80), bad: null });
    }
  });

  it("no literal em or en dash, and no banned words, in the files this feature adds", () => {
    for (const f of [
      "lib/website-check/pdf.ts",
      "lib/website-check/emails.ts",
      "lib/website-check/limits.ts",
      "app/api/website-check/scan/route.ts",
      "app/api/website-check/report/route.ts",
    ]) {
      const src = readFileSync(f, "utf8");
      expect({ f, dash: /[–—]|&mdash;|&ndash;|\\u2014|\\u2013/.test(src) }).toEqual({ f, dash: false });
      expect({ f, words: src.match(/certified|guarantee/i)?.[0] ?? null }).toEqual({ f, words: null });
    }
  });
});
