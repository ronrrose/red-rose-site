import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { referralPage } from "@/lib/referral-program";

/** Referral program page (option D, Ron 2026-12-12). */
const read = (p: string) => readFileSync(p, "utf8");
const text = JSON.stringify(referralPage);

describe("/referrals", () => {
  it("has a page file", () => {
    expect(existsSync("app/[locale]/(classic)/referrals/page.tsx")).toBe(true);
  });
  it("states the approved option D terms", () => {
    expect(text).toContain("one month of service credit");
    expect(text).toContain("$250 gift card");
    expect(text).toContain("$250 donation");
    expect(text).toContain("10% off their first month");
    expect(text).toContain("first invoice is paid");
    expect(text).toContain("One reward per referred business");
    expect(text).toContain("Terms may change");
  });
  it("never rewards reviews", () => {
    expect(text).toMatch(/we never reward reviews/i);
  });
  it('says complimentary, never "free", and uses no em dashes', () => {
    expect(text).not.toMatch(/\bfree\b/i);
    expect(text).not.toMatch(/—/);
  });
  it("is in the sitemap, breadcrumbs, footer and llms.txt", () => {
    expect(read("app/sitemap.ts")).toContain("/referrals");
    expect(read("components/Breadcrumbs.tsx")).toContain(`referrals: "Referral program"`);
    expect(read("components/Footer.tsx")).toContain(`href: "/referrals"`);
    expect(read("public/llms.txt")).toContain("https://www.redrosetechnologies.com/referrals");
  });
});
