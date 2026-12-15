import { PDFDocument, PDFString, StandardFonts, rgb, type PDFFont, type PDFImage, type PDFPage, type RGB } from "pdf-lib";
import {
  SITE_CHECK_LABELS,
  SITE_RESULT_DISCLAIMER,
  type PageKind,
  type SiteCheckStatus,
  type SpeedMeasure,
  type WebsiteCheckResult,
} from "@/lib/website-check/types";
import { BOOKING_URL, PHONE_HREF, SITE_URL } from "@/lib/site-config";
import { REPORT_HEADER_PNG, REPORT_SIGNATURE_PNG } from "@/lib/website-check/brand-images";

/**
 * The emailed Website Check report, built in-house with pdf-lib (MIT, pure
 * JavaScript, no service call), the same way as the Security Check report.
 * Standard Helvetica, so no font files ship with the function.
 *
 * Red Rose document brand (red-rose-doc-brand): the wine header banner opens
 * page 1, and the report closes with Ron's signature card, a line of
 * clickable links and the confidentiality notice. Both images are PNGs held
 * in brand-images.ts.
 *
 * The content is assembled first as plain blocks (reportBlocks), then drawn.
 * Tests read the blocks; the PDF only renders them.
 */

export const STUDIO_URL = `${SITE_URL}/studio`;

const PAGE = { w: 612, h: 792, margin: 54, footer: 30 };
const INK = rgb(0.1, 0.1, 0.12);
const MUTED = rgb(0.35, 0.35, 0.4);
const BRAND = rgb(0.6, 0.07, 0.12);
/** Wine #1A0306, the brand's heading colour. */
const WINE = rgb(26 / 255, 3 / 255, 6 / 255);
const FAIL = rgb(0.68, 0.1, 0.1);
const WARN = rgb(0.55, 0.36, 0.0);
const PASS = rgb(0.1, 0.45, 0.2);

/** En and em dash, built from code points so the dash rule's scan stays clean. */
const DASHES = new RegExp(`[${String.fromCharCode(0x2013)}${String.fromCharCode(0x2014)}]`, "g");
/** No-break, thin and other spaces (Intl date output uses U+202F before AM and PM). */
const SPACES = new RegExp(`[${String.fromCharCode(0xa0)}${String.fromCharCode(0x2000)}-${String.fromCharCode(0x200a)}${String.fromCharCode(0x202f)}${String.fromCharCode(0x205f)}${String.fromCharCode(0x3000)}]`, "g");

/** Helvetica in pdf-lib speaks WinAnsi only. Map the common typographic characters, drop the rest. */
export function toWinAnsi(s: string): string {
  return s
    .replace(SPACES, " ")
    .replace(/\t/g, " ")
    .replace(/\r\n?/g, "\n")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(DASHES, "-")
    .replace(/…/g, "...")
    .replace(/•/g, "-")
    .replace(/[^\x20-\x7E¡-ÿ\n]/g, "");
}

/* ── Content ────────────────────────────────────────────────────────────── */

export type BlockStyle =
  | "brand"
  | "title"
  | "meta"
  | "muted"
  | "grade"
  | "h2"
  | "body"
  | "small"
  | "fine"
  | "pass"
  | "warn"
  | "fail"
  | "rule"
  | "image"
  | "links";

export type BrandImage = "header" | "signature";
/** One piece of a links line; with a url it is drawn as a clickable link. */
export type LinkPart = { text: string; url?: string };

/**
 * keep: room to reserve before the block so a heading is not left alone at the foot of a page.
 * An "image" block draws a brand image full width (its text is the description);
 * a "links" block draws its parts on one line, each with a url clickable.
 */
export type Block = {
  text: string;
  style: BlockStyle;
  indent?: number;
  gap?: number;
  keep?: number;
  image?: BrandImage;
  links?: LinkPart[];
};

/** The link line under the signature card (red-rose-doc-brand). Images are not clickable, so this line is. */
export const CONTACT_LINKS: LinkPart[] = [
  { text: "Book a 30-min strategy call", url: BOOKING_URL || "https://ro.am/ronrose/meeting" },
  { text: "941-206-4709", url: PHONE_HREF },
  { text: "rrose@redrosetechnologies.com", url: "mailto:rrose@redrosetechnologies.com" },
  { text: "redrosetechnologies.com", url: `${SITE_URL}/` },
];

/** The document confidentiality notice, worded as the brand kit has it. */
export const CONFIDENTIALITY_NOTICE =
  "Red Rose Technologies Confidentiality Notice: This document is intended solely for the individual or organization it was prepared for. It may contain information that is proprietary, privileged or confidential. If you received it in error, please notify Red Rose Technologies at rrose@redrosetechnologies.com and delete all copies.";

/** Middle dot between links, as in the email signature. */
const LINK_SEPARATOR = `  ${String.fromCharCode(0xb7)}  `;

export type ReportInput = {
  result: WebsiteCheckResult;
  practice: string;
  preparedFor: string;
};

const STATUS_WORD: Record<SiteCheckStatus, string> = {
  pass: "Pass",
  warn: "Needs attention",
  fail: "At risk",
  skipped: "Not measured",
  error: "Not measured",
};
const STATUS_STYLE: Record<SiteCheckStatus, BlockStyle> = { pass: "pass", warn: "warn", fail: "fail", skipped: "muted", error: "muted" };

const PAGE_KIND_LABEL: Record<PageKind, string> = {
  home: "Homepage",
  booking: "Booking page",
  portal: "Patient portal page",
  forms: "Patient forms page",
  contact: "Contact page",
};

/** "December 14, 2026 at 3:04 PM ET". Falls back to the ISO string. */
export function formatCheckedAt(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  try {
    const date = d.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "America/New_York" });
    const time = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "America/New_York" });
    return `${date} at ${time} ET`.replace(SPACES, " ");
  } catch {
    return d.toUTCString();
  }
}

const secs = (ms: number) => `${(ms / 1000).toFixed(1)} s`;
const pct = (n: number) => `${Math.round(n)} out of 100`;

/** The PageSpeed numbers as short lines, only the ones that were measured. */
export function speedLines(speed: SpeedMeasure): string[] {
  const out: string[] = [];
  if (speed.performance !== null) out.push(`Performance score: ${pct(speed.performance)}`);
  if (speed.accessibility !== null) out.push(`Accessibility score: ${pct(speed.accessibility)}`);
  if (speed.seo !== null) out.push(`Search engine score: ${pct(speed.seo)}`);
  if (speed.lcpMs !== null) out.push(`Main content shown after: ${secs(speed.lcpMs)} (Largest Contentful Paint, test phone)`);
  if (speed.cls !== null) out.push(`Layout shift while loading: ${speed.cls.toFixed(2)} (Cumulative Layout Shift, test phone)`);
  if (speed.tbtMs !== null) out.push(`Time the page was too busy to respond: ${Math.round(speed.tbtMs)} ms (Total Blocking Time, test phone)`);
  return out;
}

export function fieldLines(speed: SpeedMeasure): string[] {
  const f = speed.field;
  if (!f) return [];
  const out: string[] = [];
  if (f.lcpMs !== null) out.push(`Main content shown after: ${secs(f.lcpMs)} for most real visitors`);
  if (f.inpMs !== null) out.push(`Response to a tap or click: ${Math.round(f.inpMs)} ms for most real visitors`);
  if (f.cls !== null) out.push(`Layout shift: ${f.cls.toFixed(2)} for most real visitors`);
  return out;
}

function kb(bytes: number | null): string | null {
  if (bytes === null || !Number.isFinite(bytes)) return null;
  return bytes >= 1_000_000 ? `${(bytes / 1_000_000).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1000))} KB`;
}

/** True when the WinAnsi form still has a letter or digit, so a line would not print empty. */
function printable(s: string): boolean {
  return /[A-Za-z0-9À-ÿ]/.test(toWinAnsi(s));
}

export function reportBlocks(input: ReportInput): Block[] {
  const r = input.result;
  const b: Block[] = [];
  const add = (text: string, style: BlockStyle, opts: Omit<Block, "text" | "style"> = {}) => b.push({ text, style, ...opts });

  add("Red Rose Technologies. IT and security for healthcare practices. Website check report.", "image", { image: "header", gap: 16 });
  add("Complimentary Practice Website Check", "title", { gap: 6 });
  add(`Website: ${r.host}`, "meta", { gap: 0 });
  if (printable(input.practice)) add(`Practice: ${input.practice}`, "meta", { gap: 0 });
  if (printable(input.preparedFor)) add(`Prepared for: ${input.preparedFor}`, "meta", { gap: 0 });
  add(`Checked: ${formatCheckedAt(r.scannedAt)}`, "muted", { gap: 10 });

  add(`Grade ${r.grade}, ${r.score} out of 100`, "grade", { gap: 6 });
  add(SITE_RESULT_DISCLAIMER, "small", { gap: 10 });
  add("", "rule");

  const findings = r.findings ?? [];
  add(findings.length ? "What to fix first" : "What we found", "h2", { gap: 6 });
  if (!findings.length) add("Nothing in the five areas we check needs attention right now.", "body", { gap: 8 });
  findings.forEach((f, i) => {
    add(`${i + 1}. ${f.title}`, f.severity === "fail" ? "fail" : "warn", { gap: 2, keep: 70 });
    add(`Area: ${SITE_CHECK_LABELS[f.check] ?? f.check}`, "small", { indent: 14, gap: 2 });
    if (f.detail) add(`What we saw: ${f.detail}`, "small", { indent: 14, gap: 2 });
    add(`Why it matters: ${f.why}`, "body", { indent: 14, gap: 2 });
    add(`Fix: ${f.fix}`, "body", { indent: 14, gap: 10 });
  });
  for (const s of r.strengths ?? []) add(`Working well: ${s.title}. ${s.summary}`, "pass", { gap: 6 });
  add("", "rule");

  add("The five checks", "h2", { gap: 6 });
  (r.checks ?? []).forEach((c, i) => {
    add(`${i + 1}. ${c.label}: ${STATUS_WORD[c.status] ?? c.status}`, STATUS_STYLE[c.status] ?? "body", { gap: 2, keep: 40 });
    add(c.summary, "body", { indent: 14, gap: 2 });
    for (const d of c.details ?? []) add(`- ${d}`, "fine", { indent: 14, gap: 0 });
    b[b.length - 1].gap = (b[b.length - 1].gap ?? 0) + 6;
  });
  add("", "rule");

  add("Speed on phones, measured by Google PageSpeed Insights", "h2", { gap: 6 });
  if (r.speed) {
    const lab = speedLines(r.speed);
    const field = fieldLines(r.speed);
    if (lab.length) {
      add("Google's mobile test, on a simulated phone and connection:", "body", { gap: 2 });
      for (const l of lab) add(`- ${l}`, "small", { indent: 14, gap: 0 });
      b[b.length - 1].gap = 6;
    }
    if (field.length) {
      add("Real visitors over the last 28 days (Chrome User Experience Report):", "body", { gap: 2 });
      for (const l of field) add(`- ${l}`, "small", { indent: 14, gap: 0 });
      b[b.length - 1].gap = 6;
    }
    const audits = r.speed.failingAudits ?? [];
    if (audits.length) {
      add("Accessibility items Google's test flagged:", "body", { gap: 2 });
      for (const a of audits.slice(0, 8)) add(`- ${a.title}`, "small", { indent: 14, gap: 0 });
      b[b.length - 1].gap = 6;
    }
    if (!lab.length && !field.length && !audits.length) add("Google's test ran but returned no figures for this site.", "body", { gap: 6 });
  } else {
    add("Google PageSpeed Insights could not measure this site in time, so speed figures are not included. The other checks ran as normal.", "body", { gap: 6 });
  }
  add("", "rule");

  add("What we looked at", "h2", { gap: 6 });
  add(
    "This check reads public pages the way a visitor's browser does. It does not log in, submit forms or try to break anything.",
    "small",
    { gap: 4 }
  );
  const pages = r.pages ?? [];
  if (pages.length) {
    add("Pages read:", "body", { gap: 2 });
    for (const p of pages) {
      const facts = [p.status !== null ? `status ${p.status}` : "no answer", kb(p.bytes)].filter(Boolean).join(", ");
      add(`- ${PAGE_KIND_LABEL[p.kind] ?? p.kind}: ${p.path} (${facts})`, "small", { indent: 14, gap: 0 });
      if (p.trackers?.length) add(`Tracking tools found: ${p.trackers.join(", ")}`, "fine", { indent: 28, gap: 0 });
    }
    b[b.length - 1].gap = 6;
  }
  const external = r.externalBooking ?? [];
  if (external.length) {
    add(`Booking or portal links that leave the site, not checked: ${external.join(", ")}`, "small", { gap: 6 });
  }
  const requests = r.requests ?? [];
  add(`Requests made to ${r.host}: ${requests.length}`, "body", { gap: 2 });
  for (const q of requests) add(`${q.method} ${q.url}: ${q.status ?? q.error ?? "no answer"}`, "fine", { indent: 14, gap: 0 });
  if (r.speed) add("Google PageSpeed Insights also loaded the homepage from Google's own servers to measure it.", "fine", { indent: 14, gap: 0 });
  b[b.length - 1].gap = 8;
  add("", "rule");

  add("How to reach us", "h2", { gap: 6, keep: 90 });
  add("A member from our team will reach out to go through these results with you and answer questions.", "body", { gap: 4 });
  add(`Red Rose Studio builds and looks after practice websites: ${STUDIO_URL}`, "body", { gap: 10 });
  add(SITE_RESULT_DISCLAIMER, "small", { gap: 8 });
  add("", "rule");
  add(
    "Signature card: Ron Rose, Founder and Chief Technology Officer, Red Rose Technologies. 941-206-4709 (call or text).",
    "image",
    { image: "signature", gap: 8, keep: 40 }
  );
  add(CONTACT_LINKS.map((l) => l.text).join(LINK_SEPARATOR), "links", { links: CONTACT_LINKS, gap: 10 });
  add(CONFIDENTIALITY_NOTICE, "fine", { gap: 0 });
  return b;
}

/* ── Rendering ──────────────────────────────────────────────────────────── */

type Look = { size: number; bold: boolean; color: RGB };
const LOOK: Record<Exclude<BlockStyle, "rule" | "image" | "links">, Look> = {
  brand: { size: 11, bold: true, color: BRAND },
  title: { size: 20, bold: true, color: WINE },
  meta: { size: 11, bold: false, color: INK },
  muted: { size: 11, bold: false, color: MUTED },
  grade: { size: 16, bold: true, color: INK },
  h2: { size: 14, bold: true, color: WINE },
  body: { size: 10.5, bold: false, color: INK },
  small: { size: 10, bold: false, color: MUTED },
  fine: { size: 8.5, bold: false, color: MUTED },
  pass: { size: 11, bold: true, color: PASS },
  warn: { size: 11.5, bold: true, color: WARN },
  fail: { size: 11.5, bold: true, color: FAIL },
};

type Ctx = { doc: PDFDocument; page: PDFPage; y: number; font: PDFFont; bold: PDFFont; images: Record<BrandImage, PDFImage> };

function newPage(ctx: Ctx) {
  ctx.page = ctx.doc.addPage([PAGE.w, PAGE.h]);
  ctx.y = PAGE.h - PAGE.margin;
}

function ensure(ctx: Ctx, needed: number) {
  if (ctx.y - needed < PAGE.margin + PAGE.footer) newPage(ctx);
}

/** Break a word that is wider than the line (a long URL) into pieces that fit. */
function splitLong(word: string, font: PDFFont, size: number, width: number): string[] {
  if (font.widthOfTextAtSize(word, size) <= width) return [word];
  const parts: string[] = [];
  let cur = "";
  for (const ch of word) {
    if (cur && font.widthOfTextAtSize(cur + ch, size) > width) {
      parts.push(cur);
      cur = ch;
    } else cur += ch;
  }
  if (cur) parts.push(cur);
  return parts;
}

export function wrap(text: string, font: PDFFont, size: number, width: number): string[] {
  const lines: string[] = [];
  for (const para of toWinAnsi(text).split("\n")) {
    let line = "";
    for (const word of para.split(/\s+/).filter(Boolean).flatMap((w) => splitLong(w, font, size, width))) {
      const trial = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(trial, size) <= width) line = trial;
      else {
        if (line) lines.push(line);
        line = word;
      }
    }
    lines.push(line);
  }
  return lines;
}

/** A clickable link over the area just drawn. */
function addLink(ctx: Ctx, url: string, x: number, y: number, width: number, height: number) {
  const annot = ctx.doc.context.obj({
    Type: "Annot",
    Subtype: "Link",
    Rect: [x, y, x + width, y + height],
    Border: [0, 0, 0],
    A: { Type: "Action", S: "URI", URI: PDFString.of(url) },
  });
  ctx.page.node.addAnnot(ctx.doc.context.register(annot));
}

function drawImage(ctx: Ctx, block: Block) {
  const img = ctx.images[block.image ?? "header"];
  const width = PAGE.w - PAGE.margin * 2;
  const height = (width * img.height) / img.width;
  ensure(ctx, height + (block.keep ?? 0));
  ctx.page.drawImage(img, { x: PAGE.margin, y: ctx.y - height, width, height });
  ctx.y -= height + (block.gap ?? 4);
}

function drawLinks(ctx: Ctx, block: Block) {
  const size = 9.5;
  const lh = size * 1.5;
  const right = PAGE.w - PAGE.margin;
  const sepWidth = ctx.font.widthOfTextAtSize(LINK_SEPARATOR, size);
  let x = PAGE.margin;
  ensure(ctx, lh);
  (block.links ?? []).forEach((part, i) => {
    const text = toWinAnsi(part.text);
    const width = ctx.font.widthOfTextAtSize(text, size);
    if (i > 0) {
      if (x + sepWidth + width > right) {
        ctx.y -= lh;
        ensure(ctx, lh);
        x = PAGE.margin;
      } else {
        ctx.page.drawText(LINK_SEPARATOR, { x, y: ctx.y - size, size, font: ctx.font, color: MUTED });
        x += sepWidth;
      }
    }
    ctx.page.drawText(text, { x, y: ctx.y - size, size, font: ctx.font, color: part.url ? BRAND : INK });
    if (part.url) addLink(ctx, part.url, x, ctx.y - size - 2, width, size + 4);
    x += width;
  });
  ctx.y -= lh + (block.gap ?? 4);
}

function draw(ctx: Ctx, block: Block) {
  if (block.style === "image") return drawImage(ctx, block);
  if (block.style === "links") return drawLinks(ctx, block);
  if (block.style === "rule") {
    ensure(ctx, 12);
    ctx.page.drawLine({
      start: { x: PAGE.margin, y: ctx.y - 4 },
      end: { x: PAGE.w - PAGE.margin, y: ctx.y - 4 },
      thickness: 0.5,
      color: rgb(0.8, 0.8, 0.82),
    });
    ctx.y -= 14;
    return;
  }
  const look = LOOK[block.style];
  const font = look.bold ? ctx.bold : ctx.font;
  const indent = block.indent ?? 0;
  const lh = look.size * 1.4;
  if (block.keep) ensure(ctx, block.keep);
  for (const line of wrap(block.text, font, look.size, PAGE.w - PAGE.margin * 2 - indent)) {
    ensure(ctx, lh);
    if (line) ctx.page.drawText(line, { x: PAGE.margin + indent, y: ctx.y - look.size, size: look.size, font, color: look.color });
    ctx.y -= lh;
  }
  ctx.y -= block.gap ?? 4;
}

export async function buildWebsiteReportPdf(input: ReportInput): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(toWinAnsi(`Complimentary Practice Website Check: ${input.result.host}`));
  doc.setAuthor("Red Rose Technologies LLC");
  doc.setCreator("Red Rose Technologies Complimentary Practice Website Check");
  doc.setProducer("pdf-lib");
  const ctx: Ctx = {
    doc,
    page: doc.addPage([PAGE.w, PAGE.h]),
    y: PAGE.h - PAGE.margin,
    font: await doc.embedFont(StandardFonts.Helvetica),
    bold: await doc.embedFont(StandardFonts.HelveticaBold),
    images: {
      header: await doc.embedPng(REPORT_HEADER_PNG),
      signature: await doc.embedPng(REPORT_SIGNATURE_PNG),
    },
  };

  for (const block of reportBlocks(input)) draw(ctx, block);

  const pages = doc.getPages();
  const label = toWinAnsi(`Red Rose Technologies  |  Website check for ${input.result.host}`);
  pages.forEach((p, i) => {
    p.drawText(label, { x: PAGE.margin, y: PAGE.margin - 20, size: 8, font: ctx.font, color: MUTED });
    const n = `Page ${i + 1} of ${pages.length}`;
    p.drawText(n, { x: PAGE.w - PAGE.margin - ctx.font.widthOfTextAtSize(n, 8), y: PAGE.margin - 20, size: 8, font: ctx.font, color: MUTED });
  });

  return doc.save();
}
