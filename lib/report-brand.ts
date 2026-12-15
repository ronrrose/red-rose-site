import { PDFString, rgb, type PDFDocument, type PDFFont, type PDFImage, type PDFPage, type RGB } from "pdf-lib";
import { BOOKING_URL, PHONE_HREF, SITE_URL } from "@/lib/site-config";

/**
 * The Red Rose document brand (red-rose-doc-brand) shared by the emailed
 * report PDFs: the wine header banner on page 1, then at the end Ron's
 * signature card, one line of clickable links and the confidentiality notice.
 * The banner and card images live in brand-images.ts beside each report.
 */

/** Wine #1A0306, the brand's heading colour. */
export const WINE = rgb(26 / 255, 3 / 255, 6 / 255);
/** The thin grey divider both reports draw between sections. */
export const RULE = rgb(0.8, 0.8, 0.82);

/** One piece of a links line; with a url it is drawn as a clickable link. */
export type LinkPart = { text: string; url?: string };

/** The link line under the signature card. Images are not clickable, so this line is. */
export const CONTACT_LINKS: LinkPart[] = [
  { text: "Book a 30-min strategy call", url: BOOKING_URL || "https://ro.am/ronrose/meeting" },
  { text: "941-206-4709", url: PHONE_HREF },
  { text: "rrose@redrosetechnologies.com", url: "mailto:rrose@redrosetechnologies.com" },
  { text: "redrosetechnologies.com", url: `${SITE_URL}/` },
];

/** The document confidentiality notice, worded as the brand kit has it. */
export const CONFIDENTIALITY_NOTICE =
  "Red Rose Technologies Confidentiality Notice: This document is intended solely for the individual or organization it was prepared for. It may contain information that is proprietary, privileged or confidential. If you received it in error, please notify Red Rose Technologies at rrose@redrosetechnologies.com and delete all copies.";

/** Middle dot between links, as in the email signature. Helvetica (WinAnsi) can draw it. */
export const LINK_SEPARATOR = `  ${String.fromCharCode(0xb7)}  `;

/** What the helpers need from a report's drawing state; both report builders already carry these. */
export type BrandCursor = { doc: PDFDocument; page: PDFPage; y: number; font: PDFFont };

type Layout = {
  /** Left edge of the content column. */
  left: number;
  /** Width of the content column. */
  width: number;
  /** Start a new page when fewer than `needed` points are left. */
  ensure: (needed: number) => void;
  /** Space after the block. */
  gap: number;
};

/** A clickable link over an area already drawn. */
export function addLinkAnnotation(ctx: BrandCursor, url: string, x: number, y: number, width: number, height: number) {
  const annot = ctx.doc.context.obj({
    Type: "Annot",
    Subtype: "Link",
    Rect: [x, y, x + width, y + height],
    Border: [0, 0, 0],
    A: { Type: "Action", S: "URI", URI: PDFString.of(url) },
  });
  ctx.page.node.addAnnot(ctx.doc.context.register(annot));
}

/**
 * A brand image at the full column width, moved to a new page first if it does not fit.
 * ruleAbove draws a divider over it when it follows other content on the same page; when the
 * image starts a new page the divider is left out, so no page ends or starts on a lone divider.
 */
export function drawBrandImage(ctx: BrandCursor, img: PDFImage, layout: Layout & { keep?: number; ruleAbove?: boolean }) {
  const height = (layout.width * img.height) / img.width;
  const rule = layout.ruleAbove ? 14 : 0;
  const page = ctx.page;
  layout.ensure(rule + height + (layout.keep ?? 0));
  if (layout.ruleAbove && ctx.page === page) {
    const y = ctx.y - 4;
    ctx.page.drawLine({ start: { x: layout.left, y }, end: { x: layout.left + layout.width, y }, thickness: 0.5, color: RULE });
    ctx.y -= rule;
  }
  ctx.page.drawImage(img, { x: layout.left, y: ctx.y - height, width: layout.width, height });
  ctx.y -= height + layout.gap;
}

/** The links on one line, separated by middle dots, wrapping when a part does not fit; each url is clickable. */
export function drawLinkLine(
  ctx: BrandCursor,
  parts: LinkPart[],
  layout: Layout & { size: number; link: RGB; text: RGB; separator: RGB }
) {
  const { size } = layout;
  const lh = size * 1.5;
  const right = layout.left + layout.width;
  const sepWidth = ctx.font.widthOfTextAtSize(LINK_SEPARATOR, size);
  let x = layout.left;
  layout.ensure(lh);
  parts.forEach((part, i) => {
    const width = ctx.font.widthOfTextAtSize(part.text, size);
    if (i > 0) {
      if (x + sepWidth + width > right) {
        ctx.y -= lh;
        layout.ensure(lh);
        x = layout.left;
      } else {
        ctx.page.drawText(LINK_SEPARATOR, { x, y: ctx.y - size, size, font: ctx.font, color: layout.separator });
        x += sepWidth;
      }
    }
    ctx.page.drawText(part.text, { x, y: ctx.y - size, size, font: ctx.font, color: part.url ? layout.link : layout.text });
    if (part.url) addLinkAnnotation(ctx, part.url, x, ctx.y - size - 2, width, size + 4);
    x += width;
  });
  ctx.y -= lh + layout.gap;
}
