import { describe, it, expect } from "vitest";
import { existsSync, readFileSync } from "node:fs";

// Ron's photo on the site is the red-blazer headshot, the same one as his
// business card and email signature (Ron, 2026-12-10). The bamboo / gray suit
// photo is retired.
describe("founder photo", () => {
  const home = readFileSync("content/rose/home.html", "utf8");
  const about = readFileSync("app/[locale]/(classic)/about/AboutContent.tsx", "utf8");

  it("homepage uses the red-blazer files, and every one exists", () => {
    const refs = Array.from(home.matchAll(/\/img\/(ron-rose[\w-]*\.(?:avif|jpg))/g)).map((m) => m[1]);
    expect(refs.length).toBeGreaterThan(0);
    for (const r of refs) {
      expect(r.startsWith("ron-rose-red-")).toBe(true);
      expect(existsSync(`public/img/${r}`)).toBe(true);
    }
  });

  it("About page uses the red-blazer photo", () => {
    expect(about).toContain('src="/img/ron-rose-red-640.jpg"');
    expect(about).not.toContain('src="/ron-rose.jpg"');
  });
});
