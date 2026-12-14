import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { keepTogether } from "@/lib/keep-together";

/**
 * The site health check of 2026-12-14 (39 pages at 390 and 1440). Each test
 * holds one fix in place.
 */
const read = (path: string) => readFileSync(path, "utf8");

describe("site health fixes", () => {
  it("the privacy policy describes Rose, not the retired Ava chat", () => {
    const src = read("app/[locale]/(classic)/privacy/page.tsx");
    expect(src).not.toMatch(/\bAva\b/);
    expect(src).not.toMatch(/ElevenLabs|LiveAvatar|Anthropic \(AI/);
    expect(src).toMatch(/Rose, our AI host/);
    expect(src).toMatch(/AI-generated, not a real person/);
  });

  it("the old /ava address goes to the contact page", () => {
    expect(read("next.config.mjs")).toMatch(/source: "\/ava", destination: "\/contact", permanent: true/);
  });

  it("/security-reviews carries the trust line once, in the footer", () => {
    const src = read("app/[locale]/(classic)/security-reviews/page.tsx");
    expect(src).not.toMatch(/<TrustStrip\b/);
    expect(read("components/Footer.tsx")).toMatch(/TrustStrip/);
  });

  it("a width set beside .container-site wins (articles at 768px, not 1,200px)", () => {
    const css = read("app/globals.css");
    const components = css.slice(css.indexOf("@layer components"), css.indexOf("@layer base"));
    const utilities = css.slice(css.indexOf("@layer utilities"));
    expect(components).toMatch(/\.container-site\s*\{/);
    expect(utilities).not.toMatch(/\.container-site\s*\{/);
  });

  it("the Permissions-Policy names no retired feature and no microphone use", () => {
    const vercel = JSON.parse(read("vercel.json")) as { headers: { headers: { key: string; value: string }[] }[] };
    const policy = vercel.headers.flatMap((h) => h.headers).find((h) => h.key === "Permissions-Policy");
    expect(policy?.value).toBe("camera=(), microphone=(), geolocation=()");
  });

  it("place names and Red Rose never split across heading lines", () => {
    expect(keepTogether("Why St. Petersburg dental practices choose Red Rose Technologies")).toBe(
      "Why St. Petersburg dental practices choose Red Rose Technologies",
    );
    expect(keepTogether("Dental IT in Lakewood Ranch: common questions")).toBe(
      "Dental IT in Lakewood Ranch: common questions",
    );
    expect(keepTogether("North Port and Port Charlotte")).toBe("North Port and Port Charlotte");
  });

  it("breadcrumb chevrons trail their crumb, so a wrapped line never starts with one", () => {
    const src = read("components/Breadcrumbs.tsx");
    expect(src).not.toMatch(/\{i > 0 && <ChevronRight/);
  });
});
