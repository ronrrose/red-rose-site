import { test, expect, type Page } from "@playwright/test";

/**
 * No section may run past its own bottom edge. The next section paints over
 * whatever spills out, so readers lose real copy (a testimonial cut off on a
 * phone, a FAQ answer running into the contact form on a laptop). WCAG 1.4.10.
 *
 * The sizes are the ones that broke on Dec 8, 2026: small and large phones,
 * a tablet, and laptop browser windows (a 1366x768 or 1440x900 screen leaves
 * only 650 to 790px for the page once the browser's own bars are drawn).
 *
 * Nor may a section end in a big empty gap. Sections used to keep at least a
 * screen of height, so a short one (the FAQ, the form, the plans) left most of
 * a screen blank under its last row (Ron's walkthrough, Dec 8, 2026). Every
 * section but the hero now takes its content's height plus the kit's bottom
 * padding (72px on a laptop, 48px on a phone), so 160px is a generous limit.
 */

const PAGES = ["/", "/managed-it", "/studio", "/ai-clinics", "/credits", "/accessibility"];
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

// the two laptop windows from the brief, plus a taller laptop and a desktop monitor: the taller the
// screen, the bigger the gap a screen-tall section leaves under short content
const GAP_SIZES: [number, number][] = [[1440, 790], [1366, 657], [1440, 900], [1920, 1080], [390, 844]];
const MAX_GAP = 160;

/** The empty space under each section's last visible piece of content (the hero may stay one screen). */
async function gaps(page: Page) {
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  const step = Math.round((page.viewportSize()?.height ?? 800) * 0.6);
  for (let y = 0; y < height; y += step) {
    await page.evaluate((top) => window.scrollTo(0, top), y);
    await page.waitForTimeout(60);
  }
  await page.waitForTimeout(400);
  return page.evaluate(() => {
    // content is what a reader sees: runs of text, images and media, form controls, photo frames and the
    // closing photo band. Containers do not count: a stretched .wrap holds text, yet its empty foot is the gap.
    const seen = (el: Element) => el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !el.closest('[aria-hidden="true"], .layer');
    const out: { id: string; gap: number }[] = [];
    for (const section of Array.from(document.querySelectorAll("main > section:not(.hero), footer.closing"))) {
      const box = section.getBoundingClientRect();
      if (!box.height) continue;
      let last = box.top;
      const take = (r: DOMRect) => { if (r.width && r.height) last = Math.max(last, Math.min(r.bottom, box.bottom)); };
      const walker = document.createTreeWalker(section, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        if (!n.textContent?.trim() || !n.parentElement || !seen(n.parentElement) || getComputedStyle(n.parentElement).position === "fixed") continue;
        const range = document.createRange(); range.selectNodeContents(n);
        for (const r of Array.from(range.getClientRects())) take(r);
      }
      for (const el of Array.from(section.querySelectorAll("img, video, canvas, svg, input:not([type=hidden]), button, select, textarea, .frame, .close__media"))) {
        if (seen(el) && getComputedStyle(el).position !== "fixed") take(el.getBoundingClientRect());
      }
      out.push({ id: section.id || section.className.split(" ")[0], gap: Math.round(box.bottom - last) });
    }
    return out;
  });
}

for (const path of PAGES) {
  test(`${path}: no section ends in a big empty gap`, async ({ page }, info) => {
    test.skip(info.project.name !== "desktop-1440", "sets its own viewport; once is enough");
    test.setTimeout(90_000);
    const problems: string[] = [];
    for (const [width, height] of GAP_SIZES) {
      await page.setViewportSize({ width, height });
      await page.goto(path, { waitUntil: "load" });
      for (const { id, gap } of await gaps(page)) if (gap > MAX_GAP) problems.push(`${width}x${height} #${id} ${gap}px empty under its content`);
    }
    expect(problems).toEqual([]);
  });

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
