import { expect, test } from "@playwright/test";

/**
 * Short addresses for print, business cards and email signatures:
 * /shield opens the Shield page and /labs opens the Labs page. The redirect
 * stays temporary (307) so the pages can move to these addresses later.
 */
const short = [
  { from: "/shield", to: "/managed-it", h1: /Managed IT and security/i },
  { from: "/labs", to: "/ai-clinics", h1: /AI/ },
  // Capitalised, as someone may type it from the pamphlet.
  { from: "/Shield", to: "/managed-it", h1: /Managed IT and security/i },
  { from: "/Labs", to: "/ai-clinics", h1: /AI/ },
];

for (const { from, to, h1 } of short) {
  test(`${from} leads to ${to}`, async ({ request, page }) => {
    const res = await request.get(from, { maxRedirects: 0 });
    expect(res.status()).toBe(307);
    expect(new URL(res.headers()["location"], "http://x").pathname).toBe(to);

    await page.goto(from);
    await expect(page).toHaveURL(new RegExp(`${to}$`));
    await expect(page.locator("h1").first()).toContainText(h1);
  });
}
