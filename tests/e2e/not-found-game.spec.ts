import { expect, test } from "@playwright/test";

/**
 * Every 404 carries "Can you spot the hack?" (Ron, 2026-12-12). The game is a
 * framed static page; a wrong answer on a scam offers the matching service.
 * Console errors would include CSP refusals, so there must be none.
 */
for (const width of [1440, 390]) {
  test(`a missing page plays the game at ${width}px`, async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (m) => m.type() === "error" && !/status of 404/.test(m.text()) && errors.push(m.text()));
    page.on("pageerror", (e) => errors.push(e.message));
    await page.setViewportSize({ width, height: 900 });

    const res = await page.goto("/this-page-does-not-exist");
    expect(res?.status()).toBe(404);
    await expect(page.locator("h1")).toHaveText("We could not find that page");
    await expect(page.locator('a[href="/contact"]').first()).toBeVisible();

    const frame = page.frameLocator("#spot-the-hack");
    await page.locator("#spot-the-hack").scrollIntoViewIfNeeded();
    await frame.locator('.mode[data-m="family"]').click();
    await frame.locator("#view .btn.trust").click();
    await expect(frame.locator(".verdict")).toContainText("You just got hacked.");
    await expect(frame.locator(".verdict .svcline")).toContainText("Scam response");
    await expect(frame.locator("#side .fixnow h3")).toHaveText("Scam response: we fix this");

    // The game reports its height, and the frame grows to fit it.
    await expect.poll(async () => (await page.locator("#spot-the-hack").boundingBox())?.height ?? 0).toBeGreaterThan(700);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });
}

test("the game also works on its own page", async ({ page }) => {
  const res = await page.goto("/games/spot-the-hack.html");
  expect(res?.status()).toBe(200);
  await expect(page.locator("h1")).toContainText("Can you spot");
  await page.locator("#sos").click();
  await expect(page.locator('#view a[href="tel:+19412064709"]')).toBeVisible();
});
