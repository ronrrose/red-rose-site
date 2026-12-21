import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import JsonLd from "@/components/JsonLd";
import { GOOGLE_BUSINESS_PROFILE_URL, PROFILE_URLS } from "@/lib/site-config";

/**
 * Who we are, for Google and answer engines (Ron, 2026-12-12). A bare search
 * for "Red Rose Technologies" showed the UK company's Business Profile, so the
 * schema and llms.txt have to tie the name to the Florida LLC and its own
 * Google Business Profile, and say plainly that Rose is AI-generated.
 */

// vitest compiles JSX with the classic runtime, which expects a global React.
(globalThis as { React?: typeof React }).React = React;

const business = () => {
  const html = renderToStaticMarkup(React.createElement(JsonLd));
  const json = html.replace(/^<script[^>]*>/, "").replace(/<\/script>$/, "");
  const graph = JSON.parse(json)["@graph"] as Record<string, unknown>[];
  return graph.find((n) => n["@type"] === "LocalBusiness")!;
};

describe("business identity schema", () => {
  it("names the legal entity and its founding year", () => {
    const b = business();
    expect(b.legalName).toBe("Red Rose Technologies LLC");
    expect(b.alternateName).toBe("Red Rose Technologies");
    expect(b.foundingDate).toBe("2019");
    expect(b.logo).toBe("https://www.redrosetechnologies.com/logo.png");
  });

  it("links our own Google Business Profile as sameAs and hasMap", () => {
    const b = business();
    expect(GOOGLE_BUSINESS_PROFILE_URL).toBe("https://maps.google.com/?cid=5775578853837261386");
    expect(b.sameAs).toEqual(PROFILE_URLS);
    expect(b.sameAs).toContain(GOOGLE_BUSINESS_PROFILE_URL);
    expect(b.hasMap).toBe(GOOGLE_BUSINESS_PROFILE_URL);
  });

  it("never claims the UK company or its listings as ours", () => {
    const urls = business().sameAs as string[];
    expect(urls.join(" ")).not.toMatch(/cloudtango|company-information\.service\.gov\.uk|redrose\.io/);
    // linkedin.com/company/red-rose-technologies (no -llc) is a different company.
    expect(urls.filter((u) => /linkedin\.com\/company\/red-rose-technologies\/?$/.test(u))).toEqual([]);
  });

  it("links the LinkedIn, Facebook and Yelp pages Ron confirmed as ours (2026-12-12, Facebook corrected 2026-12-13, Yelp added 2026-12-21)", () => {
    expect(business().sameAs).toEqual([
      "https://maps.google.com/?cid=5775578853837261386",
      "https://www.linkedin.com/company/red-rose-technologies-llc",
      "https://www.facebook.com/profile.php?id=100069184922451",
      "https://www.yelp.com/biz/red-rose-technologies-bradenton",
    ]);
  });

  it("never links the Nebula Technology Solution Facebook page", () => {
    expect((business().sameAs as string[]).join(" ")).not.toMatch(/facebook\.com\/RedRoseTechnologies/);
  });
});

describe("llms.txt identity notes", () => {
  const llms = readFileSync("public/llms.txt", "utf8");

  it("separates the Florida LLC from the UK company", () => {
    expect(llms).toContain("unrelated to\n  Red Rose Technologies Ltd");
    expect(llms).toContain("Lakewood Ranch, Florida, United States");
  });

  it("lists our Google Business Profile", () => {
    expect(llms).toContain(GOOGLE_BUSINESS_PROFILE_URL);
  });

  it("says Rose is AI-generated and not a real person", () => {
    expect(llms).toMatch(/Rose[\s\S]{0,80}AI-generated\s+host, not a real person/);
  });

  it("has no em dashes", () => {
    expect(llms).not.toMatch(/—/);
  });
});
