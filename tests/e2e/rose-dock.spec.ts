import { test, expect, type Page } from "@playwright/test";

/**
 * Site audit of 2026-12-14, fixes approved by Ron the same day.
 *
 * At 390x844 Rose's corner widget sat at page y 750-830 and covered the end of the hero paragraph on about 30
 * pages, and the consent checkbox and Run button on /complimentary-security-check. On a phone she now appears
 * only once the first screen has scrolled away (or at the end of a page too short to scroll that far), and she
 * steps aside while her corner is over a form. On a laptop her greeting opened over the text of the long reading
 * pages; there it now stays closed until she is tapped. Headings no longer hyphenate, and the client quote on
 * /managed-it ends clearly before the list under it on a phone.
 */

const PHONE = "mobile-390";
const LAPTOP = "desktop-1440";

type Dock = { on: boolean; visible: boolean; say: boolean; disc: number; y: number };
async function dock(page: Page): Promise<Dock> {
  return page.evaluate(() => {
    const d = document.querySelector<HTMLElement>("[data-rose-dock]");
    if (!d) throw new Error("no Rose dock on the page");
    return {
      on: d.classList.contains("is-on"),
      visible: getComputedStyle(d).visibility === "visible",
      say: !d.querySelector<HTMLElement>("[data-dock-say]")!.hidden,
      disc: Math.round(d.querySelector("[data-dock-me]")!.getBoundingClientRect().width),
      y: Math.round(window.scrollY),
    };
  });
}

async function scrollToY(page: Page, y: number) {
  await page.evaluate((top) => window.scrollTo(0, top), y);
  await page.waitForTimeout(400); // she follows the scroll on the next frame, then fades in
}

/** Her corner where she rests (her disc and head, without the entrance offset), against a form's box, in page y. */
async function cornerOverForm(page: Page, formIndex: number) {
  return page.evaluate((i) => {
    const d = document.querySelector<HTMLElement>("[data-rose-dock]")!;
    const r = d.querySelector("[data-dock-me]")!.getBoundingClientRect();
    const t = getComputedStyle(d).transform;
    const dy = t === "none" ? 0 : new DOMMatrix(t).m42;
    const f = document.forms[i].getBoundingClientRect();
    return r.left < f.right && r.right > f.left && r.top - dy < f.bottom && r.bottom - dy > f.top;
  }, formIndex);
}

test.describe("Rose on a phone (390x844)", () => {
  for (const path of ["/about", "/security-reviews", "/industries"]) {
    test(`${path}: hidden on the first screen, there once it has scrolled away, gone again back at the top`, async ({ page }, info) => {
      test.skip(info.project.name !== PHONE, "phone only");
      await page.goto(path);
      await page.waitForTimeout(1800); // her entrance is 1.2s after load
      expect(await dock(page), "on the first screen").toMatchObject({ on: false, visible: false });

      const first = await page.evaluate(() => window.innerHeight);
      await scrollToY(page, first + 40);
      expect(await dock(page), "past the first screen").toMatchObject({ on: true, visible: true, disc: 56 });

      await scrollToY(page, 0);
      expect(await dock(page), "back at the top").toMatchObject({ on: false, visible: false });
    });
  }

  test("/ (home): hidden on the first screen, there once it has scrolled away, steps aside over the checkup form", async ({ page }, info) => {
    test.skip(info.project.name !== PHONE, "phone only");
    await page.goto("/");
    await page.waitForTimeout(1800);
    expect(await dock(page), "on the first screen").toMatchObject({ on: false, visible: false });

    // past the first screen and the hero, with no form under her corner (Rose herself is in the three-teams section)
    const past = await page.evaluate(() => {
      const hero = document.querySelector("main > section.hero")!.getBoundingClientRect();
      return Math.ceil(Math.max(window.innerHeight, hero.bottom + window.scrollY)) + 40;
    });
    await scrollToY(page, past);
    expect(await cornerOverForm(page, 0), "a form under her corner").toBe(false);
    expect(await dock(page), "past the first screen").toMatchObject({ on: true, visible: true, disc: 56 });

    // the checkup form under her corner
    const formY = await page.evaluate(() => {
      const f = document.forms[0].getBoundingClientRect();
      return Math.round(f.top + window.scrollY + 120 - (window.innerHeight - 100));
    });
    await scrollToY(page, formY);
    expect(await cornerOverForm(page, 0), "the form under her corner").toBe(true);
    expect(await dock(page), "over the checkup form").toMatchObject({ on: false, visible: false });

    // and back once it has gone by
    const below = await page.evaluate(() => Math.round(document.forms[0].getBoundingClientRect().bottom + window.scrollY));
    await scrollToY(page, below + 40);
    expect(await cornerOverForm(page, 0), "a form under her corner").toBe(false);
    expect(await dock(page), "past the form").toMatchObject({ on: true, visible: true });
  });

  test("/complimentary-security-check: she never sits on the check's form fields", async ({ page }, info) => {
    test.skip(info.project.name !== PHONE, "phone only");
    await page.goto("/complimentary-security-check");
    await page.waitForTimeout(1800);
    // the website field, the consent checkbox and the Run button are on the first screen (the audit's zoom)
    expect(await dock(page), "on the first screen, over the website check").toMatchObject({ on: false, visible: false });

    const n = await page.evaluate(() => document.forms.length);
    expect(n, "forms on the page").toBeGreaterThanOrEqual(2);
    const first = await page.evaluate(() => window.innerHeight);
    await scrollToY(page, first + 40);
    expect(await dock(page), "past the first screen, clear of the forms").toMatchObject({ on: true, visible: true });

    // the quiz form under her corner, well past the first screen, so only the form rule can hide her
    const quiz = n - 1;
    const quizY = await page.evaluate((i) => {
      const f = document.forms[i].getBoundingClientRect();
      return Math.round(f.top + window.scrollY + f.height / 2 - (window.innerHeight - 100));
    }, quiz);
    await scrollToY(page, quizY);
    expect(quizY, "past the first screen").toBeGreaterThan(first);
    expect(await cornerOverForm(page, quiz), "the quiz under her corner").toBe(true);
    expect(await dock(page), "over the quiz").toMatchObject({ on: false, visible: false });
  });

  test("/managed-it: the client quote ends a full step above the list of practices", async ({ page }, info) => {
    test.skip(info.project.name !== PHONE, "phone only");
    await page.goto("/managed-it");
    const gap = await page.evaluate(() => {
      const quote = document.querySelector("#fit .quote")!.getBoundingClientRect();
      const rows = document.querySelector("#fit .rows")!.getBoundingClientRect();
      return Math.round(rows.top - quote.bottom);
    });
    expect(gap, "space between the quote and the list").toBeGreaterThanOrEqual(48);
  });
});

test.describe("Rose on a laptop (1440x900)", () => {
  for (const path of ["/privacy", "/terms", "/resources/ai-automations-dental", "/resources/smb-cybersecurity-checklist", "/brand"]) {
    test(`${path}: she is in the corner with her card closed, and opens when tapped`, async ({ page }, info) => {
      test.skip(info.project.name !== LAPTOP, "laptop only");
      await page.goto(path);
      await page.waitForTimeout(2500); // her greeting used to open at 1.2s and stay for 6s
      expect(await dock(page), "after load").toMatchObject({ on: true, visible: true, say: false });
      await page.locator("[data-dock-me]").click();
      await expect(page.locator("[data-dock-say]")).toBeVisible();
    });
  }

  test("/about: she still greets on a page that is not a long read", async ({ page }, info) => {
    test.skip(info.project.name !== LAPTOP, "laptop only");
    await page.goto("/about");
    await page.waitForTimeout(2500);
    expect(await dock(page)).toMatchObject({ on: true, say: true });
  });
});

test.describe("Headings", () => {
  test("/managed-it: no heading breaks a word across two lines (complimentary was hyphenated)", async ({ page }) => {
    await page.goto("/managed-it");
    await page.waitForTimeout(600);
    const result = await page.evaluate(() => {
      const split: string[] = [];
      let complimentary = 0;
      for (const h of Array.from(document.querySelectorAll("h1, h2, h3, h4"))) {
        const walk = document.createTreeWalker(h, NodeFilter.SHOW_TEXT);
        for (let n = walk.nextNode(); n; n = walk.nextNode()) {
          for (const m of Array.from((n.textContent ?? "").matchAll(/[A-Za-z]{8,}/g))) {
            const r = document.createRange();
            r.setStart(n, m.index!);
            r.setEnd(n, m.index! + m[0].length);
            const lines = new Set(Array.from(r.getClientRects()).filter((b) => b.width > 0).map((b) => Math.round(b.top)));
            if (lines.size === 0) continue; // not drawn (a closed menu)
            if (/complimentary/i.test(m[0])) complimentary++;
            if (lines.size > 1) split.push(m[0]);
          }
        }
      }
      return { split, complimentary };
    });
    expect(result.complimentary, "headings holding complimentary").toBeGreaterThanOrEqual(3);
    expect(result.split, "words broken across lines").toEqual([]);
  });
});
