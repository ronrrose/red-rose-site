import { test, expect } from "@playwright/test";

/**
 * Every image on the swept pages has to decode, not just download. On Dec 8,
 * 2026 four AVIFs (tiled "grid" files) arrived with a 200 and a right-looking
 * size, yet Chrome could not decode them, so readers saw grey boxes where the
 * photographs belong. A 200 proves nothing; img.decode() and createImageBitmap
 * on the bytes the browser chose (currentSrc, so the AVIF in a <picture>) do.
 * It runs in both projects: the phone picks the smaller srcset files.
 */

const PAGES = [
  "/",
  "/managed-it",
  "/studio",
  "/credits",
  "/ai-clinics",
  "/security-reviews",
  "/dental",
  "/complimentary-security-check",
  "/contact",
  "/about",
  "/dental-it/lakewood-ranch",
];

for (const path of PAGES) {
  test(`${path}: every image decodes`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.goto(path, { waitUntil: "load" });
    // walk the page so lazy images start, then make the rest eager so none is left unloaded
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    const step = Math.round((page.viewportSize()?.height ?? 800) * 0.7);
    for (let y = 0; y < height; y += step) {
      await page.evaluate((top) => window.scrollTo(0, top), y);
      await page.waitForTimeout(50);
    }
    const results = await page.evaluate(async () => {
      const out: { src: string; ok: boolean; why: string }[] = [];
      for (const img of Array.from(document.images)) {
        img.loading = "eager";
        let why = "";
        try {
          await img.decode();
        } catch (e) {
          why = `decode: ${(e as Error).message}`;
        }
        const src = img.currentSrc || img.src;
        if (!src || src.startsWith("data:")) continue;
        if (!why && img.naturalWidth === 0) why = "naturalWidth is 0";
        if (!why && new URL(src).origin === location.origin) {
          try {
            const blob = await (await fetch(src)).blob();
            // createImageBitmap takes raster images only; an SVG's img.decode() above is its check
            if (!blob.type.includes("svg")) (await createImageBitmap(blob)).close();
          } catch (e) {
            why = `createImageBitmap: ${(e as Error).message}`;
          }
        }
        out.push({ src: src.replace(location.origin, ""), ok: !why, why });
      }
      return out;
    });
    expect(results.length, "the page shows at least one image").toBeGreaterThan(0);
    expect(results.filter((r) => !r.ok)).toEqual([]);
  });
}
