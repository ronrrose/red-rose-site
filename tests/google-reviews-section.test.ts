import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { GOOGLE_BUSINESS_PROFILE_URL, YELP_URL } from "@/lib/site-config";

/**
 * Homepage Google reviews section (Ron, 2026-12-21). The three Google reviews
 * are quoted word for word (with "..." where text is cut) and link back to
 * Google; the Yelp button says "Find us on Yelp" and never asks for a review,
 * since Yelp forbids soliciting reviews. No Review or AggregateRating schema
 * is added: testimonials.test.ts keeps JsonLd free of it.
 */
const home = readFileSync("content/rose/home.html", "utf8");
const section = home.match(/<section class="section" id="reviews"[\s\S]*?<\/section>/)?.[0] ?? "";

describe("homepage Google reviews section", () => {
  it("exists, with three five-star review cards", () => {
    expect(section).not.toBe("");
    expect(section.match(/class="card reviews__card/g)?.length).toBe(3);
  });

  it("links to the Google Business Profile and the Yelp page", () => {
    expect(section).toContain(`href="${GOOGLE_BUSINESS_PROFILE_URL}"`);
    expect(section).toContain(`href="${YELP_URL}"`);
    expect(section).toContain("Find us on Yelp");
  });

  it("never asks anyone to write a review", () => {
    expect(section).not.toMatch(/(write|leave|post)\s+(us\s+)?a\s+review|review us/i);
  });

  it("names its reviewers", () => {
    for (const n of ["Nancy Figueroa", "Brian Sookhai", "Katherin Suarez Ruiz"]) expect(section).toContain(n);
  });
});
