import { test, expect, type Page } from "@playwright/test";

/**
 * No section may run past its own bottom edge. The next section paints over
 * whatever spills out, so readers lose real copy (a testimonial cut off on a
 * phone, a FAQ answer running into the contact form on a laptop). WCAG 1.4.10.
 *
 * The sizes are the ones that broke on Dec 8, 2026: small and large phones,
 * a tablet, and laptop browser windows (a 1366x768 or 1440x900 screen leaves
 * only 650 to 790px for the page once the browser's own bars are drawn).
 */

const PAGES = ["/", "/managed-it", "/credits", "/studio", "/accessibility"];
const SIZES: [number, number][] = [[320, 568], [390, 844], [744, 1133], [1024, 768], [1280, 650], [1366, 657], [1440, 790], [1440, 900]];

async function overflowing(page: Page) {
  // walk the page so scroll-driven reveals and moments reach their final layout, then measure
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  const step = Math.round((page.viewportSize()?.height ?? 800) * 0.6);
  for (let y = 0; y < height; y += step) {
    await page.evaluate((top) => window.scrollTo(0, top), y);
    await page.waitForTimeout(60);
  }
  await page.waitForTimeout(400);
  return page.evaluate(() => {
    const found: string[] = [];
    for (const section of Array.from(document.querySelectorAll("main > section"))) {
      const bottom = section.getBoundingClientRect().bottom;
      for (const el of Array.from(section.querySelectorAll("*"))) {
        const style = getComputedStyle(el);
        if (style.position === "fixed" || style.position === "absolute" || style.display === "none" || style.visibility === "hidden") continue;
        if (el.closest('[aria-hidden="true"]')) continue;
        if (!el.textContent?.trim() && el.tagName !== "IMG") continue;
        const box = el.getBoundingClientRect();
        if (!box.height || !box.width) continue; // collapsed, so nothing to read (the tour's closing button before it opens)
        const over = Math.round(box.bottom - bottom);
        if (over > 1) {
          found.push(`#${section.id || "(no id)"} +${over}px`);
          break;
        }
      }
    }
    return found;
  });
}

for (const path of PAGES) {
  test(`${path}: every section holds its content at phone, tablet and laptop sizes`, async ({ page }, info) => {
    test.skip(info.project.name !== "desktop-1440", "sets its own viewport; once is enough");
    test.setTimeout(120_000);
    const problems: string[] = [];
    for (const [width, height] of SIZES) {
      await page.setViewportSize({ width, height });
      await page.goto(path, { waitUntil: "load" });
      for (const p of await overflowing(page)) problems.push(`${width}x${height} ${p}`);
    }
    expect(problems).toEqual([]);
  });
}
