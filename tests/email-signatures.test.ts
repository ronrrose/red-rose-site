import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildAll, DOCS } from "../scripts/email-signatures/build.mjs";
import { CARD_INNER, CARD_PHOTO, CARD_W } from "../scripts/email-signatures/parts.mjs";
import { banners } from "../scripts/email-signatures/brand.mjs";

const files: Record<string, string> = buildAll();
const entries = Object.entries(files);
const codetwo = entries.filter(([p]) => p.startsWith("codetwo/"));
const previews = entries.filter(([p]) => p.startsWith("preview/"));
const PUBLIC = fileURLToPath(new URL("../public", import.meta.url));

const imgs = (html: string) => html.match(/<img\b[^>]*>/g) ?? [];
const hrefs = (html: string) => Array.from(html.matchAll(/href="([^"]*)"/g), (m) => m[1]);
// Visible text only: drop CodeTwo notes and conditional-comment blocks, then tags.
const text = (html: string) =>
  html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ");

describe("email signatures", () => {
  it("builds every CodeTwo rule, snippet and preview", () => {
    expect(codetwo.length).toBeGreaterThanOrEqual(18);
    expect(previews.length).toBeGreaterThanOrEqual(8);
  });

  it("committed files match the builder (rerun node scripts/email-signatures/build.mjs)", () => {
    for (const [rel, html] of entries) {
      const path = join(DOCS, rel);
      expect(existsSync(path), rel).toBe(true);
      expect(readFileSync(path, "utf8"), rel).toBe(html);
    }
  });

  it("uses no em or en dashes", () => {
    for (const [rel, html] of entries) {
      expect(html, rel).not.toMatch(/[—–]|&mdash;|&ndash;/);
    }
  });

  it("gives every image alt text, a width and a height", () => {
    for (const [rel, html] of entries) {
      for (const tag of imgs(html)) {
        expect(tag, rel).toMatch(/\salt="[^"]+"/);
        expect(tag, rel).toMatch(/\swidth="\d+"/);
        expect(tag, rel).toMatch(/\sheight="\d+"/);
      }
    }
  });

  it("hosts CodeTwo images on the site over https, and every file exists", () => {
    for (const [rel, html] of codetwo) {
      for (const tag of imgs(html)) {
        const src = tag.match(/src="([^"]+)"/)?.[1] ?? "";
        expect(src, rel).toMatch(/^https:\/\/www\.redrosetechnologies\.com\/email\/v1\//);
        if (!src.includes("{")) {
          const local = join(PUBLIC, src.replace("https://www.redrosetechnologies.com/", ""));
          expect(existsSync(local), src).toBe(true);
        }
      }
    }
    expect(existsSync(join(PUBLIC, "email/v1/people/Ron.Rose.png"))).toBe(true);
  });

  it("links only to https, tel: or mailto:, with UTM tags on site links", () => {
    for (const [rel, html] of codetwo) {
      for (const href of hrefs(html)) {
        expect(href, rel).toMatch(/^(https:\/\/|tel:\+1\d{10}$|mailto:)/);
        if (href.startsWith("https://www.redrosetechnologies.com")) {
          expect(href, rel).toContain("utm_source=email-signature");
          expect(href, rel).toContain("utm_campaign=");
        }
      }
    }
  });

  it("has no dead links in what CodeTwo sends", () => {
    for (const [rel, html] of codetwo) expect(html, rel).not.toContain('href="#"');
  });

  it("uses CodeTwo placeholders, not Ron's details, in the templates", () => {
    const light = files["codetwo/10-new-external-light.html"];
    for (const p of ["{Display name}", "{Title}", "{E-mail}", "{First name}.{Last name}.png"]) expect(light).toContain(p);
    for (const [rel, html] of codetwo) expect(html, rel).not.toContain("rrose@");
  });

  it("uses the main line and approved wording", () => {
    const all = entries.map(([, h]) => text(h)).join(" ");
    expect(all).toContain("941-206-4709");
    expect(all).not.toMatch(/954[-. ]?857[-. ]?1100/);
    expect(all).toContain("Verified in Anthropic's Cyber Verification Program (Defense Access)");
    expect(all).not.toMatch(/Ron (will )?calls? you back/i);
    expect(all).toContain("A member from our team will reach out to you shortly.");
    // No prices (Ron took them down 2026-12-11); only the client's own quoted saving.
    for (const m of Array.from(all.matchAll(/\$[\d,]+/g))) expect(["$75,000"]).toContain(m[0]);
    expect(all).not.toMatch(/per user, per month/);
  });

  it("labels Rose as AI-generated wherever she appears", () => {
    for (const [rel, html] of entries) {
      const t = text(html);
      if (/\bRose\b(?! Technologies| Shield| Labs| Studio| Confidentiality)/.test(t.replace(/Ron Rose|Red Rose/g, ""))) {
        expect(t, rel).toMatch(/AI-generated/);
      }
    }
  });

  it("keeps the CodeTwo tenant out of the public repo", () => {
    for (const [rel, html] of entries) expect(html, rel).not.toMatch(/dashboard\/tenants\//);
  });

  // Outlook takes at most 30,000 characters of signature from an add-in such as CodeTwo; keep
  // each rule well under that. The government rule (card + registration card + notice) is the
  // largest, at about 17 KB with the flowing columns.
  it("keeps each CodeTwo rule small", () => {
    for (const [rel, html] of codetwo) expect(Buffer.byteLength(html), rel).toBeLessThan(20_000);
  });
});

// Ron's notes on the live option B card, 2026-12-11.
describe("brand card v2", () => {
  const cards = [
    "codetwo/outlook/09-new-card.html",
    "codetwo/outlook/15-info-new.html",
    "codetwo/outlook/60-government-buyers.html",
    "codetwo/11-new-external-card.html",
    "codetwo/15-info-new.html",
  ];

  it("calls the doors three connected services, not a front door", () => {
    for (const rel of cards) {
      const t = text(files[rel]);
      expect(t, rel).toContain("Three connected services to support you");
      expect(t, rel).not.toMatch(/front door|Three teams/i);
    }
  });

  it("says what Rose's 28-second video covers", () => {
    for (const rel of cards) expect(text(files[rel]), rel).toContain("A 28-second video on how we secure your practice and keep you on top of HIPAA");
  });

  it("keeps the default new-email signatures banner-free, with Shield in the card and no price", () => {
    for (const rel of ["codetwo/outlook/09-new-card.html", "codetwo/outlook/15-info-new.html"]) {
      expect(text(files[rel]), rel).toContain("Help desk, network, backups, security and HIPAA.");
      expect(text(files[rel]), rel).not.toMatch(/\$\d/);
      for (const tag of imgs(files[rel])) expect(tag, rel).not.toMatch(/banner-/);
    }
  });

  it("sets a brand colour on every link, so no mail app shows link blue", () => {
    for (const [rel, html] of entries) {
      for (const a of html.match(/<a\b[^>]*>[\s\S]*?<\/a>/g) ?? []) {
        if (/^<a\b[^>]*>\s*<img\b[^>]*>\s*<\/a>$/.test(a)) continue;
        expect(a, rel).toMatch(/^<a\b[^>]*style="[^"]*(^|;|")\s*color:#[0-9A-Fa-f]{6}/);
      }
    }
  });

  it("drops the one-letter T, E and W labels", () => {
    for (const rel of cards) expect(files[rel], rel).not.toMatch(/>\s*[TEWMH]\s*<\/td>/);
  });

  it("hosts the headshot at twice the size the card shows it", () => {
    const png = readFileSync(join(PUBLIC, "email/v1/people/Ron.Rose.png"));
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([CARD_PHOTO * 2, CARD_PHOTO * 2]);
    expect(files["codetwo/outlook/09-new-card.html"]).toContain(`width="${CARD_PHOTO}" height="${CARD_PHOTO}"`);
  });

  // Ron, 2026-12-11: "it's still too vertical. I need it wide." and then "It needs to be dynamic."
  // Outlook strips display and width from divs (so v2's inline-block columns stacked into one
  // strip) but keeps display, width and max-width on tables, so columns are inline tables.
  const FLOW_OPEN = '<!--[if mso]><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><![endif]-->';
  const FLOW_CLOSE = "<!--[if mso]></tr></table><![endif]-->";
  const flows = (html: string) =>
    html
      .split(FLOW_OPEN)
      .slice(1)
      .map((g) => g.slice(0, g.indexOf(FLOW_CLOSE)));
  const colWidths = (group: string) =>
    Array.from(group.matchAll(/display:inline-table;width:100%;max-width:(\d+)px;/g), (m) => Number(m[1]));

  it("builds columns from inline tables, never inline-block divs Outlook flattens", () => {
    for (const [rel, html] of codetwo) {
      expect(html, rel).not.toMatch(/<div[^>]*display:inline-block/);
      // Every column is full width until its cap, and opens with the same 1px row so the
      // columns line up along their tops without vertical-align (Outlook drops it on tables).
      for (const m of Array.from(html.matchAll(/<table[^>]*display:inline-table[^>]*>([\s\S]{0,120})/g))) {
        expect(m[0], rel).toMatch(/width:100%;max-width:\d+px;/);
        expect(m[1], rel).toMatch(/^<tr><td style="font-size:1px;line-height:1px;[^"]*">&nbsp;<\/td><\/tr>/);
      }
    }
  });

  it("runs the brand cards across a laptop screen and stacks them on a phone", () => {
    for (const rel of ["codetwo/outlook/09-new-card.html", "codetwo/outlook/60-government-buyers.html"]) {
      const html = files[rel];
      expect(html, rel).toContain(`max-width:${CARD_W}px`);
      const [top] = flows(html);
      // Photo, details and the booking button with the QR: one row on a laptop.
      expect(colWidths(top), rel).toHaveLength(3);
      expect(top, rel).toContain(`width="${CARD_PHOTO}" height="${CARD_PHOTO}"`);
      expect(top, rel).toContain("{Display name}");
      expect(top, rel).toContain("{Booking button on dark}");
      expect(top, rel).toContain("{QR Code image}");
    }
    for (const rel of cards) {
      const groups = flows(files[rel]);
      expect(groups.length, rel).toBeGreaterThanOrEqual(3);
      // Each row of columns fits inside the card, so they sit side by side at full width.
      for (const g of groups) expect(colWidths(g).reduce((a, b) => a + b, 0), rel).toBeLessThanOrEqual(CARD_INNER);
      // The three services are columns of their own after the heading, not a list.
      const svc = groups.find((g) => g.includes("Studio&nbsp;&rarr;"));
      expect(colWidths(svc ?? ""), rel).toHaveLength(3);
      expect(svc, rel).toContain("Shield&nbsp;&rarr;");
      expect(text(files[rel]), rel).toContain("Three connected services to support you");
    }
  });

  it("does not lean on text-transform, which Outlook strips", () => {
    for (const rel of ["codetwo/outlook/09-new-card.html", "codetwo/outlook/15-info-new.html"]) expect(files[rel], rel).not.toContain("text-transform");
  });

  it("keeps the old front-door wording out of every built file and banner", () => {
    for (const [rel, html] of entries) expect(text(html), rel).not.toMatch(/front door|Three teams/i);
    for (const b of banners) expect(b.alt, b.key).not.toMatch(/front door|Three teams/i);
  });

  it("says what the Rose banner's video covers and labels her as AI-generated", () => {
    const rose = banners.find((b) => b.key === "rose");
    expect(rose?.alt).toContain("our AI-generated host");
    expect(rose?.alt).toContain("A 28-second video on how we secure your practice and keep you on top of HIPAA");
    expect(rose?.alt).toContain("Play the video");
  });
});
