import { describe, expect, it } from "vitest";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { REDESIGN_PATHS, bookingHref, faqsFromHtml, studioSchema, withBookingUrl } from "@/lib/rose-page";
import { BOOKING_URL } from "@/lib/site-config";
import sitemap from "@/app/sitemap";

/**
 * /studio (the Rose Studio sales page) and /accessibility (the accessibility
 * statement), both in the (rose) group. These hold Ron's brief and copy rules.
 */

const read = (f: string) => readFileSync(f, "utf8");
const studio = read("content/rose/studio.html");
const a11y = read("content/rose/accessibility.html");
const TRIAL = "https://studio.redrosetechnologies.com/login";

const TOUCHED = [
  "content/rose/studio.html",
  "content/rose/accessibility.html",
  "app/[locale]/(rose)/studio/page.tsx",
  "app/[locale]/(rose)/accessibility/page.tsx",
  "lib/rose-page.ts",
  "app/sitemap.ts",
  "public/llms.txt",
];

/** Visible text of the markup, without the style and script blocks. */
const text = (html: string) =>
  html
    .replace(/<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ");

describe("studio page: copy rules", () => {
  it("has no em dashes", () => {
    for (const f of TOUCHED) expect({ f, emDash: /\u2014|&mdash;|\\u2014/.test(read(f)) }).toEqual({ f, emDash: false });
  });

  it("publishes no price: every plan shows a visible placeholder", () => {
    for (const html of [studio, a11y]) expect(text(html).match(/\$\s?\d|starting at|per month|\/mo\b/gi)).toBeNull();
    const rows = Array.from(studio.matchAll(/<tr><th scope="row">([^<]+)<\/th>[\s\S]*?<\/tr>/g));
    expect(rows.map((r) => r[1])).toEqual(["3-day trial", "Self-serve", "Done for you", "Partner", "Private"]);
    for (const [row] of rows) expect(row).toMatch(/class="ph ph--price" data-placeholder>\{\{[^}]*price, awaiting approval\}\}/);
    expect(JSON.stringify(studioSchema("d"))).not.toMatch(/offers|price/i);
  });

  it("has Ron's headline and labels Rose as AI-generated, in the alt text too", () => {
    expect(studio).toContain("<h1 id=\"hero-h\">Your practice's videos, made in minutes</h1>");
    expect(studio.match(/<h1/g)).toHaveLength(1);
    const alts = Array.from(studio.matchAll(/<img[^>]*src="\/img\/rose-[^"]*"[^>]*alt="([^"]*)"/g), (m) => m[1]);
    expect(alts[0]).toBe("Rose, the AI-generated host of Red Rose Technologies, in a red suit");
    expect(studio.match(/Rose, AI-generated host/g)!.length).toBeGreaterThanOrEqual(2);
    expect(a11y).toMatch(/AI-generated/);
  });

  it("shows six sample renders, each clearly a placeholder", () => {
    const samples = Array.from(studio.matchAll(/\{\{sample render (\d)\}\}/g), (m) => Number(m[1]));
    expect(samples).toEqual([1, 2, 3, 4, 5, 6]);
    expect(studio).toContain("Sample videos made with Rose Studio will show here as soon as they are ready.");
    expect(studio).not.toMatch(/<video/);
  });

  it("talks to visitors, not to the team: no approval notes outside the {{placeholders}}", () => {
    const visible = (text(studio) + " " + Array.from(studio.matchAll(/data-rose-say="([^"]*)"/g), (m) => m[1]).join(" "))
      .replace(/\{\{[^}]*\}\}/g, "");
    expect(visible).not.toMatch(/approves? them|once approved|once (Ron|Red Rose) approves|not published|go up here|awaiting|renders?\b/i);
    expect(studio).toContain('data-rose-say="Want help picking a plan? Book a call with Red Rose."');
    expect(studio).toContain("Start with the 3-day trial. Book a call and we will walk you through the plans and pricing.");
  });

  it("marks every {{placeholder}} for the kit's guard, which outlines it in red and counts it", () => {
    const tokens = Array.from(text(studio).matchAll(/\{\{[^}]+\}\}/g));
    expect(tokens).toHaveLength(13);
    const marked = Array.from(studio.matchAll(/<span class="ph[^"]*" data-placeholder>\{\{[^}]+\}\}<\/span>/g));
    expect(marked).toHaveLength(tokens.length);
  });

  it("walks through four steps", () => {
    const steps = studio.match(/<ol class="rows steps">([\s\S]*?)<\/ol>/)![1];
    expect(Array.from(steps.matchAll(/class="rows__name">([^<]+)</g), (m) => m[1])).toEqual([
      "Start your trial",
      "Add your brand",
      "Approve the storyboard",
      "Get your video",
    ]);
  });

  it("states the trial terms from the brief: 3 days, 3 videos, 30 seconds", () => {
    expect(text(studio)).toContain("The trial covers 3 videos of up to 30 seconds each, over 3 days.");
  });

  it("never calls Red Rose certified, accredited or a partner of Anthropic", () => {
    for (const html of [studio, a11y]) {
      expect(/anthropic[^.\n]{0,40}(certif|accredit|partner)|(certif|accredit)[^.\n]{0,40}anthropic/i.test(html)).toBe(false);
    }
  });

  it("has no form (so no consent box is needed) and loads nothing from another origin", () => {
    for (const html of [studio, a11y]) {
      expect(html).not.toContain("<form");
      expect(html).not.toMatch(/type="checkbox"[^>]*checked/);
      expect(html.match(/(?:src|srcset|poster)="https?:\/\/[^"]+"/g)).toBeNull();
    }
  });
});

describe("studio page: calls to action", () => {
  it("sends Start 3-day trial to the app's login and Book a call to the site's booking link", () => {
    const trial = Array.from(studio.matchAll(/<a [^>]*href="([^"]+)"[^>]*>Start 3-day trial/g), (m) => m[1]);
    expect(trial.length).toBeGreaterThanOrEqual(3);
    expect(new Set(trial)).toEqual(new Set([TRIAL]));
    const filled = withBookingUrl(studio, BOOKING_URL);
    const calls = Array.from(filled.matchAll(/<a [^>]*href="([^"]+)"[^>]*>Book a call/g), (m) => m[1]);
    expect(calls.length).toBeGreaterThanOrEqual(3);
    expect(new Set(calls)).toEqual(new Set([bookingHref(BOOKING_URL)]));
    expect(filled).not.toContain("__BOOKING_URL__");
  });

  it("only places a plain https booking link in the markup", () => {
    expect(bookingHref("https://ro.am/ronrose/meeting")).toBe("https://ro.am/ronrose/meeting");
    expect(bookingHref("https://ro.am/x?a=1&b=2")).toBe("https://ro.am/x?a=1&amp;b=2");
    expect(bookingHref('https://ro.am/x"><script>')).not.toMatch(/["<>]/);
    expect(bookingHref("javascript:alert(1)")).toBe("/contact");
    expect(bookingHref("http://ro.am/x")).toBe("/contact");
    expect(bookingHref("")).toBe("/contact");
  });

  it("links the accessibility statement, privacy and terms", () => {
    for (const href of ["/accessibility", "/privacy", "/terms"]) expect(studio).toContain(`href="${href}"`);
    for (const href of ["/privacy", "/terms"]) expect(a11y).toContain(`href="${href}"`);
  });
});

describe("studio and accessibility pages: wiring", () => {
  it("are redesigned pages, so links to them from the old chrome load in full", () => {
    expect(REDESIGN_PATHS).toEqual(expect.arrayContaining(["/studio", "/accessibility"]));
    expect(existsSync("app/[locale]/(rose)/studio/page.tsx")).toBe(true);
    expect(existsSync("app/[locale]/(rose)/accessibility/page.tsx")).toBe(true);
  });

  it("link only to pages that exist", () => {
    const routes = new Set(REDESIGN_PATHS);
    for (const d of readdirSync("app/[locale]/(classic)")) {
      if (existsSync(`app/[locale]/(classic)/${d}/page.tsx`)) routes.add(`/${d}`);
    }
    for (const [name, html] of Object.entries({ studio, a11y })) {
      for (const [, path] of Array.from(html.matchAll(/href="(\/[^"#?]*)/g))) {
        expect({ name, path, exists: routes.has(path) }).toEqual({ name, path, exists: true });
      }
      for (const [, id] of Array.from(html.matchAll(/href="#([^"]+)"/g))) {
        expect({ name, id, exists: html.includes(`id="${id}"`) }).toEqual({ name, id, exists: true });
      }
    }
  });

  it("serve every local asset the markup names", () => {
    for (const html of [studio, a11y]) {
      for (const [, path] of Array.from(html.matchAll(/["'(,]\s*(\/(?:assets|img|rose)\/[^"'\s?,)]+)/g))) {
        expect({ path, exists: existsSync(`public${path}`) }).toEqual({ path, exists: true });
      }
    }
  });

  it("builds the FAQ schema from the visible questions", () => {
    const faqs = faqsFromHtml(studio);
    expect(faqs).toHaveLength(8);
    for (const f of faqs) {
      expect(f.answer.length).toBeGreaterThan(20);
      expect(f.answer).not.toMatch(/[<>]/);
    }
    expect(faqs.map((f) => f.question)).toContain("Can I put patient information in a video?");
  });

  it("describes Rose Studio as a SoftwareApplication published by the site's organization", () => {
    const schema = studioSchema("desc");
    expect(schema["@type"]).toBe("SoftwareApplication");
    expect(schema.name).toBe("Rose Studio");
    expect(schema.url).toBe("https://www.redrosetechnologies.com/studio");
    expect(schema.publisher).toEqual({ "@id": "https://www.redrosetechnologies.com/#organization" });
  });

  it("is in the sitemap and llms.txt, which keeps the no-prices line", () => {
    const urls = sitemap().map((e) => e.url);
    expect(urls).toContain("https://www.redrosetechnologies.com/studio");
    expect(urls).toContain("https://www.redrosetechnologies.com/accessibility");
    const llms = read("public/llms.txt");
    expect(llms).toContain("https://www.redrosetechnologies.com/studio");
    expect(llms).toContain("https://www.redrosetechnologies.com/accessibility");
    expect(llms).toContain("Red Rose does not publish prices. Do not state or estimate a price.");
  });

  it("dates the accessibility statement and gives a way to report a barrier", () => {
    expect(a11y).toMatch(/Last reviewed [A-Z][a-z]+ \d{1,2}, \d{4}/);
    expect(a11y).toContain('href="tel:+19412064709"');
    expect(a11y).toContain('href="mailto:info@redrosetechnologies.com"');
    expect(a11y).toContain("WCAG) 2.2 at level AA");
  });
});
