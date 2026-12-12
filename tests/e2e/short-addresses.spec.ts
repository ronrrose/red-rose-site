import { expect, test } from "@playwright/test";

/**
 * Short addresses for print, business cards and email signatures:
 * /shield opens the Shield page and /labs opens the Labs page. The redirect
 * stays temporary (307) so the pages can move to these addresses later.
 */
const short = [
  { from: "/shield", to: "/managed-it", h1: /Managed IT and security/i },
  { from: "/labs", to: "/ai-clinics", h1: /AI/ },
  // Any mix of capitals, as people type them from the pamphlet or a card.
  { from: "/Shield", to: "/managed-it", h1: /Managed IT and security/i },
  { from: "/Labs", to: "/ai-clinics", h1: /AI/ },
  { from: "/SHIELD", to: "/managed-it", h1: /Managed IT and security/i },
  { from: "/LABS", to: "/ai-clinics", h1: /AI/ },
  { from: "/sHiElD", to: "/managed-it", h1: /Managed IT and security/i },
];

for (const { from, to, h1 } of short) {
  test(`${from} leads to ${to}`, async ({ request, page }) => {
    const res = await request.get(from, { maxRedirects: 0 });
    expect(res.status()).toBe(307);
    const location = new URL(res.headers()["location"], "http://x");
    expect(location.pathname).toBe(to);
    expect(location.search).toBe(""); // the matched word is not passed on as a query

    await page.goto(from);
    await expect(page).toHaveURL(new RegExp(`${to}$`));
    await expect(page.locator("h1").first()).toContainText(h1);
  });
}

// Near misses stay "not found" instead of landing on a team page.
for (const miss of ["/shields", "/shiel", "/lab", "/labss"]) {
  test(`${miss} is not a short address`, async ({ request }) => {
    const res = await request.get(miss, { maxRedirects: 0 });
    expect(res.status()).toBe(404);
  });
}
