import { describe, expect, it } from "vitest";
import { existsSync, readFileSync, statSync } from "node:fs";
import { REDESIGN_PATHS, chromeAroundMain } from "@/lib/rose-page";
import { BEFORE_AFTER, WORK_SITES, shot } from "@/content/work/sites";

/**
 * The /work portfolio. Ron's rules: only facts we can check (no results,
 * numbers or prices), AI-generated people and footage labelled, offers say
 * "complimentary" and never "free" (2026-12-12), sites we only look after
 * never claim we built them, and every picture served from this site.
 */

const read = (f: string) => readFileSync(f, "utf8");
const FILES = ["content/work/sites.ts", "app/[locale]/(rose)/work/page.tsx", "app/[locale]/(rose)/work/work.css"];
const text = (s: (typeof WORK_SITES)[number]) => [s.name, s.summary, ...s.facts, s.aiNote ?? "", ...(s.more ?? []).map((m) => m.label)].join(" ");

describe("/work: copy rules", () => {
  it("has no em dashes", () => {
    for (const f of FILES) expect({ f, emDash: /—|&mdash;|\\u2014/.test(read(f)) }).toEqual({ f, emDash: false });
  });

  it("claims no prices, results or numbers about the clients' businesses", () => {
    for (const s of WORK_SITES) {
      const t = text(s);
      // "15-minute" (GS Fitness' complimentary workout) is a feature of the site, not a result.
      expect({ slug: s.slug, money: /\$\s?\d|\bprice|\bcost/i.test(t) }).toEqual({ slug: s.slug, money: false });
      expect({ slug: s.slug, result: /\d+\s?%|\bincreas|\bboost|\bdoubl|\btripl|\bmore (leads|sales|traffic|calls)/i.test(t) }).toEqual({ slug: s.slug, result: false });
    }
  });

  it('says "complimentary" for offers, never "free"', () => {
    // The one kept "free" is RGO's own description of its program (Ron, 2026-12-12), not our offer.
    const kept = /\bfree stock market program\b/gi;
    for (const f of FILES) {
      const hits = read(f).replace(kept, "").match(/\bfree\b[^\n]{0,40}/gi);
      expect({ f, hits }).toEqual({ f, hits: null });
    }
    expect(WORK_SITES.find((s) => s.slug === "gs-fitness")?.summary).toMatch(/complimentary 15-minute workout/);
  });

  it("never claims we built a site we only look after", () => {
    // None today: Ron built BRHPC and HIVPC from scratch and looks after them (2026-12-12).
    const care = WORK_SITES.filter((s) => s.role === "care");
    expect(care.map((s) => s.slug)).toEqual([]);
    for (const s of care) {
      expect({ slug: s.slug, claim: /\bbuil[dt]|from scratch|redesign|replaced|\bnew site\b|\bmade\b|in house/i.test(text(s)) }).toEqual({ slug: s.slug, claim: false });
    }
    for (const slug of ["brhpc", "hivpc"]) {
      const s = WORK_SITES.find((w) => w.slug === slug)!;
      expect({ slug, role: s.role, facts: s.facts }).toEqual({ slug, role: "built", facts: ["Built from scratch", "Monthly updates, backups and monitoring", "Duda"] });
    }
    // The page's own words must hold for both kinds of site.
    const page = read("app/[locale]/(rose)/work/page.tsx").replace(/\s+/g, " ");
    expect(page).not.toMatch(/Websites we built"|sites Red Rose Studio built for|Built for small businesses/);
    expect(page).toMatch(/creator only where we built the site/);
  });

  it("labels AI-generated people and footage where the screenshots show them", () => {
    const ai = Object.fromEntries(WORK_SITES.map((s) => [s.slug, s.aiNote ?? ""]));
    expect(ai["enovi-solutions"]).toMatch(/AI-generated/);
    expect(ai["ciy-capital"]).toMatch(/AI-generated/);
    expect(ai["red-rose-technologies"]).toMatch(/AI-generated/);
    // The before and after film shows Rose, so its caption says so too.
    expect(read("app/[locale]/(rose)/work/page.tsx").replace(/\s+/g, " ")).toMatch(/Rose, the host in the new design, is AI-generated/);
  });
});

describe("/work: data", () => {
  it("has unique slugs and https links to the live sites", () => {
    expect(new Set(WORK_SITES.map((s) => s.slug)).size).toBe(WORK_SITES.length);
    for (const s of WORK_SITES) {
      for (const { url, host } of [{ url: s.url, host: s.host }, ...(s.more ?? [])]) {
        const u = new URL(url);
        expect({ slug: s.slug, url, https: u.protocol === "https:", host: u.hostname.replace(/^www\./, "") }).toEqual({ slug: s.slug, url, https: true, host });
      }
    }
  });

  it("has every screenshot, each a WebP under 200 KB", () => {
    for (const s of WORK_SITES) {
      for (const [view, width] of [["desktop", 720], ["desktop", 1440], ["phone", 390], ["phone", 780]] as const) {
        const file = `public${shot(s.slug, view, width)}`;
        expect({ file, exists: existsSync(file) }).toEqual({ file, exists: true });
        const bytes = readFileSync(file);
        // RIFF....WEBP
        expect({ file, webp: bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP" }).toEqual({ file, webp: true });
        expect({ file, under200k: statSync(file).size < 200_000 }).toEqual({ file, under200k: true });
      }
    }
  });

  it("has the before and after film and its posters", () => {
    for (const f of [BEFORE_AFTER.src, BEFORE_AFTER.poster, BEFORE_AFTER.poster.replace("-1280.", "-640.")]) {
      expect({ f, exists: existsSync(`public${f}`) }).toEqual({ f, exists: true });
    }
  });
});

describe("/work: wiring", () => {
  it("is a redesign route, so classic pages hard-navigate to it", () => {
    expect(REDESIGN_PATHS).toContain("/work");
  });

  it("borrows the header and footer from the credits page", () => {
    const { before, after } = chromeAroundMain(read("content/rose/credits.html"));
    expect(before).toContain('<header class="nav');
    expect(before).not.toContain("<main");
    expect(after).toContain("<footer");
    expect(after).not.toContain("</main>");
    expect(() => chromeAroundMain("<main></main><main></main>")).toThrow();
    expect(() => chromeAroundMain("<div></div>")).toThrow();
  });

  it("is in the sitemap and llms.txt", () => {
    expect(read("app/sitemap.ts")).toContain("${base}/work`");
    expect(read("public/llms.txt")).toContain("https://www.redrosetechnologies.com/work");
  });
});
