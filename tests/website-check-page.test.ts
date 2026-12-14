import { describe, expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sitemap from "@/app/sitemap";
import { SITE_AUTHORIZATION_TEXT, SITE_REPORT_ROLES, SITE_RESULT_DISCLAIMER } from "@/lib/website-check/types";

/**
 * The Complimentary Practice Website Check page (/website-check), Red Rose
 * Studio's companion to the security check: its metadata, the copy rules, the
 * authorization and disclaimer wording from the shared contract, and every
 * link that leads to it (footer, sitemap, /studio and the redesigned footers).
 */

const read = (p: string) => readFileSync(p, "utf8");
const PAGE = "app/[locale]/(classic)/website-check/page.tsx";
const DIR = "components/website-check";
const components = readdirSync(DIR)
  .filter((f) => f.endsWith(".tsx"))
  .map((f) => `${DIR}/${f}`);
const FILES = [PAGE, ...components];
const src = (f: string) => read(f);
const all = FILES.map((f) => `\n// ${f}\n${src(f)}`).join("");
const studio = read("content/rose/studio.html");

describe("website check page: metadata", () => {
  const page = src(PAGE);
  const title = page.match(/title: \{ absolute: "([^"]+)" \}/)?.[1] ?? "";
  const description = page.match(/description:\s*\n\s*"([^"]+)"/)?.[1] ?? "";

  it("exists and is a classic page with its own address", () => {
    expect(existsSync(PAGE)).toBe(true);
    expect(page).toContain('localeAlternates("/website-check", params.locale)');
  });

  it("has a title under 60 characters that names the check", () => {
    expect(title).toMatch(/Website Check/);
    expect(title.length).toBeGreaterThan(20);
    expect(title.length).toBeLessThan(60);
  });

  it("has a description under 155 characters", () => {
    expect(description.length).toBeGreaterThan(60);
    expect(description.length).toBeLessThan(155);
  });
});

describe("website check page: contract wording", () => {
  it("shows the authorization text from the contract as the checkbox label, unchecked by default", () => {
    const form = src(`${DIR}/CheckForm.tsx`);
    expect(form).toMatch(/<label htmlFor="wc-authorize"[^>]*>\s*\{SITE_AUTHORIZATION_TEXT\}\s*<\/label>/);
    expect(form).toContain('id="wc-authorize"');
    expect(form).toContain('type="checkbox"');
    expect(form).toMatch(/const \[authorized, setAuthorized\] = useState\(false\)/);
    expect(form).toContain("authorized: true");
    expect(SITE_AUTHORIZATION_TEXT).toMatch(/^I own or manage this website/);
  });

  it("shows the result disclaimer verbatim with every result", () => {
    expect(src(`${DIR}/CheckResults.tsx`)).toContain("{SITE_RESULT_DISCLAIMER}");
    expect(SITE_RESULT_DISCLAIMER).toMatch(/^This complimentary check reads public pages only\./);
  });

  it("offers the report roles from the contract and posts the result and signature as received", () => {
    const report = src(`${DIR}/ReportForm.tsx`);
    expect(report).toContain("SITE_REPORT_ROLES.map");
    expect(report).toContain("result: check.result");
    expect(report).toContain("signature: check.signature");
    expect(report).toContain('"/api/website-check/report"');
    expect(SITE_REPORT_ROLES.length).toBeGreaterThan(2);
  });

  it("posts the scan to its API and waits at least 70 seconds before calling it failed", () => {
    const form = src(`${DIR}/CheckForm.tsx`);
    expect(form).toContain('"/api/website-check/scan"');
    const ms = Number(form.match(/CHECK_TIMEOUT_MS = ([\d_]+)/)?.[1].replace(/_/g, ""));
    expect(ms).toBeGreaterThanOrEqual(70_000);
    expect(form).toContain("controller.abort()");
  });

  it("keeps a hidden honeypot named website on both forms", () => {
    for (const f of [`${DIR}/CheckForm.tsx`, `${DIR}/ReportForm.tsx`]) {
      const s = src(f);
      expect({ f, honeypot: /<div className="hidden" aria-hidden="true">[\s\S]*?name="website"[\s\S]*?tabIndex=\{-1\}/.test(s) }).toEqual({ f, honeypot: true });
    }
  });

  it("announces progress politely and says it can take up to a minute", () => {
    expect(src(`${DIR}/CheckForm.tsx`)).toMatch(/role="status" aria-live="polite"/);
    expect(src(`${DIR}/CheckProgress.tsx`)).toContain("This can take up to a minute.");
  });

  it("names every status in words, never by color alone", () => {
    const results = src(`${DIR}/CheckResults.tsx`);
    for (const word of ['"Pass"', '"Needs attention"', '"At risk"', '"Not measured"']) expect(results).toContain(word);
  });

  it("explains the five areas and where tracking creates the most privacy risk", () => {
    expect(src(PAGE)).toContain("Patient portals and booking pages are where tracking tools create the most privacy risk");
  });
});

describe("website check page: copy rules", () => {
  // String literals and JSX text only would be ideal; the patterns below avoid code that looks like copy.
  it("never says free, certified or guarantee", () => {
    for (const f of FILES) {
      const s = src(f).split("\n").filter((l) => !/^\s*(\/\/|\/\*|\*)/.test(l)).join("\n");
      expect({ f, hit: s.match(/\bfree\b|certified|guarantee/i)?.[0] ?? null }).toEqual({ f, hit: null });
    }
  });

  it("uses no em dashes, en dashes or exclamation marks in its copy", () => {
    for (const f of FILES) {
      const s = src(f);
      expect({ f, dash: /[–—]|&mdash;|&ndash;/.test(s) }).toEqual({ f, dash: false });
      expect({ f, bang: s.match(/[A-Za-z.]!(?=["'`<\s])/)?.[0] ?? null }).toEqual({ f, bang: null });
    }
  });

  it("calls the team Red Rose Studio and promises contact the team's way", () => {
    expect(all).toContain("Red Rose Studio");
    expect(all).toContain("a member from our team will reach out");
    expect(all).not.toMatch(/Ron (will|calls)/);
  });
});

describe("website check page: links in", () => {
  it("is in the classic footer's services, right after the security check", () => {
    const footer = read("components/Footer.tsx");
    const security = footer.indexOf('href: "/complimentary-security-check"');
    const website = footer.indexOf('href: "/website-check"');
    expect(security).toBeGreaterThan(-1);
    expect(website).toBeGreaterThan(security);
    expect(footer).toMatch(/label: "Complimentary website check",\s*href: "\/website-check"/);
  });

  it("is in the sitemap", () => {
    expect(sitemap().map((e) => e.url)).toContain("https://www.redrosetechnologies.com/website-check");
  });

  it("is linked from /studio, with a heading and a button", () => {
    expect(studio).toContain('<a class="btn btn--secondary" href="/website-check">Run the complimentary website check</a>');
    expect(studio).toMatch(/<section class="section" id="check"[^>]*aria-labelledby="check-h">/);
    expect(studio).toContain('<h2 id="check-h">See how your website scores</h2>');
  });

  it("sits beside the security check in every redesigned footer", () => {
    for (const f of readdirSync("content/rose")) {
      const html = read(`content/rose/${f}`);
      expect({ f, ok: html.includes('<li><a href="/complimentary-security-check">Complimentary security check</a></li><li><a href="/website-check">Complimentary website check</a></li>') }).toEqual({ f, ok: true });
    }
  });

  it("sends Talk about your website to the Studio page's contact form", () => {
    expect(all).toContain('"/studio#talk"');
    expect(studio).toContain('id="talk"');
    expect(all).toContain("Talk about your website");
  });

  it("is described in the privacy policy, dated December 14, 2026", () => {
    const privacy = read("app/[locale]/(classic)/privacy/page.tsx");
    expect(privacy).toContain("Last updated: December 14, 2026");
    expect(privacy).toMatch(/complimentary website check[\s\S]{0,200}Google PageSpeed Insights/);
    expect(privacy).toMatch(/only if you ask us to email you the report/);
  });
});

/**
 * content/rose is generated from the brand kit mockup and must stay a byte-for-byte port of it. The mockup lives
 * outside the repo, so this runs only on a machine that has it.
 */
const MOCKUP = "/Users/chiefrose/Documents/Ron Rose Brand Kit/Red Rose Technologies/homepage-mockup";
describe.skipIf(!existsSync(MOCKUP))("the redesigned pages match the mockup", () => {
  it("regenerates content/rose byte for byte", () => {
    const out = mkdtempSync(join(tmpdir(), "rose-port-"));
    try {
      execFileSync("python3", ["-I", "scripts/port_rose_mockup.py", MOCKUP, out], { stdio: "pipe" });
      for (const f of readdirSync(out)) {
        expect({ f, same: read(join(out, f)) === read(`content/rose/${f}`) }).toEqual({ f, same: true });
      }
    } finally {
      rmSync(out, { recursive: true, force: true });
    }
  });
});
