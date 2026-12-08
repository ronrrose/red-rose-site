import { describe, expect, it } from "vitest";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { REDESIGN_PATHS, faqSchema, faqsFromHtml, withSiteKeys } from "@/lib/rose-page";

/**
 * The redesigned pages (app/[locale]/(rose)) serve the approved mockup's markup
 * from content/rose. These checks hold Ron's copy rules and the wiring the
 * port depends on.
 */

const PAGES = { home: "content/rose/home.html", shield: "content/rose/managed-it.html", credits: "content/rose/credits.html" };
const read = (f: string) => readFileSync(f, "utf8");
const home = read(PAGES.home);
const shield = read(PAGES.shield);
const credits = read(PAGES.credits);

const PORT_FILES = [
  ...Object.values(PAGES),
  "lib/rose-page.ts",
  "components/rose/RosePage.tsx",
  "components/rose/HardNavToRedesign.tsx",
  "components/rose/ReloadIfSoftNavigated.tsx",
  "app/[locale]/(rose)/layout.tsx",
  "app/[locale]/(rose)/page.tsx",
  "app/[locale]/(rose)/managed-it/page.tsx",
  "app/[locale]/(rose)/credits/page.tsx",
  "public/assets/site/checkup-form.js",
];

describe("redesigned pages: copy rules", () => {
  it("has no em dashes", () => {
    for (const f of PORT_FILES) expect({ f, emDash: /—|&mdash;|\\u2014/.test(read(f)) }).toEqual({ f, emDash: false });
  });

  it("publishes no prices (the only dollar figure is the client's own savings quote on the home page)", () => {
    expect(shield.match(/\$\s?\d/g)).toBeNull();
    expect(credits.match(/\$\s?\d/g)).toBeNull();
    expect(Array.from(new Set(home.match(/\$[\d,]+/g)))).toEqual(["$75,000"]);
    expect(shield).toContain("Priced after a free IT checkup");
  });

  it("labels Rose as AI-generated wherever she appears", () => {
    expect(home).toMatch(/AI-generated/);
    expect(shield).toMatch(/AI-generated/);
  });

  it("never calls Red Rose certified, accredited or a partner of Anthropic", () => {
    for (const f of Object.values(PAGES)) {
      expect({ f, bad: /anthropic[^.\n]{0,40}(certif|accredit|partner)|(certif|accredit)[^.\n]{0,40}anthropic/i.test(read(f)) }).toEqual({ f, bad: false });
    }
  });

  it("loads nothing from another origin (the CSP allows fonts and scripts from this site only)", () => {
    for (const f of Object.values(PAGES)) {
      const external = read(f).match(/(?:src|srcset|poster)="https?:\/\/[^"]+"/g);
      expect({ f, external }).toEqual({ f, external: null });
    }
  });
});

describe("redesigned pages: wiring", () => {
  it("links only to pages that exist", () => {
    const routes = new Set(REDESIGN_PATHS);
    for (const d of readdirSync("app/[locale]/(classic)")) {
      if (existsSync(`app/[locale]/(classic)/${d}/page.tsx`)) routes.add(`/${d}`);
    }
    for (const f of Object.values(PAGES)) {
      for (const [, path] of Array.from(read(f).matchAll(/href="(\/[^"#?]*)/g))) {
        expect({ f, path, exists: routes.has(path) }).toEqual({ f, path, exists: true });
      }
    }
  });

  it("serves every local asset the markup names", () => {
    for (const f of Object.values(PAGES)) {
      for (const [, path] of Array.from(read(f).matchAll(/["'(,]\s*(\/(?:assets|img|rose)\/[^"'\s?,)]+)/g))) {
        // "/rose/walk/w" is the prefix Rose's scroll stage builds frame names from (checked below)
        if (!/\.\w+$/.test(path)) continue;
        expect({ f, path, exists: existsSync(`public${path}`) }).toEqual({ f, path, exists: true });
      }
    }
  });

  it("has every walk frame the scroll stage indexes", () => {
    const frames = (JSON.parse(read("public/rose/walk/w.json")) as { f: unknown[] }).f.length;
    const files = readdirSync("public/rose/walk").filter((n) => /^w\d{3}\.avif$/.test(n));
    expect(files).toHaveLength(frames);
    expect(home).toMatch(/'\/rose\/walk\/w' \+/);
  });

  it("posts the checkup form fields the contact API reads", () => {
    for (const html of [home, shield]) {
      const form = html.match(/<form[^>]*data-checkup-form[\s\S]*?<\/form>/)?.[0] ?? "";
      expect(form).toContain('action="/api/contact"');
      expect(form).toContain('data-recaptcha-key="__RECAPTCHA_SITE_KEY__"');
      const names = Array.from(form.matchAll(/name="([^"]+)"/g), (m) => m[1]);
      expect(names).toEqual(["firstName", "lastName", "email", "phone", "practice", "message", "website"]);
    }
    expect(credits).not.toContain("<form");
  });

  it("fills the reCAPTCHA site key and strips anything that is not a key character", () => {
    expect(withSiteKeys('data-recaptcha-key="__RECAPTCHA_SITE_KEY__"', "6Lc_abc-123")).toBe('data-recaptcha-key="6Lc_abc-123"');
    expect(withSiteKeys('k="__RECAPTCHA_SITE_KEY__"', '"><script>')).toBe('k="script"');
    expect(withSiteKeys('k="__RECAPTCHA_SITE_KEY__"', "")).toBe('k=""');
  });
});

describe("redesigned pages: FAQ schema", () => {
  it("reads the visible questions and answers", () => {
    const homeFaqs = faqsFromHtml(home);
    expect(homeFaqs.map((f) => f.question)).toEqual([
      "Do I need a Business Associate Agreement (BAA)?",
      "What is HIPAA compliance for dental practices?",
      "What dental practice management software do you support?",
      "Can you help with Windows 10 end-of-life migration?",
    ]);
    expect(faqsFromHtml(shield)).toHaveLength(6);
    for (const f of [...homeFaqs, ...faqsFromHtml(shield)]) {
      expect(f.answer.length).toBeGreaterThan(20);
      expect(f.answer).not.toMatch(/[<>]/);
    }
  });

  it("builds a FAQPage", () => {
    const schema = faqSchema([{ question: "Q?", answer: "A & B." }]);
    expect(schema).toEqual({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: [{ "@type": "Question", name: "Q?", acceptedAnswer: { "@type": "Answer", text: "A & B." } }],
    });
    expect(faqsFromHtml('<div class="faq__item"><h3>Q &amp; A?</h3><p>Yes, <a href="/x">see</a>.</p></div>')).toEqual([
      { question: "Q & A?", answer: "Yes, see." },
    ]);
  });
});

describe("redesigned pages: the kit stylesheet bundle", () => {
  it("public/assets/rose-kit.css is current (rerun node scripts/build-rose-css.mjs after a kit CSS change)", async () => {
    const { bundle } = await import("../scripts/build-rose-css.mjs");
    expect(read("public/assets/rose-kit.css")).toBe(bundle((f: string) => read(`public/assets/${f}`)));
  });
});
