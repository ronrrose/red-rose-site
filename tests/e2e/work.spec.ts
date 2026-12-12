import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import vercel from "../../vercel.json";
import { BEFORE_AFTER, WORK_SITES } from "../../content/work/sites";

/**
 * /work, the Red Rose Studio portfolio. An image that returns 200 can still
 * be broken, so every screenshot is fetched and decoded in the browser with
 * createImageBitmap, at every width the srcset offers.
 *
 * The axe, sideways-scroll and section-overflow checks for /work live here
 * rather than in the shared page lists, with the same rules and sizes as
 * a11y.spec.ts and section-overflow.spec.ts.
 */

const CSP = vercel.headers.find((h) => h.source === "/(.*)")!.headers.find((h) => h.key === "Content-Security-Policy")!.value;

async function walk(page: Page) {
  // scroll the whole page so every lazy image starts loading
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  const step = Math.round((page.viewportSize()?.height ?? 800) * 0.7);
  for (let y = 0; y <= height; y += step) {
    await page.evaluate((top) => window.scrollTo(0, top), y);
    await page.waitForTimeout(80);
  }
}

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
});

test("renders the heading, the film and one tile per site", async ({ page }) => {
  await page.goto("/work");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Websites we build and look after");
  await expect(page).toHaveTitle("Websites we build and look after | Red Rose Technologies");
  await expect(page.locator("#clients article.work-tile")).toHaveCount(WORK_SITES.filter((s) => s.kind === "client").length);
  await expect(page.locator("#own article.work-tile")).toHaveCount(WORK_SITES.filter((s) => s.kind === "own").length);

  for (const s of WORK_SITES) {
    const tile = page.getByRole("article", { name: s.name, exact: true });
    await expect(tile).toBeVisible();
    await expect(tile.getByRole("link", { name: `Visit ${s.host}` })).toHaveAttribute("href", s.url);
    for (const m of s.more ?? []) await expect(tile.getByRole("link", { name: m.label })).toHaveAttribute("href", m.url);
    if (s.aiNote) await expect(tile.getByText(s.aiNote, { exact: true })).toBeVisible();
  }

  // The film never plays on its own and states that Rose is AI-generated.
  const film = page.locator("#before-after video");
  await expect(film).toHaveAttribute("poster", BEFORE_AFTER.poster);
  expect(await film.evaluate((v: HTMLVideoElement) => v.autoplay || !v.paused)).toBe(false);
  await expect(page.locator("#before-after figcaption")).toContainText("is AI-generated");

  // JSON-LD lists the same sites, and names us as creator only of the sites we built.
  const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
  const nodes = blocks.flatMap((b) => JSON.parse(b)["@graph"] ?? [JSON.parse(b)]);
  const list = nodes.find((n) => n["@type"] === "CollectionPage").mainEntity.itemListElement;
  type Item = { item: { url: string; creator?: unknown } };
  expect(list.map((i: Item) => i.item.url)).toEqual(WORK_SITES.map((s) => s.url));
  expect(list.map((i: Item) => Boolean(i.item.creator))).toEqual(WORK_SITES.map((s) => s.role === "built"));
  expect(nodes.map((n) => n["@type"])).toContain("BreadcrumbList");
});

test("every image loads and decodes, at every srcset width", async ({ page, request }) => {
  await page.goto("/work");
  await walk(page);
  const imgs = page.locator("main img");
  await expect(imgs).toHaveCount(WORK_SITES.length * 2);
  await expect
    .poll(() => imgs.evaluateAll((els) => els.filter((e) => !(e as HTMLImageElement).complete || !(e as HTMLImageElement).naturalWidth).length), { timeout: 20_000 })
    .toBe(0);

  const urls = new Set<string>([BEFORE_AFTER.poster]);
  for (const srcset of await imgs.evaluateAll((els) => els.map((e) => (e as HTMLImageElement).srcset))) {
    for (const part of srcset.split(",")) urls.add(part.trim().split(/\s+/)[0]);
  }
  expect(urls.size).toBe(WORK_SITES.length * 4 + 1);

  const decoded = await page.evaluate(async (list) => {
    const out: Record<string, string> = {};
    for (const url of list) {
      try {
        const res = await fetch(url);
        const bitmap = await createImageBitmap(await res.blob());
        out[url] = `${res.status} ${bitmap.width}x${bitmap.height}`;
        bitmap.close();
      } catch (e) {
        out[url] = `failed: ${(e as Error).message}`;
      }
    }
    return out;
  }, Array.from(urls));
  for (const [url, result] of Object.entries(decoded)) {
    const width = Number(url.match(/-(\d+)\.webp$/)?.[1]);
    expect({ url, result }).toEqual({ url, result: expect.stringMatching(new RegExp(`^200 ${width}x\\d+$`)) });
  }

  const film = await request.get(BEFORE_AFTER.src);
  expect(film.status()).toBe(200);
  expect(film.headers()["content-type"]).toContain("video/mp4");
});

test("works under the site's Content-Security-Policy", async ({ page }) => {
  // next start does not send vercel.json's headers, so add the real policy here.
  await page.route(/\/work$/, async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, headers: { ...response.headers(), "content-security-policy": CSP } });
  });
  await page.addInitScript(() => {
    (window as unknown as { cspViolations: string[] }).cspViolations = [];
    document.addEventListener("securitypolicyviolation", (e) =>
      (window as unknown as { cspViolations: string[] }).cspViolations.push(`${e.violatedDirective} ${e.blockedURI}`)
    );
  });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/work");
  await walk(page);
  await page.locator("#before-after video").evaluate((v: HTMLVideoElement) => v.load());
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => (window as unknown as { cspViolations: string[] }).cspViolations)).toEqual([]);
  expect(errors).toEqual([]);
});

test("axe: no serious or critical violations, no sideways scroll", async ({ page }) => {
  await page.goto("/work");
  await walk(page);
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  const serious = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => `${v.id}: ${v.nodes.length} nodes`);
  expect(serious).toEqual([]);
  const scrolled = await page.evaluate(() => {
    window.scrollTo({ left: 500, behavior: "instant" as ScrollBehavior });
    const x = window.scrollX;
    window.scrollTo({ left: 0, behavior: "instant" as ScrollBehavior });
    return x;
  });
  expect(scrolled).toBe(0);
});

const SIZES: [number, number][] = [[320, 568], [390, 844], [744, 1133], [1024, 768], [1280, 650], [1366, 657], [1440, 790], [1440, 900]];

test("every section holds its content at phone, tablet and laptop sizes", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop-1440", "sets its own viewport; once is enough");
  test.setTimeout(120_000);
  const problems: string[] = [];
  for (const [width, height] of SIZES) {
    await page.setViewportSize({ width, height });
    await page.goto("/work", { waitUntil: "load" });
    await walk(page);
    await page.waitForTimeout(300);
    const found = await page.evaluate(() => {
      const out: string[] = [];
      for (const section of Array.from(document.querySelectorAll("main > section"))) {
        const bottom = section.getBoundingClientRect().bottom;
        for (const el of Array.from(section.querySelectorAll("*"))) {
          const style = getComputedStyle(el);
          if (style.position === "fixed" || style.position === "absolute" || style.display === "none" || style.visibility === "hidden") continue;
          if (!el.textContent?.trim() && el.tagName !== "IMG") continue;
          const box = el.getBoundingClientRect();
          if (!box.height || !box.width) continue;
          const over = Math.round(box.bottom - bottom);
          if (over > 1) {
            out.push(`#${section.id || section.className} +${over}px`);
            break;
          }
        }
      }
      return out;
    });
    for (const p of found) problems.push(`${width}x${height} ${p}`);
  }
  expect(problems).toEqual([]);
});
