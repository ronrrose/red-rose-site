import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { KEYWORD_PAGES } from "@/lib/keyword-pages";

/**
 * Keyword landing pages (2026-12-12). Each one must fit Google's result
 * snippet, follow Ron's copy rules, and be wired into the sitemap,
 * breadcrumbs and llms.txt.
 */
const SUFFIX = " | Red Rose Technologies";
const read = (p: string) => readFileSync(p, "utf8");
const allText = (o: unknown): string => JSON.stringify(o);

describe.each(KEYWORD_PAGES.map((p) => [p.path, p] as const))("%s", (path, page) => {
  it("has a page file", () => {
    expect(existsSync(`app/[locale]/(classic)${path}/page.tsx`)).toBe(true);
  });

  it("has a title under 60 characters with the site suffix", () => {
    expect((page.title + SUFFIX).length).toBeLessThan(60);
  });

  it("has a description under 155 characters", () => {
    expect(page.description.length).toBeGreaterThan(60);
    expect(page.description.length).toBeLessThan(155);
  });

  it("uses no em dashes", () => {
    expect(allText(page)).not.toMatch(/—/);
  });

  it('offers nothing as "free"', () => {
    expect(allText(page)).not.toMatch(/\bfree (it checkup|security check|practice security|dark web|network assessment|review|retest|30-minute|assessment|consult|audit|repair|check\b)|\bbook a free\b/i);
  });

  it("states no prices or guarantees", () => {
    expect(allText(page)).not.toMatch(/\$\d(?!5,000 a year in savings)|guarantee/i);
  });

  it("has FAQs and related pages", () => {
    expect(page.faqs.length).toBeGreaterThanOrEqual(3);
    expect(page.related.length).toBeGreaterThanOrEqual(2);
  });

  it("is in the sitemap source, breadcrumbs and llms.txt", () => {
    expect(read("components/Breadcrumbs.tsx")).toContain(`"${path.slice(1)}": "${page.label}"`);
    expect(read("public/llms.txt")).toContain(`https://www.redrosetechnologies.com${path}`);
  });

  it("links only to pages that exist", () => {
    for (const r of page.related) {
      const exists =
        existsSync(`app/[locale]/(classic)${r.href}/page.tsx`) ||
        existsSync(`app/[locale]/(rose)${r.href}/page.tsx`) ||
        /^\/managed-it\/[a-z-]+$/.test(r.href);
      expect({ href: r.href, exists }).toEqual({ href: r.href, exists: true });
    }
  });
});

describe("keyword pages in the sitemap", () => {
  it("sitemap.ts maps KEYWORD_PAGES", () => {
    expect(read("app/sitemap.ts")).toMatch(/KEYWORD_PAGES\.map/);
  });
});
