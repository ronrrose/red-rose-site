import { test, expect } from "@playwright/test";

/**
 * The iPhone Duo (Ron, Dec 10, 2026): its outer screen is 466 points wide, the inner one 626 to 669
 * wide, and 951 wide turned on its side. Open, it is wider than the 640px phone line, so Rose was
 * drawn full size and her lines popped up over the headings while Ron scrolled. On any screen under
 * 1024px, and on any touch screen, she now stays small in the corner and speaks only when tapped,
 * and no page may scroll sideways.
 */

const SIZES = [
  { name: "closed", width: 466, height: 678, pages: ["/", "/about"] },
  { name: "open", width: 669, height: 951, pages: ["/", "/managed-it", "/studio", "/ai-clinics", "/about"] },
  { name: "open on its side", width: 951, height: 669, pages: ["/", "/managed-it"] },
];

for (const size of SIZES) {
  test.describe(`iPhone Duo ${size.name} (${size.width}x${size.height})`, () => {
    test.use({ viewport: { width: size.width, height: size.height }, hasTouch: true, isMobile: true });
    for (const path of size.pages) {
      test(`${path}: Rose stays small and quiet until tapped, nothing scrolls sideways`, async ({ page }, info) => {
        test.skip(info.project.name !== "mobile-390", "the sizes are set here, so one project runs it");
        await page.addInitScript(() => {
          (window as unknown as { spoke: string[] }).spoke = [];
          new MutationObserver(() => {
            const say = document.querySelector<HTMLElement>("[data-dock-say]");
            if (say && !say.hidden) (window as unknown as { spoke: string[] }).spoke.push(say.innerText.trim());
          }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ["hidden"] });
        });
        await page.goto(path);
        await page.waitForTimeout(1800); // she greeted 1.2s after load
        const height = await page.evaluate(() => document.documentElement.scrollHeight);
        for (let y = 0; y < height; y += Math.round(size.height * 0.7)) {
          await page.evaluate((top) => window.scrollTo(0, top), y);
          await page.waitForTimeout(250);
        }
        const state = await page.evaluate(() => ({
          spoke: (window as unknown as { spoke: string[] }).spoke,
          disc: document.querySelector("[data-dock-me]")?.getBoundingClientRect().width ?? 0,
          sideways: document.documentElement.scrollWidth - window.innerWidth,
        }));
        expect(state.spoke, "Rose spoke without a tap").toEqual([]);
        expect(state.disc, "Rose's corner disc").toBe(56);
        expect(state.sideways, "page scrolls sideways").toBeLessThanOrEqual(0);
      });
    }
  });
}

/**
 * Between 640 and 1023px wide the first section was held to one screen. On a short screen (the open
 * Duo with Safari's bars showing, either Duo screen on its side) its picture ran past that screen and
 * the next section's heading printed on top of it. It now grows to hold its words and picture.
 */
const SHORT = [
  { name: "open with Safari's bars", width: 669, height: 830 },
  { name: "open on its side", width: 951, height: 669 },
  { name: "closed on its side", width: 678, height: 466 },
];

for (const size of SHORT) {
  test.describe(`iPhone Duo ${size.name} (${size.width}x${size.height})`, () => {
    test.use({ viewport: { width: size.width, height: size.height }, hasTouch: true, isMobile: true });
    for (const path of ["/managed-it", "/studio", "/ai-clinics"]) {
      test(`${path}: the first section holds its picture, nothing prints over it`, async ({ page }, info) => {
        test.skip(info.project.name !== "mobile-390", "the sizes are set here, so one project runs it");
        await page.goto(path);
        await page.waitForTimeout(600);
        const spill = await page.evaluate(() => {
          const hero = document.querySelector("main > section");
          if (!hero) return ["no first section"];
          const bottom = hero.getBoundingClientRect().bottom;
          const out: string[] = [];
          for (const el of Array.from(hero.querySelectorAll("*"))) {
            const style = getComputedStyle(el);
            if (style.position === "fixed" || style.display === "none" || style.visibility === "hidden" || el.closest('[aria-hidden="true"]')) continue;
            const box = el.getBoundingClientRect();
            if (box.width && box.height && box.bottom - bottom > 1) out.push(`${el.className || el.tagName} +${Math.round(box.bottom - bottom)}px`);
          }
          return out.slice(0, 3);
        });
        expect(spill, "runs past the first section").toEqual([]);
      });
    }
  });
}
