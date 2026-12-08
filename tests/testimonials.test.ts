import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

/**
 * Dr. Yudancy Gangi's testimonial must read the same everywhere it appears:
 * on the homepage, on /dental-it/lakewood-ranch, and in the Review schema
 * Google reads. Her wording, as first published on March 8, 2026, names the
 * phone move (Adit to Mango Voice). A March 23 audit dropped it from the
 * schema and from the Lakewood Ranch page; restored Dec 8, 2026.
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

  it("Review schema uses the same words", () => {
    const src = read("components/JsonLd.tsx");
    const block = src.slice(src.indexOf("Dr. Yudancy Gangi, DMD"));
    expect(block.match(/reviewBody:\s*"([^"]*)"/)?.[1]).toBe(GANGI);
  });
});
