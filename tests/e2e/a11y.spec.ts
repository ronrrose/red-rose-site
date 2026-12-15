import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import fixture from "./fixtures/scan-result.json";
import { frameBeforeResults } from "./slow-frame";

/**
 * Rose Standard Gate 1: zero serious or critical axe violations, and no
 * sideways scroll, on every key template at 1440 and 390, including the
 * accessibility statement the kit's list asks for.
 *
 * The scan and report APIs are intercepted with a fixed result, so the
 * results, lead form and quiz states are tested without touching the network.
 */

const PAGES = ["/", "/managed-it", "/studio", "/ai-clinics", "/credits", "/accessibility", "/about", "/contact", "/privacy", "/dental", "/complimentary-security-check", "/website-check", "/security-reviews", "/hipaa-compliance", "/computer-repair", "/managed-it/sarasota", "/check-in"];

/**
 * Below-the-fold sections fade in on scroll (components/Reveal.tsx) and sit
 * at opacity 0 until then, which axe would score as unreadable text. The
 * site already shows the final state under reduced motion, so the scan runs
 * that way and measures what a reader actually sees.
 */
test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
});

async function axe(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  return results.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => `${v.id}: ${v.nodes.length} nodes`);
}

async function sideways(page: Page): Promise<number> {
  return page.evaluate(() => {
    window.scrollTo({ left: 500, behavior: "instant" as ScrollBehavior });
    const x = window.scrollX;
    window.scrollTo({ left: 0, behavior: "instant" as ScrollBehavior });
    return x;
  });
}

for (const path of PAGES) {
  test(`axe and no sideways scroll: ${path}`, async ({ page }) => {
    await page.goto(path);
    expect(await axe(page)).toEqual([]);
    expect(await sideways(page)).toBe(0);
  });
}

test("complimentary security check: results, lead form and quiz pass axe", async ({ page }) => {
  await page.route("**/api/security-check/scan", (r) =>
    r.fulfill({ contentType: "application/json", body: JSON.stringify({ scanId: "test", result: fixture, signature: null, cached: false, followups: false }) })
  );
  await page.goto("/complimentary-security-check");

  // The checkbox is required.
  await page.getByLabel("Your practice's website").fill("weak-practice.com");
  await page.getByRole("button", { name: "Run the complimentary check" }).click();
  await expect(page.getByText("Tick the box to confirm you own or manage this domain and authorize the check.", { exact: true })).toBeVisible();

  await page.getByLabel(/I own or manage this domain/).check();
  await frameBeforeResults(page);
  await page.getByRole("button", { name: "Run the complimentary check" }).click();
  // Focus moves to the result heading, even when the next frame comes before the results are drawn.
  await expect(page.locator("#results-heading")).toBeFocused();
  await expect(page.getByRole("heading", { name: "What to fix first" })).toBeVisible();
  await expect(page.getByText("This complimentary check covers public signals only. It is not a full security assessment or a HIPAA compliance determination.", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Reviewed by Red Rose Technologies, verified in Anthropic's Cyber Verification Program (Defense Access)", { exact: true })).toBeVisible();
  // No price is published anywhere in the result.
  expect(await page.locator("main").innerText()).not.toMatch(/\$\s?\d/);
  await expect(page.getByRole("link", { name: /Book a complimentary 30-minute review of your results/ }).first()).toHaveAttribute("href", "https://ro.am/ronrose/meeting");

  // One review offer inside the results, one standing block at the bottom with its own wording.
  await expect(page.getByText("Go through the results with us. We will tell you what to fix first and what can wait.", { exact: true })).toHaveCount(1);
  await expect(page.getByRole("region", { name: "Book a review" }).getByRole("heading", { name: "Want a second set of eyes?" })).toBeVisible();

  // Quiz: every question answered with its first option.
  const groups = page.locator("#shadow-ai fieldset");
  const n = await groups.count();
  for (let i = 0; i < n; i++) await groups.nth(i).locator("label").first().click();
  await page.getByRole("button", { name: "See my risk level" }).click();
  await expect(page.getByText(/^(Low|Medium|High) risk$/)).toBeVisible();

  // Lead form validation is inline.
  await page.getByRole("button", { name: "Email me the full report" }).click();
  await expect(page.getByText("Enter your name.", { exact: true })).toBeVisible();

  expect(await axe(page)).toEqual([]);
  expect(await sideways(page)).toBe(0);
});

test("complimentary security check: closed state is a calm call-us panel, not an error", async ({ page }) => {
  await page.route("**/api/security-check/scan", (r) =>
    r.fulfill({
      status: 503,
      contentType: "application/json",
      body: JSON.stringify({ unavailable: true, error: "The complimentary check is temporarily unavailable. Call us at (941) 206-4709 and we will run it with you." }),
    })
  );
  await page.goto("/complimentary-security-check");
  await page.getByLabel("Your practice's website").fill("smiledental.com");
  await page.getByLabel(/I own or manage this domain/).check();
  await page.getByRole("button", { name: "Run the complimentary check" }).click();
  await expect(page.getByText("The complimentary check is temporarily unavailable.", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Call (941) 206-4709" })).toHaveAttribute("href", "tel:+19412064709");
  expect(await axe(page)).toEqual([]);
});

test("security reviews: static hero, booking link, six FAQs and matching FAQPage schema", async ({ page }) => {
  await page.goto("/security-reviews");
  const h1 = page.getByRole("heading", { level: 1 });
  await expect(h1).toHaveText("AI-assisted security reviews for healthcare and nonprofits");
  // Nothing above the fold starts invisible.
  expect(await h1.evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
  const book = page.getByRole("link", { name: /Book a security review/ });
  await expect(book).toHaveCount(2);
  await expect(book.first()).toHaveAttribute("href", "https://ro.am/ronrose/meeting");
  await expect(page.locator("main details")).toHaveCount(6);
  expect(await page.locator("main").innerText()).not.toMatch(/\$\s?\d|starting at/i);

  const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
  const nodes = blocks.flatMap((b) => {
    const j = JSON.parse(b);
    return j["@graph"] ?? [j];
  });
  const types = nodes.map((n) => n["@type"]);
  for (const t of ["ProfessionalService", "Service", "FAQPage", "BreadcrumbList"]) expect(types).toContain(t);
  const faq = nodes.find((n) => n["@type"] === "FAQPage");
  const visible = await page.locator("main details").evaluateAll((ds) =>
    ds.map((d) => ({ q: d.querySelector("summary")!.textContent!.trim(), a: d.querySelector("p")!.textContent!.trim() }))
  );
  expect(faq.mainEntity.map((e: { name: string; acceptedAnswer: { text: string } }) => ({ q: e.name, a: e.acceptedAnswer.text }))).toEqual(visible);
});

test("trust strip: three text items, no images, in the footer of the classic pages", async ({ page }) => {
  await page.goto("/about");
  const items = ["Microsoft Partner (6963034)", "Verified in Anthropic's Cyber Verification Program (Defense Access)", "HIPAA-focused MSP for healthcare and nonprofits"];
  const strip = page.locator("footer ul[aria-label=Credentials]");
  await expect(strip.locator("li")).toHaveText(items);
  await expect(strip.locator("img, svg")).toHaveCount(0);
});

test("homepage credentials: Ron's list carries the exact program phrase and the Partner ID, as text", async ({ page }) => {
  await page.goto("/");
  const ron = page.locator("#ron");
  await expect(ron).toContainText("Verified in Anthropic's Cyber Verification Program (Defense Access)");
  await expect(ron).toContainText("Partner ID 6963034");
  await expect(ron).toContainText("HIPAA Security Specialist");
});

for (const width of [1024, 1280, 1440]) {
  test(`nav labels stay on one line at ${width}`, async ({ page }, info) => {
    test.skip(info.project.name !== "desktop-1440", "sets its own viewport; once is enough");
    await page.setViewportSize({ width, height: 900 });
    // The classic nav (every page but the redesigned home, /managed-it and /credits).
    await page.goto("/about");
    // The first lg:flex group holds the page links; the second is the phone and CTA.
    // Seven links: the desktop row leaves out Home, since the logo goes home (site health, 2026-12-14).
    const links = page.locator('nav[aria-label="Main navigation"] .lg\\:flex').first().locator("a");
    await expect(links).toHaveCount(7);
    await expect(links.filter({ hasText: /^Home$/ })).toHaveCount(0);
    const heights = await links.evaluateAll((as) => as.map((a) => (a as HTMLElement).getBoundingClientRect().height));
    for (const h of heights) expect(h).toBeLessThan(24);
    // The links end before the phone/CTA group starts, so nothing overlaps.
    const lastRight = await links.last().evaluate((a) => a.getBoundingClientRect().right);
    const ctaLeft = await page.locator('nav[aria-label="Main navigation"] .lg\\:flex').nth(1).evaluate((d) => d.getBoundingClientRect().left);
    expect(lastRight).toBeLessThanOrEqual(ctaLeft);
    // Same sideways check as the axe tests: scrollWidth alone misreads the homepage marquee.
    // On failure, name what sticks out: unclipped, non-fixed elements past the right edge.
    const scrolled = await sideways(page);
    const offenders = scrolled === 0 ? [] : await page.evaluate(() => {
      const W = document.documentElement.clientWidth;
      const clippedOrFixed = (e: Element) => {
        for (let p: Element | null = e; p && p !== document.body; p = p.parentElement) {
          const cs = getComputedStyle(p);
          if (cs.position === "fixed") return true;
          if (p !== e && ["hidden", "clip", "auto", "scroll"].includes(cs.overflowX)) return true;
        }
        return false;
      };
      return Array.from(document.querySelectorAll("body *"))
        .filter((e) => e.getBoundingClientRect().right > W + 0.5 && !clippedOrFixed(e))
        .map((e) => `${e.tagName}.${String((e as HTMLElement).className).slice(0, 60)} right=${Math.round(e.getBoundingClientRect().right)} "${((e as HTMLElement).innerText || "").slice(0, 30)}"`)
        .slice(0, 8);
    });
    expect({ scrolled, offenders }).toEqual({ scrolled: 0, offenders: [] });
  });
}

test("homepage Rose: disclosed as AI before play, plays her captioned tour in place, pauses, passes axe", async ({ page }) => {
  await page.goto("/");
  const hero = page.locator("[data-rose]");
  // The disclosure is in text and in the picture's name before anyone presses play.
  await expect(hero.getByText("Rose, AI-generated host", { exact: true })).toBeVisible();
  await expect(hero.getByRole("img", { name: /AI-generated host/ })).toBeVisible();

  await hero.getByRole("button", { name: "Play the 28-second tour" }).click();
  const film = hero.locator("video");
  await expect.poll(() => film.evaluate((v) => (v as HTMLVideoElement).currentTime), { timeout: 15_000 }).toBeGreaterThan(0.5);
  await expect(film.locator("track[kind=captions]")).toHaveCount(1);
  expect(await axe(page)).toEqual([]);

  await hero.getByRole("button", { name: "Pause" }).click();
  await expect.poll(() => film.evaluate((v) => (v as HTMLVideoElement).paused)).toBe(true);
});

for (const width of [1024, 1280, 1440]) {
  test(`redesign nav fits on one line at ${width}`, async ({ page }, info) => {
    test.skip(info.project.name !== "desktop-1440", "sets its own viewport; once is enough");
    await page.setViewportSize({ width, height: 900 });
    for (const path of ["/", "/managed-it"]) {
      await page.goto(path);
      const links = page.locator("header.nav .nav__links > .nav__item > a.nav__link");
      await expect(links).toHaveCount(4);
      for (const h of await links.evaluateAll((as) => as.map((a) => a.getBoundingClientRect().height))) expect(h).toBeLessThan(40);
      const lastRight = await links.last().evaluate((a) => a.getBoundingClientRect().right);
      const ctaLeft = await page.locator("header.nav .nav__actions").evaluate((d) => d.getBoundingClientRect().left);
      expect(lastRight).toBeLessThanOrEqual(ctaLeft);
      expect(await sideways(page)).toBe(0);
    }
  });
}

/**
 * The private client check-in: every rating ends on the same thank-you and the
 * same Google review button (never a review gate). A low rating only adds the
 * "Ron will reach out" line. The API is intercepted, so nothing is emailed.
 */
for (const [rating, low] of [["1", true], ["3", true], ["4", false], ["5", false]] as const) {
  test(`client check-in: rating ${rating} shows the thank-you and the Google button, passes axe`, async ({ page }) => {
    const sent: unknown[] = [];
    await page.route("**/api/check-in", async (r) => {
      sent.push(r.request().postDataJSON());
      await r.fulfill({ contentType: "application/json", body: JSON.stringify({ ok: true }) });
    });
    await page.goto("/check-in");
    await expect(page.getByRole("heading", { level: 1, name: "How did we do?" })).toBeVisible();
    // Nothing points to Google before the client has sent their check-in.
    await expect(page.getByRole("link", { name: /Google review/ })).toBeHidden();

    // Inline validation first.
    await page.getByRole("button", { name: "Send to Ron" }).click();
    await expect(page.getByText("Choose a rating from 1 to 5.", { exact: true })).toBeVisible();
    await expect(page.getByText("Write your name.", { exact: true })).toBeVisible();
    expect(await axe(page)).toEqual([]);

    await page.getByRole("group", { name: "Your rating, 1 to 5" }).getByLabel(new RegExp(`^${rating} `)).check();
    await page.getByLabel("Anything we should fix or do better? (optional)").fill("Answer the phone faster.");
    await page.getByLabel("Your name").fill("Pat Client");
    await page.getByLabel("Your email").fill("pat@example.com");
    await page.getByRole("button", { name: "Send to Ron" }).click();

    const thanks = page.getByRole("heading", { name: "Thank you" });
    await expect(thanks).toBeVisible();
    await expect(thanks).toBeFocused();
    const google = page.getByRole("link", { name: /^Also leave a Google review/ });
    await expect(google).toBeVisible();
    await expect(google).toHaveAttribute("href", "https://share.google/tGJtyjJKQ6D4T4dH7");
    await expect(page.getByText("Ron will reach out to you personally to make this right.", { exact: true })).toBeVisible({ visible: low });
    expect(sent).toEqual([expect.objectContaining({ rating: Number(rating), name: "Pat Client", email: "pat@example.com", feedback: "Answer the phone faster." })]);
    expect(await axe(page)).toEqual([]);
    expect(await sideways(page)).toBe(0);
  });
}
