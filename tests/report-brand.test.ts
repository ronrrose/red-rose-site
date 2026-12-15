import { describe, expect, it } from "vitest";
import { PDFArray, PDFDocument, PDFRawStream, StandardFonts, decodePDFRawStream, type PDFPage } from "pdf-lib";
import { drawBrandImage, type BrandCursor } from "@/lib/report-brand";
import { REPORT_SIGNATURE_PNG } from "@/lib/website-check/brand-images";

/**
 * The shared report brand: the divider over the signature card moves with
 * the card, and is left out when the card starts a new page.
 */

const PAGE = { w: 612, h: 792, margin: 54 };

function dividers(doc: PDFDocument, page: PDFPage): number {
  const contents = page.node.Contents();
  if (!contents) return 0;
  const streams = contents instanceof PDFArray ? contents.asArray().map((r) => doc.context.lookup(r)) : [contents];
  const ops = streams.map((s) => Buffer.from(decodePDFRawStream(s as PDFRawStream).decode()).toString("latin1")).join("\n");
  return ops.match(/[\d.]+ [\d.]+ m\s+[\d.]+ [\d.]+ l/g)?.length ?? 0;
}

async function drawCardAt(y: number) {
  const doc = await PDFDocument.create();
  const ctx: BrandCursor = { doc, page: doc.addPage([PAGE.w, PAGE.h]), y, font: await doc.embedFont(StandardFonts.Helvetica) };
  const ensure = (needed: number) => {
    if (ctx.y - needed < PAGE.margin) {
      ctx.page = doc.addPage([PAGE.w, PAGE.h]);
      ctx.y = PAGE.h - PAGE.margin;
    }
  };
  const img = await doc.embedPng(REPORT_SIGNATURE_PNG);
  drawBrandImage(ctx, img, { left: PAGE.margin, width: PAGE.w - PAGE.margin * 2, ensure, gap: 8, keep: 40, ruleAbove: true });
  const saved = await PDFDocument.load(await doc.save());
  return { doc: saved, pages: saved.getPages() };
}

describe("the signature card's divider", () => {
  it("sits over the card when the card fits on the same page", async () => {
    const { doc, pages } = await drawCardAt(PAGE.h - PAGE.margin);
    expect(pages).toHaveLength(1);
    expect(dividers(doc, pages[0])).toBe(1);
  });

  it("is left out when the card moves to a new page, so no page ends or starts on a lone divider", async () => {
    const { doc, pages } = await drawCardAt(200);
    expect(pages).toHaveLength(2);
    expect(dividers(doc, pages[0])).toBe(0);
    expect(dividers(doc, pages[1])).toBe(0);
  });
});
