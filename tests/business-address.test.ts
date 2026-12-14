import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { FULL_ADDRESS, PHONE_DISPLAY, PHONE_SCHEMA, POSTAL_ADDRESS_SCHEMA } from "@/lib/site-config";

/**
 * The postal address: street and city as the Google Business Profile lists
 * them, plus Suite 100, the leased office that the lease, invoices and filings
 * use: "8433 Enterprise Cir, Suite 100, Bradenton, FL 34202" (Ron, Dec 13, 2026).
 */
describe("business address", () => {
  it("schema PostalAddress matches the Google Business Profile", () => {
    expect(POSTAL_ADDRESS_SCHEMA).toEqual({
      "@type": "PostalAddress",
      streetAddress: "8433 Enterprise Cir, Suite 100",
      addressLocality: "Bradenton",
      addressRegion: "FL",
      postalCode: "34202",
      addressCountry: "US",
    });
    expect(FULL_ADDRESS).toBe("8433 Enterprise Cir, Suite 100, Bradenton, FL 34202");
    expect(PHONE_DISPLAY).toBe("(941) 206-4709");
    expect(PHONE_SCHEMA).toBe("+1-941-206-4709");
  });

  it("every page footer and llms.txt show the suite, never the old city or spelling", () => {
    const files = [
      "public/llms.txt",
      ...readdirSync("content/rose").filter((f) => f.endsWith(".html")).map((f) => `content/rose/${f}`),
    ];
    for (const f of files) {
      const text = readFileSync(f, "utf8");
      expect(text, f).not.toMatch(/Enterprise Circle|Lakewood Ranch, FL 34202/);
      expect(text, f).toMatch(f.endsWith(".txt") ? /8433 Enterprise Cir, Suite 100, Bradenton, FL 34202/ : /8433 Enterprise Cir<br>Suite 100<br>Bradenton, FL 34202/);
    }
  });
});
