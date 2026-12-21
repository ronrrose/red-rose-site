import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";

/**
 * Site audit of 2026-12-14 (Ron approved the fixes the same day).
 *
 * Rose's corner widget covered the end of hero paragraphs on about 30 pages at 390x844, and the consent
 * checkbox and Run button on /complimentary-security-check. On the small-Rose screens she now waits until the
 * first screen has scrolled away (or the end of a page too short to scroll that far), and on every screen she
 * steps aside while her corner is over a form. The redesigned pages carry the dock inline (content/rose, ported
 * from the mockup) and the classic pages load public/assets/site/rose-dock.js: every copy holds the same rule.
 *
 * On laptops her greeting opened over the body text of the long reading pages; there she now stays closed
 * until tapped. Headings no longer hyphenate ("complimen-tary" on /managed-it), and the client quote on
 * /managed-it ends clearly before the list under it on a phone. The browser checks are in tests/e2e/rose-dock.spec.ts.
 */

const read = (f: string) => readFileSync(f, "utf8");
const squash = (s: string) => s.replace(/\s+/g, " ").trim();
const COPIES: Record<string, string> = {
  ...Object.fromEntries(readdirSync("content/rose").filter((f) => f.endsWith(".html")).map((f) => [f, read(`content/rose/${f}`)])),
  classic: read("public/assets/site/rose-dock.js"),
};

/** The placement rule, from its comment to the line that watches the page's size. */
function placement(src: string): string | null {
  const start = src.indexOf("// Where Rose may sit");
  const endMark = "new ResizeObserver(queue).observe(document.body);";
  const end = src.indexOf(endMark, start);
  return start < 0 || end < 0 ? null : squash(src.slice(start, end + endMark.length));
}

describe("where Rose may sit (site audit, 2026-12-14)", () => {
  it("is the same rule in every copy of the dock: the six redesigned pages and the classic script", () => {
    expect(Object.keys(COPIES).length).toBe(7);
    const rules = Object.entries(COPIES).map(([name, src]) => ({ name, rule: placement(src) }));
    for (const r of rules) expect({ name: r.name, found: r.rule !== null }).toEqual({ name: r.name, found: true });
    for (const r of rules) expect({ name: r.name, same: r.rule === rules[0].rule }).toEqual({ name: r.name, same: true });
  });

  it("uses the phone line the dock's own CSS draws the small Rose at", () => {
    for (const [name, src] of Object.entries(COPIES)) {
      expect({
        name,
        css: /@media\s*\(max-width:\s*1023px\),\s*\(pointer:\s*coarse\)\s*\{\s*\.rose-dock\s*\{/.test(src),
        js: src.includes("matchMedia('(max-width: 1023px), (pointer: coarse)')"),
      }).toEqual({ name, css: true, js: true });
    }
  });

  it("waits for the first screen to scroll away on a phone, and steps aside over any form", () => {
    const rule = placement(COPIES.classic) ?? "";
    expect(rule).toContain("scrollY >= Math.min(innerHeight, document.documentElement.scrollHeight - innerHeight - 2)");
    expect(rule).toContain("Array.from(document.forms).some(");
    expect(rule).toContain("!overForm()");
  });

  it("never switches her on except through that rule", () => {
    for (const [name, src] of Object.entries(COPIES)) {
      expect({ name, direct: /classList\.(add|toggle)\('is-on'(?!, on\))/.test(src) }).toEqual({ name, direct: false });
      expect({ name, viaRule: src.includes("ready = true; place();") || src.includes("ready = !e.isIntersecting; place();") || src.includes("ready = ![...inView.values()].some(Boolean); place();") /* home: hero and Rose both out of view (2026-12-21) */ }).toEqual({ name, viaRule: true });
    }
  });

  it("keeps her phone sizes from PR #70 (56px disc)", () => {
    for (const [name, src] of Object.entries(COPIES)) {
      expect({ name, disc: src.replace(/\s+/g, "").includes(".rose-dock__me::before{width:56px;height:56px") }).toEqual({ name, disc: true });
    }
  });
});

describe("her greeting stays closed on the long reading pages (site audit, 2026-12-14)", () => {
  const src = COPIES.classic;
  const m = src.match(/var reading = \/(.+)\/\.test\(location\.pathname\);/);
  const reading = m ? new RegExp(m[1]) : null;

  it("knows the reading pages: privacy, terms, accessibility, the resources articles and /brand", () => {
    expect(reading).not.toBeNull();
    for (const p of ["/privacy", "/terms", "/accessibility", "/brand", "/brand/", "/resources/ai-automations-dental", "/resources/smb-cybersecurity-checklist", "/en/privacy"]) {
      expect({ p, reading: reading!.test(p) }).toEqual({ p, reading: true });
    }
    for (const p of ["/", "/about", "/contact", "/resources", "/security-reviews", "/privacy-policy", "/managed-it/sarasota"]) {
      expect({ p, reading: reading!.test(p) }).toEqual({ p, reading: false });
    }
  });

  it("skips the greeting there, and only the greeting: she still opens when tapped", () => {
    expect(src).toContain("if (reading || !dock.classList.contains('is-on')) return;");
    expect(src).toMatch(/me\.addEventListener\('click', function \(\) \{\s*if \(say\.hidden \|\| da\.hidden\) show\(/);
  });

  it("never greets on her own on the redesigned reading pages (accessibility, credits and /work)", () => {
    for (const f of ["accessibility.html", "credits.html"]) {
      const src = COPIES[f];
      // her one line is the answer to a tap; nothing watches the sections for her to speak
      expect({ f, lines: src.match(/show\(\s*['"]/g)?.length ?? 0, onTap: src.includes("me.addEventListener('click', () => say.hidden ? show('"), watches: src.includes("data-rose-say") })
        .toEqual({ f, lines: 1, onTap: true, watches: false });
    }
  });
});

describe("headings never break a word with a hyphen (site audit, 2026-12-14)", () => {
  // Chrome split "complimentary" in the /managed-it closing heading: "complimen-tary" at 1440, "compli-mentary" at 390.
  const headingRule = (css: string) => css.match(/h1, h2, h3, h4 \{[^}]*\}/)?.[0] ?? "";
  for (const f of ["public/assets/system.css", "public/assets/rose-kit.css"]) {
    it(`${f}: headings set hyphens: manual, and nothing in the kit turns hyphens on`, () => {
      const css = read(f);
      expect(headingRule(css)).toMatch(/(^|[\s;{])hyphens: manual;/);
      expect(css).not.toMatch(/hyphens:\s*auto/);
    });
  }
});

describe("the client quote on /managed-it ends before the list under it (site audit, 2026-12-14)", () => {
  it("puts a full step of the kit's spacing between them once they stack, under 1024px", () => {
    expect(squash(read("content/rose/managed-it.html"))).toContain("@media (max-width: 1023px) { #fit > .wrap.grid { row-gap: var(--s-8); } }");
  });
});
