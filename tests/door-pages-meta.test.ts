import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * The three team pages (Shield, Studio, Labs) must show their whole title and
 * description in Google results: titles under 60 characters, descriptions
 * under 155 (Rose Standard, section 5).
 */
const pages = ["managed-it", "studio", "ai-clinics"];

describe.each(pages)("%s metadata fits Google", (page) => {
  const src = readFileSync(join(__dirname, "..", "app", "[locale]", "(rose)", page, "page.tsx"), "utf8");
  const title = src.match(/title: \{ absolute: "([^"]+)" \}/)?.[1] ?? "";
  const description = src.match(/description:\s*\n\s*"([^"]+)"/)?.[1] ?? "";

  it("has a title under 60 characters", () => {
    expect(title.length).toBeGreaterThan(20);
    expect(title.length).toBeLessThan(60);
  });

  it("has a description under 155 characters", () => {
    expect(description.length).toBeGreaterThan(60);
    expect(description.length).toBeLessThan(155);
  });

  it("uses no em dashes", () => {
    expect(title + description).not.toMatch(/—/);
  });
});
