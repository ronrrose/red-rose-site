import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { REDESIGN_PATHS } from "@/lib/rose-page";
import sitemap from "@/app/sitemap";

/**
 * The accessibility statement at /accessibility (Rose Standard: every site has
 * one, dated, with a way to report a barrier) and the footer links to it.
 * The page is ported from the brand kit mockup like the other redesigned pages.
 */

const read = (p: string) => readFileSync(p, "utf8");
const statement = read("content/rose/accessibility.html");
const text = statement.replace(/<style>[\s\S]*?<\/style>/, "").replace(/<script>[\s\S]*?<\/script>/g, "").replace(/<[^>]+>/g, " ");
const block = (html: string, tag: string) => html.slice(html.indexOf(`<${tag}`), html.indexOf(`</${tag}>`) + tag.length + 3);

describe("accessibility statement", () => {
  it("names the standard, is dated and gives a phone number and email for reporting a barrier", () => {
    expect(statement).toContain('<h1 id="statement-h">Accessibility statement</h1>');
    expect(text).toMatch(/WCAG\)? 2\.2 at level AA/);
    expect(text).toMatch(/Last reviewed (January|February|March|April|May|June|July|August|September|October|November|December) \d{1,2}, 20\d\d/);
    expect(statement).toContain('href="tel:+19412064709"');
    expect(statement).toContain('href="mailto:info@redrosetechnologies.com"');
    expect(text).toContain("Tell us about a barrier");
  });

  it("follows the copy rules: no em dashes, Rose labelled as AI-generated, no app that is not live yet", () => {
    expect(statement).not.toMatch(/—/);
    expect(text).toContain("AI-generated host");
    expect(statement).not.toContain("studio.redrosetechnologies.com");
    expect(text).not.toMatch(/\$\s?\d/);
  });

  it("uses the same menu and footer as the credits page", () => {
    const credits = read("content/rose/credits.html");
    expect(block(statement, "header")).toBe(block(credits, "header"));
    expect(block(statement, "footer")).toBe(block(credits, "footer"));
  });

  it("is a redesigned page with a route and a sitemap entry", () => {
    expect(REDESIGN_PATHS).toContain("/accessibility");
    expect(existsSync("app/[locale]/(rose)/accessibility/page.tsx")).toBe(true);
    expect(sitemap().map((e) => e.url)).toContain("https://www.redrosetechnologies.com/accessibility");
    expect(read("public/llms.txt")).toContain("https://www.redrosetechnologies.com/accessibility");
  });
});

describe("footer links to the statement", () => {
  for (const page of ["home", "managed-it", "studio", "labs", "credits", "accessibility"]) {
    it(`on the redesigned ${page} page`, () => {
      expect(block(read(`content/rose/${page}.html`), "footer")).toContain('<a href="/accessibility">Accessibility</a>');
    });
  }
  it("on every classic page", () => {
    expect(read("components/Footer.tsx")).toContain('href="/accessibility"');
  });
});
