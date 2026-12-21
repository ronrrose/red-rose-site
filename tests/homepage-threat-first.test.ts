import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BOOKING_URL } from "@/lib/site-config";

/**
 * Homepage, threat first (Ron, 2026-12-21, from the landing-page review): the hero names what can shut a
 * practice down, backed only by sourced numbers; the Practice Lockdown follows; Rose moves to the
 * three-teams section; the checkup asks three one-tap questions before name and email.
 */
const home = readFileSync("content/rose/home.html", "utf8");
const js = readFileSync("public/assets/site/checkup-form.js", "utf8");
const section = (start: string) => home.slice(home.indexOf(start), home.indexOf("</section>", home.indexOf(start)));

describe("Homepage, threat first", () => {
  it("orders the sections threat, lockdown, start, proof, Ron, teams, FAQ, checkup", () => {
    const ids = Array.from(home.matchAll(/<section class="[^"]*"(?: id="([^"]+)")?/g), (m) => m[1] ?? "hero");
    expect(ids).toEqual(["hero", "threats", "lockdown", "start", "results", "reviews", "ron", "doors", "faq", "checkup"]);
  });

  it("leads the hero with the threat and cites a source for every number", () => {
    const hero = section('<section class="hero');
    expect(hero).toMatch(/<h1 id="hero-h">One phished email can close your practice for a week<\/h1>/);
    expect(hero).toContain("IT and security for healthcare practices");
    expect(hero).toContain('href="https://ocrportal.hhs.gov/ocr/breach/breach_report.jsf"');
    expect(hero).toMatch(/Sources:/);
    // no invented or large-company averages on the page
    expect(home).not.toMatch(/\$6\.\d+ ?million|503 security/i);
  });

  it("shows three threat scenarios, each with what we do", () => {
    const threats = section('id="threats"');
    expect(threats.match(/<article class="card threat/g)?.length).toBe(3);
    expect(threats.match(/What we do:/g)?.length).toBe(3);
  });

  it("lists the six Practice Lockdown safeguards in order, with no prices", () => {
    const lockdown = section('id="lockdown"');
    expect(lockdown).toContain("The Practice Lockdown");
    expect(lockdown.match(/<li>/g)?.length).toBe(6);
    expect(lockdown).not.toMatch(/\$\d/);
    expect(lockdown).toContain('href="/managed-it"');
  });

  it("asks three one-tap questions, each a labelled radio group", () => {
    const form = home.match(/<form[^>]*data-checkup-form[\s\S]*?<\/form>/)?.[0] ?? "";
    expect(form.match(/<fieldset class="choice"><legend>/g)?.length).toBe(3);
    for (const name of ["practiceType", "computers", "worry"]) {
      expect(form.match(new RegExp(`type="radio" name="${name}"`, "g"))?.length).toBe(4);
    }
    // optional taps: system.js counts each radio of a required group as its own field to fix
    expect(form).not.toMatch(/type="radio"[^>]*required/);
  });

  it("offers the calendar beside the form and after it is sent", () => {
    const checkup = section('id="checkup"');
    expect(BOOKING_URL).toBe("https://ro.am/ronrose/meeting");
    expect(checkup.match(/href="https:\/\/ro\.am\/ronrose\/meeting"/g)?.length).toBe(2);
    expect(checkup).toMatch(/data-after-sent hidden/);
    expect(js).toContain("[data-after-sent]");
  });

  it("sends the taps to the contact API as businessType and message lines", () => {
    expect(js).toContain("businessType: type || undefined");
    for (const line of ["Practice type:", "Computers:", "Biggest worry:"]) expect(js).toContain(line);
  });
});
