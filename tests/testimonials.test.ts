import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

/**
 * Dr. Yudancy Gangi's testimonial must read the same everywhere it appears:
 * on the homepage and on /dental-it/lakewood-ranch. Her wording, as first
 * published on March 8, 2026, names the phone move (Adit to Mango Voice).
 * A March 23 audit dropped it from the Lakewood Ranch page; restored Dec 8, 2026.
 *
 * The LocalBusiness schema carries no Review or AggregateRating markup (removed
 * Dec 13, 2026): Google treats reviews a business publishes about itself as
 * self-serving, and Search Console reported them as 3 invalid review snippets.
 */
const GANGI =
  "Ron looked at what we were spending and found $75,000 a year in savings. He moved us from Eaglesoft servers to Curve Dental in the cloud, switched our phones from Adit to Mango Voice, and got us off ADP onto Gusto for payroll.";

const read = (p: string) => readFileSync(p, "utf8");
const flat = (s: string) => s.replace(/&ldquo;|&rdquo;/g, "").replace(/\s+/g, " ").trim();

describe("Gangi testimonial", () => {
  it("homepage shows her wording", () => {
    expect(read("content/rose/home.html")).toContain(`<blockquote>${GANGI}</blockquote>`);
  });

  it("Lakewood Ranch page shows her wording", () => {
    const src = read("app/[locale]/(classic)/dental-it/lakewood-ranch/page.tsx");
    const quote = src.match(/&ldquo;Ron looked at what we were spending[\s\S]*?&rdquo;/)?.[0] ?? "";
    expect(flat(quote)).toBe(GANGI);
  });

  it("LocalBusiness schema has no self-serving Review or AggregateRating", () => {
    const src = read("components/JsonLd.tsx");
    expect(src).not.toMatch(/"Review"|"AggregateRating"|reviewRating|aggregateRating|reviewBody/);
  });
});
