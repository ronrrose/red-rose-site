import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

/**
 * Ron's office hours are Monday to Friday, 8am to 6pm Eastern (confirmed Dec 8, 2026).
 * The visible copy and the LocalBusiness schema Google reads must say the same thing.
 */
const read = (p: string) => readFileSync(p, "utf8");

describe("business hours", () => {
  it("schema opens at 08:00 and closes at 18:00, Monday to Friday", () => {
    const src = read("components/JsonLd.tsx");
    const block = src.slice(src.indexOf("openingHoursSpecification"));
    expect(block).toMatch(/dayOfWeek:\s*\["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"\]/);
    expect(block).toMatch(/opens:\s*"08:00"/);
    expect(block).toMatch(/closes:\s*"18:00"/);
  });

  it("every visible hours line says 8am to 6pm", () => {
    const pages = ["content/rose/home.html", "content/rose/managed-it.html", "content/rose/credits.html", "app/[locale]/(classic)/contact/ContactContent.tsx"];
    for (const p of pages) {
      const lines = read(p).match(/Mon(?:day)? (?:to|through) Fri(?:day)?,? [^<.:]*/g) ?? [];
      expect(lines.length, p).toBeGreaterThan(0);
      for (const l of lines) expect(l, p).toMatch(/8am to 6pm/);
    }
  });
});
