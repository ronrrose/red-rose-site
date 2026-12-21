import { describe, expect, it } from "vitest";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { REDESIGN_PATHS, faqSchema, faqsFromHtml, withSiteKeys } from "@/lib/rose-page";

/**
 * The redesigned pages (app/[locale]/(rose)) serve the approved mockup's markup
 * from content/rose. These checks hold Ron's copy rules and the wiring the
 * port depends on.
 */

const PAGES = { home: "content/rose/home.html", shield: "content/rose/managed-it.html", studio: "content/rose/studio.html", labs: "content/rose/labs.html", credits: "content/rose/credits.html" };
const read = (f: string) => readFileSync(f, "utf8");
const home = read(PAGES.home);
const shield = read(PAGES.shield);
const studio = read(PAGES.studio);
const credits = read(PAGES.credits);
const labs = read(PAGES.labs);

/** The coded items of an AVIF (a grid of tiles lists "grid" and several "av01"; Chrome failed to decode those). */
function avifItems(b: Buffer): { items: string[]; ispe: boolean; av1C: boolean } {
  const boxes = (start: number, end: number) => {
    const out: { type: string; body: number; end: number }[] = [];
    for (let o = start; o + 8 <= end; ) {
      let size = b.readUInt32BE(o), hdr = 8;
      if (size === 1) { size = Number(b.readBigUInt64BE(o + 8)); hdr = 16; } else if (size === 0) size = end - o;
      out.push({ type: b.toString("latin1", o + 4, o + 8), body: o + hdr, end: o + size });
      o += size;
    }
    return out;
  };
  const items: string[] = []; let ispe = false, av1C = false;
  const meta = boxes(0, b.length).find((x) => x.type === "meta");
  if (!meta) return { items, ispe, av1C };
  for (const box of boxes(meta.body + 4, meta.end)) {
    if (box.type === "iinf") {
      const v = b[box.body];
      for (const e of boxes(box.body + (v === 0 ? 6 : 8), box.end)) {
        const ver = b[e.body], at = e.body + 4 + (ver < 3 ? 2 : 4) + 2;
        items.push(b.toString("latin1", at, at + 4));
      }
    }
    if (box.type === "iprp") for (const ipco of boxes(box.body, box.end).filter((x) => x.type === "ipco"))
      for (const prop of boxes(ipco.body, ipco.end)) { if (prop.type === "ispe") ispe = true; if (prop.type === "av1C") av1C = true; }
  }
  return { items, ispe, av1C };
}

const PORT_FILES = [
  ...Object.values(PAGES),
  "lib/rose-page.ts",
  "components/rose/RosePage.tsx",
  "components/rose/HardNavToRedesign.tsx",
  "components/rose/ReloadIfSoftNavigated.tsx",
  "app/[locale]/(rose)/layout.tsx",
  "app/[locale]/(rose)/page.tsx",
  "app/[locale]/(rose)/managed-it/page.tsx",
  "app/[locale]/(rose)/studio/page.tsx",
  "app/[locale]/(rose)/ai-clinics/page.tsx",
  "app/[locale]/(rose)/credits/page.tsx",
  "public/assets/site/checkup-form.js",
];

describe("redesigned pages: copy rules", () => {
  it("has no em dashes", () => {
    for (const f of PORT_FILES) expect({ f, emDash: /—|&mdash;|\\u2014/.test(read(f)) }).toEqual({ f, emDash: false });
  });

  it("shows no prices (Ron took the Shield price down 2026-12-11), only the client's own savings quote on the home page", () => {
    expect(shield.match(/\$\s?\d/g)).toBeNull();
    expect(shield).not.toMatch(/per user, per month/);
    expect(shield).toContain("Custom quote");
    expect(studio.match(/\$\s?\d/g)).toBeNull();
    expect(credits.match(/\$\s?\d/g)).toBeNull();
    // The savings estimator's own output is the only dollar figure on Labs, and it is worked out from the visitor's inputs.
    expect(labs.replace(/<span class="calc__num" data-calc-dollars>[^<]*<\/span>/, "").match(/\$\s?\d/g)).toBeNull();
    expect(Array.from(new Set(home.match(/\$[\d,]+/g)))).toEqual(["$75,000"]);
    expect(shield.match(/Priced after a complimentary IT checkup/g)?.length).toBe(3); // nav, Essentials, Professional
  });

  it("labels Rose as AI-generated wherever she appears", () => {
    expect(home).toMatch(/AI-generated/);
    expect(shield).toMatch(/AI-generated/);
    expect(studio).toMatch(/AI-generated/);
    expect(labs).toMatch(/AI-generated/);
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
        // a link to a document the site serves (a PDF in public/) is a file, not a page
        if (/\.\w+$/.test(path) && existsSync(`public${path}`)) continue;
        expect({ f, path, exists: routes.has(path) }).toEqual({ f, path, exists: true });
      }
    }
  });

  it("links the sample care report from /studio, as a tagged PDF screen readers can follow (Ron, 2026-12-14)", () => {
    const href = "/work/red-rose-studio-care-report-sample-2026-12.pdf";
    expect(studio).toContain(`<a class="link" href="${href}">See a sample care report (PDF)</a>`);
    const pdf = readFileSync(`public${href}`).toString("latin1");
    for (const key of ["/StructTreeRoot", "/MarkInfo", "/Lang"]) expect({ key, found: pdf.includes(key) }).toEqual({ key, found: true });
  });

  it("serves every local asset the markup names", () => {
    for (const f of Object.values(PAGES)) {
      for (const [, path] of Array.from(read(f).matchAll(/["'(,]\s*(\/(?:assets|img|rose|work)\/[^"'\s?,)]+)/g))) {
        if (!/\.\w+$/.test(path)) continue;
        expect({ f, path, exists: existsSync(`public${path}`) }).toEqual({ f, path, exists: true });
      }
    }
  });

  it("keeps one Rose tour, in the three-teams section, with the hero leading on the threat (Ron, 2026-12-21)", () => {
    expect(home).not.toMatch(/id="meet"|rose-stage|\/rose\/walk\//);
    const section = (start: string) => home.slice(home.indexOf(start), home.indexOf("</section>", home.indexOf(start)));
    const hero = section('<section class="hero');
    expect(hero).not.toContain("data-rose");
    expect(hero).toContain("hero-stats");
    const doors = section('id="doors"');
    expect(doors).toMatch(/<button[^>]*data-rose-play[^>]*>Play the 28-second tour<\/button>/);
    expect(doors).toMatch(/rose\/rose-house\.vtt/);
    expect(home.match(/data-rose[ >]/g)?.length).toBe(1);
    expect(home.match(/Play the 28-second tour/g)?.length).toBe(1);
  });

  it("names no Wikimedia photographs: every photo is free to use without a credit line", () => {
    for (const f of Object.values(PAGES)) expect({ f, wikimedia: /wikimedia|commons\.wiki/i.test(read(f)) }).toEqual({ f, wikimedia: false });
    expect(credits).toMatch(/Unsplash License/);
  });

  it("serves every photograph as a single-image AVIF with a JPEG beside it", () => {
    const photos = new Set<string>();
    for (const f of Object.values(PAGES)) for (const [, p] of Array.from(read(f).matchAll(/\/assets\/img\/(photo-[\w-]+)\.avif/g))) photos.add(p);
    expect(photos.size).toBeGreaterThan(0);
    for (const p of Array.from(photos)) {
      expect({ p, jpeg: existsSync(`public/assets/img/${p}.jpg`) }).toEqual({ p, jpeg: true });
      expect({ p, ...avifItems(readFileSync(`public/assets/img/${p}.avif`)) }).toEqual({ p, items: ["av01"], ispe: true, av1C: true });
    }
  });

  it("shows no Ava chat bubble on the classic pages (Rose is the only host)", () => {
    expect(read("app/[locale]/(classic)/layout.tsx")).not.toMatch(/ChatWidget/);
  });

  it("posts the checkup form fields the contact API reads", () => {
    const expected: [string, string[]][] = [
      // the homepage: three one-tap questions, then name and email (Ron, 2026-12-21)
      [home, ["practiceType", "computers", "worry", "firstName", "lastName", "email", "phone", "practice", "website"]],
      [shield, ["firstName", "lastName", "email", "phone", "practice", "message", "website"]],
      [studio, ["firstName", "lastName", "email", "phone", "practice", "message", "website"]],
    ];
    for (const [html, want] of expected) {
      const form = html.match(/<form[^>]*data-checkup-form[\s\S]*?<\/form>/)?.[0] ?? "";
      expect(form).toContain('action="/api/contact"');
      expect(form).toContain('data-recaptcha-key="__RECAPTCHA_SITE_KEY__"');
      const names = Array.from(form.matchAll(/name="([^"]+)"/g), (m) => m[1]).filter((n, i, all) => all.indexOf(n) === i);
      expect(names).toEqual(want);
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

describe("the Studio door page", () => {
  it("is linked from the homepage door row, the Services menu and every footer", () => {
    expect(home).toMatch(/<a class="rows__name link" href="\/studio">Red Rose Studio<\/a>/);
    for (const html of [home, shield, studio, credits]) {
      expect(html).toContain('<a href="/studio"');
      expect(html).toContain('<li><a href="/studio">Websites and marketing</a></li>');
    }
  });

  it("shows only Ron's own brands as proof (client sites wait for each client's yes)", () => {
    const work = studio.slice(studio.indexOf('id="work"'), studio.indexOf("</section>", studio.indexOf('id="work"')));
    const names = Array.from(work.matchAll(/<h3>([^<]+)<\/h3>/g), (m) => m[1]);
    expect(names).toEqual(["Red Rose Technologies", "Rise Grow Own", "CIY Capital"]);
    for (const client of ["GS Fitness", "Occupational Medical", "Enovi", "Accredited Tax"]) expect(studio).not.toContain(client);
  });

  it("labels Rose in the film and the AI-generated footage on the CIY Capital site", () => {
    expect(studio).toContain("Rose, the host, is AI-generated.");
    expect(studio).toContain("The background video on this site is AI-generated.");
  });

  it("keeps the film silent, unloaded until asked for, and served from this site", () => {
    const video = studio.match(/<video[^>]*>/)?.[0] ?? "";
    expect(video).toMatch(/\bmuted\b/);
    expect(video).toContain('preload="none"');
    expect(video).toContain('poster="/work/');
    expect(studio).toMatch(/<source src="\/work\/[^"]+\.mp4" type="video\/mp4">/);
  });

  it("reads its FAQ for the schema", () => {
    expect(faqsFromHtml(studio).map((f) => f.question)).toEqual([
      "How much does a website cost?",
      "Can you fix our Google listing?",
      "Will my website be accessible?",
      "Do you host the website?",
      "Does your BAA cover the website?",
      "Do you only build for healthcare?",
    ]);
  });
});

describe("Rose's film on every browser", () => {
  // The page's own choice, run against real browser identities. WebKit drew the VP9 film's dark backdrop as a box
  // (2026-12-09), so every iPhone, iPad and Mac Safari gets HEVC. iPhone and iPad then drew the straight-alpha HEVC
  // film as premultiplied, which washed the stage light out to a white box, so they get the premultiplied film.
  const webkitExpr = home.match(/const webkit = ([^;]+);/)?.[1] ?? "";
  const iosExpr = home.match(/const ios = ([^;]+);/)?.[1] ?? "";
  const srcExpr = home.match(/const SRC = ([^;]+);/)?.[1] ?? "";
  type Nav = { vendor: string; userAgent: string; maxTouchPoints: number };
  const pick = (navigator: Nav) =>
    new Function("navigator", `const webkit = ${webkitExpr}; const ios = ${iosExpr}; return ${srcExpr};`)(navigator) as string;
  const iphone = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148";
  const mac = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15";
  const IOS = /\/rose\/rose-cutout-hevc-ios\.mp4\?v=\d+$/, MAC = /\/rose\/rose-cutout-hevc\.mp4\?v=\d+$/, VP9 = /\/rose\/rose-cutout\.webm\?v=\d+$/;
  const cases: [string, Nav, RegExp][] = [
    ["Mail or Gmail in-app browser on iPhone (no Safari token)", { vendor: "Apple Computer, Inc.", userAgent: iphone, maxTouchPoints: 5 }, IOS],
    ["Safari on iPhone", { vendor: "Apple Computer, Inc.", userAgent: `${iphone} Version/18.1 Safari/604.1`, maxTouchPoints: 5 }, IOS],
    ["Chrome on iPhone", { vendor: "Apple Computer, Inc.", userAgent: `${iphone.replace("Mobile/", "CriOS/131.0 Mobile/")} Safari/604.1`, maxTouchPoints: 5 }, IOS],
    ["iPad in desktop mode", { vendor: "Apple Computer, Inc.", userAgent: mac, maxTouchPoints: 5 }, IOS],
    // some iPhone browsers send another platform's name; the engine (Apple) and the touch screen still give them away
    ["iPhone browser that sends a Windows Chrome name", { vendor: "Apple Computer, Inc.", userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36", maxTouchPoints: 5 }, IOS],
    ["iPhone browser that sends an Android name", { vendor: "Apple Computer, Inc.", userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36", maxTouchPoints: 5 }, IOS],
    ["Safari on the Mac", { vendor: "Apple Computer, Inc.", userAgent: mac, maxTouchPoints: 0 }, MAC],
    ["Chrome on the Mac", { vendor: "Google Inc.", userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36", maxTouchPoints: 0 }, VP9],
    ["Firefox on Windows", { vendor: "", userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0", maxTouchPoints: 0 }, VP9],
    ["Chrome on Android", { vendor: "Google Inc.", userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36", maxTouchPoints: 5 }, VP9],
  ];
  for (const [name, nav, film] of cases) {
    it(`${name}: ${film === IOS ? "iPhone HEVC" : film === MAC ? "Mac HEVC" : "VP9"} film`, () => expect(pick(nav)).toMatch(film));
  }

  it("keeps the browser's own caption bar off, since her card shows each line", () => {
    expect(home).not.toMatch(/<track[^>]*\bdefault\b/);
    expect(home).toMatch(/::-webkit-media-text-track-container \{ display: none !important; \}/);
  });
});

describe("a deploy reaches phones on their next visit", () => {
  // 2026-12-09: Ron's iPhone still showed the white box and caption bar hours after the fix went live. vercel.json let
  // browsers keep a page for an hour and then show it stale for a day. #69 moved that to s-maxage, but the live site then
  // sent `public, s-maxage=3600, stale-while-revalidate=86400` straight to browsers (seen 14:24 ET), and a browser may
  // show the old copy once while it fetches the new one. So browsers get max-age=0, must-revalidate (a quick "not
  // changed" when nothing has), and only Vercel's CDN, whose copy is replaced on every deploy, keeps pages for an hour.
  const v = JSON.parse(read("vercel.json")) as { headers: Array<{ source: string; headers: Array<{ key: string; value: string }> }> };
  const pick = (key: string) => v.headers.flatMap((h) => h.headers.filter((x) => x.key.toLowerCase() === key).map((x) => ({ source: h.source, value: x.value })));
  const covers = (source: string, path: string) => new RegExp(`^${source}$`).test(path);
  const browser = pick("cache-control");
  it("makes a browser check for a new page or site file on every visit", () => {
    expect(browser.length).toBeGreaterThan(0);
    for (const c of browser) {
      const keepsOld = /(^|[\s,])max-age=[1-9]|stale-while-revalidate|s-maxage|immutable/.test(c.value);
      expect({ source: c.source, keepsOld }).toEqual({ source: c.source, keepsOld: false });
    }
    expect(browser.find((c) => covers(c.source, "/"))?.value).toBe("public, max-age=0, must-revalidate");
  });
  it("still lets Vercel's CDN, and only Vercel's, cache the homepage", () => {
    expect(pick("vercel-cdn-cache-control").find((c) => covers(c.source, "/"))?.value).toMatch(/(^|[\s,])max-age=[1-9]\d*/);
  });
});

describe("no accessibility overlay, and Rose on every page", () => {
  // Ron, 2026-12-12: the accessibility button (an overlay widget) is gone from every page. The Rose Standard
  // rules overlays out: the pages themselves meet WCAG 2.2 AA, and the statement at /accessibility says how.
  const roseLayout = read("app/[locale]/(rose)/layout.tsx");
  const classicLayout = read("app/[locale]/(classic)/layout.tsx");
  const dock = read("public/assets/site/rose-dock.js");

  it("loads no overlay widget on either layout", () => {
    expect(roseLayout).not.toContain("a11y.js");
    expect(classicLayout).not.toContain("AccessibilityWidget");
    expect(existsSync("public/assets/site/a11y.js")).toBe(false);
    expect(existsSync("components/AccessibilityWidget.tsx")).toBe(false);
  });
  it("keeps Rose on the classic pages", () => expect(classicLayout).toContain('src="/assets/site/rose-dock.js"'));
  it("labels Rose as AI-generated on the classic pages", () => expect(dock).toContain("Rose, AI-generated host"));
});

describe("Rose's corner bubble is smaller on phones (Ron, 2026-12-09)", () => {
  // the redesigned pages and the classic pages' script each carry a copy of her phone rules; both must match.
  // 56px still clears the 44px tap target.
  const squash = (s: string) => s.replace(/\s+/g, "").replace(/;}/g, "}");
  const files = { ...PAGES, classic: "public/assets/site/rose-dock.js" };
  it("draws her disc 56px wide under 640px, with the close button on its edge, on every page", () => {
    for (const [name, f] of Object.entries(files)) {
      const css = squash(read(f));
      expect({
        name,
        me: css.includes(".rose-dock__me{width:56px;height:82px}"),
        disc: css.includes(".rose-dock__me::before{width:56px;height:56px}"),
        masks: (css.match(/circle28pxat50%calc\(100%-28px\)/g) ?? []).length,
        close: css.includes(".rose-dock__close{top:auto;bottom:36px;right:-8px}"),
      }).toEqual({ name, me: true, disc: true, masks: 2, close: true });
    }
  });
});

describe("Rose on an open iPhone Duo, tablets and touch screens (Ron, 2026-12-10)", () => {
  // An open Duo is 669px wide, past the old 640px phone line: she was full size there and her
  // lines popped up over the headings as Ron scrolled ("words overlapping each other").
  const squash = (s: string) => s.replace(/\s+/g, "");
  const files = { ...PAGES, classic: "public/assets/site/rose-dock.js" };
  const DESK = "matchMedia('(min-width: 1024px) and (hover: hover) and (pointer: fine)').matches";
  it("draws the small corner Rose under 1024px and on every touch screen, on every page", () => {
    for (const [name, f] of Object.entries(files)) {
      const css = squash(read(f));
      expect({ name, small: css.includes("@media(max-width:1023px),(pointer:coarse){.rose-dock{right:16px;") }).toEqual({ name, small: true });
    }
  });
  it("speaks on her own only on a desktop-size screen with a mouse", () => {
    for (const [name, f] of Object.entries(files)) {
      const src = read(f);
      // the credits page has no lines for her to say
      expect({ name, desk: src.includes(DESK), phoneOnly: src.includes("matchMedia('(max-width: 639px)').matches") })
        .toEqual({ name, desk: name !== "credits", phoneOnly: false });
    }
  });
});

describe("The first section on a short tablet-width screen (Ron, 2026-12-10)", () => {
  // held to one screen between 640 and 1023px, its picture ran under the next heading on an open Duo
  const kit = read("public/assets/rose-kit.css").replace(/\s+/g, "");
  it("grows to hold its words and picture under 1024px", () =>
    expect(kit).toContain("@media(max-width:1023px){main>:is(.hero,.section--hero){height:auto;min-height:100vh;min-height:100svh;}"));
});

describe("The classic pages' header on a phone (Ron, 2026-12-10)", () => {
  // at 85% white the header let the heading scrolling under it show through its own words
  const css = read("app/globals.css");
  it("is close to solid in light and dark", () => {
    const alphas = (css.match(/--nav-bg:\s*rgba\([^)]*\)/g) ?? []).map((m) => Number(m.replace(/.*,\s*([\d.]+)\s*\)$/, "$1")));
    expect(alphas.length).toBe(2);
    for (const a of alphas) expect(a).toBeGreaterThanOrEqual(0.95);
  });
});

describe("Red Rose Labs (/ai-clinics), Ron's notes of 2026-12-09", () => {
  it("demos Claude first, beside ChatGPT, Gemini and Copilot", () => {
    const demos = labs.slice(labs.indexOf('id="demos"'), labs.indexOf("</section>", labs.indexOf('id="demos"')));
    const at = (n: string) => demos.indexOf(n);
    for (const n of ["Claude", "ChatGPT", "Gemini", "Copilot"]) expect({ n, found: at(n) >= 0 }).toEqual({ n, found: true });
    expect(at("Claude")).toBeLessThan(at("ChatGPT"));
  });
  it("covers the private AI, HIPAA setup for cloud AI, before and after, savings, both rollout tracks and where we work", () => {
    for (const id of ["local", "cloud", "before-after", "savings", "rollout", "faq"]) expect(labs).toContain(`id="${id}"`);
    expect(labs).toMatch(/works offline/i);
    expect(labs).toContain("Live in 14 days");
    expect(labs).toContain("About 90 days");
    for (const st of ["California", "New York", "Texas", "Florida", "Lakewood Ranch"]) expect(labs).toContain(st);
  });
  it("claims no results until Ron gives real ones, and never calls an AI tool HIPAA compliant", () => {
    expect(labs).not.toMatch(/HIPAA[- ]compliant/i);
    expect(labs).not.toMatch(/\d+\s?% (faster|less|more|of)/i);
  });
  it("keeps Rose in the corner", () => expect(labs).toContain("data-rose-dock"));
});

describe("the three door pages share one rhythm (Ron, 2026-12-09: same flow and cadence)", () => {
  it("pads every section after the hero 104/56 on a desktop and 80/40 on a phone", () => {
    for (const [name, html] of Object.entries({ shield, studio, labs })) {
      expect({ name, desk: html.includes("--padt: 104px; --padb: 56px;"), phone: html.includes("--padt: 80px; --padb: 40px;") }).toEqual({ name, desk: true, phone: true });
    }
  });
  it("lays Credits out in the page grid", () => expect(credits).toMatch(/<section class="section credits-list"[^>]*>\s*<div class="wrap">/));
});

describe("Labs 90-day targets (Ron, 2026-12-09, option A)", () => {
  it("shows the four goals, labelled as goals and not as past results", () => {
    expect(labs).toContain('id="targets"');
    for (const t of ["10+ hours", "Every", "Zero", "Under 2 min"]) expect(labs).toContain(`<dd class="t-stat">${t}</dd>`);
    expect(labs).toContain("Goals, not past results.");
    expect(labs).not.toMatch(/\b(guarantee|proven|our clients saw)\b/i);
  });
});

describe("a team answers, not one man (Ron, 2026-12-10)", () => {
  const pages = { home, shield, studio, labs, credits };
  it("never says Ron alone calls back, picks up or answers", () => {
    for (const [name, html] of Object.entries(pages)) {
      const text = html.replace(/<blockquote>[\s\S]*?<\/blockquote>/g, "").replace(/"Our last IT company[^"]*"/g, "");
      expect({ name, hit: text.match(/Ron (calls you back|will call|picks up)|Call Ron|Ask Ron|About Ron|Your call goes to Ron Rose,/)?.[0] ?? null }).toEqual({ name, hit: null });
    }
  });
  it("tells every form a member from our team will reach out", () => {
    for (const [name, html] of Object.entries({ home, shield, studio, labs })) {
      expect({ name, ok: html.includes("A member from our team will reach out to you shortly") }).toEqual({ name, ok: true });
    }
  });
});

describe("the rose is the shield (Ron, 2026-12-10)", () => {
  it("marks Shield with the Red Rose crest in the hero and on the How Shield works statement", () => {
    expect(shield).toMatch(/<p class="hero__kicker"><img class="shield-crest" src="\/img\/shield-crest-h112\.png"[^>]*>Red Rose Shield, the IT and security team<\/p>/);
    expect(shield).toMatch(/<img class="shield-crest shield-crest--lg"[^>]*>\s*<\/picture>\s*<p class="t-label">How Shield works<\/p>/);
    for (const f of ["h112.png", "h224.png", "h336.png", "h112.avif", "h224.avif", "h336.avif"]) {
      expect(existsSync(`public/img/shield-crest-${f}`)).toBe(true);
    }
  });
});

describe("the word free never appears (Ron, 2026-12-12 and 2026-12-13)", () => {
  // Offers say "complimentary" (12/12). Since 12/13 there are no exceptions, idioms and web addresses
  // included: "We don't use free. Free is low cost. We're talking to executives here." Rose's line was
  // re-voiced and lip-synced on 12/12, so her captions are checked too.
  const offer = /\bfree\b/i;
  const files = [
    ...readdirSync("content/rose").map((f) => `content/rose/${f}`),
    "lib/site-config.ts", "messages/en.json", "public/llms.txt", "public/assets/site/rose-dock.js",
    "components/Footer.tsx", "components/CTABanner.tsx", "lib/security-check/offers.ts", "lib/security-check/emails.ts",
    "public/rose/rose-house.vtt", "public/rose/rose-intro.vtt",
  ];
  for (const f of files) it(`${f} offers nothing as "free"`, () => expect(read(f)).not.toMatch(offer));
});
