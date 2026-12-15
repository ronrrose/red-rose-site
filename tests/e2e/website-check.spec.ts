import { test, expect, type Page, type Route } from "@playwright/test";
import { frameBeforeResults } from "./slow-frame";
import AxeBuilder from "@axe-core/playwright";
import {
  SITE_AUTHORIZATION_TEXT,
  SITE_CHECK_ORDER,
  SITE_RESULT_DISCLAIMER,
  type WebsiteCheckResult,
} from "../../lib/website-check/types";

/**
 * The Complimentary Practice Website Check (/website-check), Red Rose Studio.
 *
 * Both APIs are intercepted with page.route, so the form, the progress state,
 * the results, the report form and the failure states are tested without
 * touching the network or a real practice's website. Same axe rules and
 * sideways-scroll check as a11y.spec.ts.
 */

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
});

async function axe(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  return results.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => `${v.id}: ${v.nodes.length} nodes`);
}

async function sideways(page: Page): Promise<number> {
  return page.evaluate(() => {
    window.scrollTo({ left: 500, behavior: "instant" as ScrollBehavior });
    const x = window.scrollX;
    window.scrollTo({ left: 0, behavior: "instant" as ScrollBehavior });
    return x;
  });
}

const DOMAIN = "smiledental-example.com";

// Next's route announcer is a role="alert" in an open shadow root, so alerts are looked for inside the form.

/** A result with every status: pass, needs attention, at risk (twice) and not measured. Checks arrive out of order on purpose. */
const RESULT: WebsiteCheckResult = {
  version: 1,
  kind: "website",
  host: "www.smiledental-example.com",
  domain: DOMAIN,
  scannedAt: "2026-12-14T15:30:00.000Z",
  score: 58,
  grade: "D",
  checks: [
    {
      id: "privacy",
      label: "Patient privacy",
      status: "fail",
      weight: 20,
      summary: "An advertising pixel loads on your booking page.",
      details: ["Booking page: Meta Pixel, Google Analytics", "Homepage: Google Analytics"],
      findings: [{ id: "trackers_on_booking", severity: "fail", detail: "Meta Pixel on /book" }],
    },
    {
      id: "accessibility",
      label: "Accessibility",
      status: "warn",
      weight: 25,
      summary: "Google scores your homepage 82 for accessibility, and 6 images have no description.",
      details: ["Google accessibility score: 82", "Images with no description: 6"],
      findings: [{ id: "a11y_images_no_alt", severity: "warn", detail: "6 images" }],
    },
    {
      id: "security",
      label: "Security basics",
      status: "skipped",
      weight: 15,
      summary: "Security basics could not be measured this time.",
      details: [],
      findings: [],
    },
    {
      id: "speed",
      label: "Speed on phones",
      status: "fail",
      weight: 20,
      summary: "Your homepage takes 6.2 seconds to show its main content on a phone.",
      details: ["Performance score: 38", "Main content shown: 6.2 s"],
      findings: [{ id: "speed_lcp_slow", severity: "fail", detail: "6.2 s" }],
    },
    {
      id: "findability",
      label: "Found in search and AI answers",
      status: "pass",
      weight: 20,
      summary: "Search engines and AI assistants can read your practice's name, address and phone.",
      details: ["Schema: Dentist with name, address and phone", "Sitemap: found"],
      findings: [],
    },
  ],
  findings: [
    {
      id: "trackers_on_booking",
      severity: "fail",
      detail: "Meta Pixel on /book",
      check: "privacy",
      title: "Advertising pixel on your booking page",
      why: "A pixel on a booking page can tell an advertising company that a patient is booking a visit.",
      fix: "Remove the pixel from booking and portal pages, or move booking to a page without it.",
    },
    {
      id: "speed_lcp_slow",
      severity: "fail",
      detail: "6.2 s",
      check: "speed",
      title: "Your homepage is slow on phones",
      why: "Patients on a phone leave before the page shows its main content.",
      fix: "Compress the large hero image and load it first.",
    },
    {
      id: "a11y_images_no_alt",
      severity: "warn",
      detail: "6 images",
      check: "accessibility",
      title: "Images with no description",
      why: "A patient using a screen reader hears nothing useful for these images.",
      fix: "Add a short description to each image that carries meaning.",
    },
  ],
  strengths: [{ check: "findability", title: "Search engines can read your practice", summary: "Your schema names the practice, its address and its phone." }],
  pages: [
    { kind: "home", path: "/", status: 200, bytes: 120000, trackers: ["Google Analytics"] },
    { kind: "booking", path: "/book", status: 200, bytes: 80000, trackers: ["Meta Pixel", "Google Analytics"] },
    { kind: "contact", path: "/contact-us", status: 200, bytes: 60000, trackers: [] },
  ],
  externalBooking: ["portal.example-ehr.com"],
  speed: {
    source: "pagespeed",
    performance: 38,
    accessibility: 82,
    seo: 92,
    lcpMs: 6200,
    cls: 0.21,
    tbtMs: 640,
    field: { lcpMs: 3100, inpMs: 240, cls: 0.12 },
    failingAudits: [{ id: "image-alt", title: "Image elements do not have [alt] attributes" }],
  },
  requests: [
    { method: "GET", url: "https://www.smiledental-example.com/", status: 200 },
    { method: "GET", url: "https://www.smiledental-example.com/book", status: 200 },
    { method: "GET", url: "https://www.smiledental-example.com/contact-us", status: 200 },
    { method: "GET", url: "https://www.smiledental-example.com/robots.txt", status: 200 },
    { method: "GET", url: "https://www.smiledental-example.com/sitemap.xml", status: 404 },
  ],
  pageUrl: "https://www.smiledental-example.com/",
};

const ok = (result: WebsiteCheckResult = RESULT, signature: string | null = "sig-test-123") =>
  (route: Route) => route.fulfill({ contentType: "application/json", body: JSON.stringify({ ok: true, result, signature }) });

async function startCheck(page: Page) {
  await page.getByLabel("Your practice's website").fill(DOMAIN);
  await page.getByLabel(SITE_AUTHORIZATION_TEXT).check();
  await page.getByRole("button", { name: "Run the complimentary website check" }).click();
}

test("the page passes axe, and the footer and sitemap lead to it", async ({ page, request }) => {
  await page.goto("/website-check");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("See how your practice website scores");
  await expect(page).toHaveTitle("Complimentary Website Check for Practices | Red Rose");
  await expect(page.getByText("Patient portals and booking pages are where tracking tools create the most privacy risk", { exact: false })).toBeVisible();
  // the five areas are a numbered list, not a grid of cards
  await expect(page.locator("section[aria-labelledby=areas-heading] ol > li")).toHaveCount(5);
  expect(await page.locator("main").innerText()).not.toMatch(/\bfree\b|—|–/i);
  await expect(page.locator("footer").getByRole("link", { name: "Complimentary website check" })).toHaveAttribute("href", "/website-check");
  expect(await (await request.get("/sitemap.xml")).text()).toContain("/website-check</loc>");
  expect(await axe(page)).toEqual([]);
  expect(await sideways(page)).toBe(0);
});

test("the address and the authorization box are both required, and nothing is sent until they are", async ({ page }) => {
  let calls = 0;
  await page.route("**/api/website-check/scan", (r) => {
    calls++;
    return ok()(r);
  });
  await page.goto("/website-check");
  const address = page.getByLabel("Your practice's website");
  const box = page.getByLabel(SITE_AUTHORIZATION_TEXT);
  const run = page.getByRole("button", { name: "Run the complimentary website check" });
  await expect(box).not.toBeChecked();
  await expect(page.getByText("For example, smiledental.com", { exact: true })).toBeVisible();

  await run.click();
  await expect(page.getByText("Enter your practice's website address, for example smiledental.com.", { exact: true })).toBeVisible();
  await expect(address).toHaveAttribute("aria-invalid", "true");
  await expect(address).toBeFocused();
  await expect(address).toHaveAttribute("aria-describedby", /wc-domain-error/);

  await address.fill(DOMAIN);
  await run.click();
  const boxError = page.getByText("Tick the box to confirm you own or manage this website and ask us to check it.", { exact: true });
  await expect(boxError).toBeVisible();
  await expect(box).toBeFocused();
  await expect(box).toHaveAttribute("aria-describedby", "wc-authorize-error");
  expect(calls).toBe(0);

  // the box is at least 24px square (WCAG 2.5.8)
  const size = await box.boundingBox();
  expect(size!.width).toBeGreaterThanOrEqual(24);
  expect(size!.height).toBeGreaterThanOrEqual(24);

  expect(await axe(page)).toEqual([]);
});

test("progress, then results with every status, in the contract's order", async ({ page }) => {
  const sent: unknown[] = [];
  let release!: () => void;
  const gate = new Promise<void>((r) => (release = r));
  await page.route("**/api/website-check/scan", async (r) => {
    sent.push(r.request().postDataJSON());
    await gate;
    await ok()(r);
  });
  await page.goto("/website-check");
  await startCheck(page);

  // Progress: staged text, a polite live region and the one-minute note.
  const progress = page.getByTestId("check-progress");
  await expect(progress).toBeVisible();
  await expect(progress).toContainText(`Checking ${DOMAIN}`);
  await expect(progress.locator('[aria-current="step"]')).toContainText("Reading your homepage");
  await expect(progress).toContainText("This can take up to a minute.");
  await expect(page.locator('#check-form [role="status"][aria-live="polite"]')).toContainText("This can take up to a minute.");
  await expect(page.getByRole("button", { name: "Checking your website" })).toBeDisabled();
  expect(await axe(page)).toEqual([]);
  await frameBeforeResults(page);
  release();

  // Results: focus moves to the result heading, even when the next frame comes before the results are drawn.
  const heading = page.locator("#results-heading");
  await expect(heading).toBeFocused();
  await expect(heading).toContainText("www.smiledental-example.com");
  await expect(progress).toBeHidden();
  expect(sent).toEqual([{ domain: DOMAIN, authorized: true, website: "" }]);

  const results = page.locator("section#results");
  await expect(results.getByText("Grade D, score 58 out of 100.", { exact: true })).toBeAttached();
  await expect(results.getByText("Of the 5 areas: 1 pass, 1 needs attention, 2 at risk, 1 not measured.", { exact: true })).toBeVisible();
  await expect(results.getByText(SITE_RESULT_DISCLAIMER, { exact: true })).toBeVisible();

  // The five areas, in SITE_CHECK_ORDER, each with its status in words.
  const rows = results.locator("[data-check]");
  await expect(rows).toHaveCount(5);
  expect(await rows.evaluateAll((els) => els.map((e) => e.getAttribute("data-check")))).toEqual(SITE_CHECK_ORDER);
  const words: Record<string, string> = { accessibility: "Needs attention", speed: "At risk", privacy: "At risk", findability: "Pass", security: "Not measured" };
  for (const [id, word] of Object.entries(words)) {
    await expect(results.locator(`[data-check="${id}"]`).getByText(word, { exact: true })).toBeVisible();
  }

  // Details open with the keyboard-reachable summary; Google's own audit titles sit under accessibility.
  const a11y = results.locator('[data-check="accessibility"]');
  await expect(a11y.getByText("Images with no description: 6", { exact: true })).toBeHidden();
  await a11y.getByText("Show details", { exact: false }).click();
  await expect(a11y.getByText("Images with no description: 6", { exact: true })).toBeVisible();
  await expect(a11y.getByText("Image elements do not have [alt] attributes", { exact: true })).toBeVisible();
  // a row with no details offers none
  await expect(results.locator('[data-check="security"] details')).toHaveCount(0);

  // Top findings: numbered, each with why and fix.
  await expect(results.getByRole("heading", { name: "What to fix first" })).toBeVisible();
  const findings = results.getByRole("heading", { name: "What to fix first" }).locator("xpath=following-sibling::ol[1]/li");
  await expect(findings).toHaveCount(3);
  await expect(findings.first().getByRole("heading", { level: 4 })).toHaveText("Advertising pixel on your booking page");
  await expect(findings.first()).toContainText("What we saw: Meta Pixel on /book");
  await expect(findings.first()).toContainText("Why it matters");
  await expect(findings.first()).toContainText("The fix");
  await expect(results.getByRole("heading", { name: "What is working" })).toBeVisible();

  // Google's numbers, lab and real visitors.
  await expect(results.getByRole("heading", { name: "Speed and scores from Google" })).toBeVisible();
  const figure = (label: string) => results.locator("dl > div").filter({ has: page.locator("dt", { hasText: label }) });
  await expect(figure("Performance score").first().locator("dd")).toHaveText("38 of 100");
  await expect(figure("Main content shown (LCP)").first().locator("dd")).toHaveText("6.2 s");
  await expect(figure("Layout shift (CLS)").first().locator("dd")).toHaveText("0.21");
  await expect(figure("Response to taps (INP)").locator("dd")).toHaveText("240 ms");

  // What we looked at, including the booking site we did not check.
  await expect(results.getByRole("heading", { name: "What we looked at" })).toBeVisible();
  await expect(results.getByText("Tracking tools found: Meta Pixel, Google Analytics", { exact: true })).toBeVisible();
  await expect(results.getByText("portal.example-ehr.com", { exact: true })).toBeVisible();
  await expect(results.getByText("(not checked)", { exact: false })).toBeVisible();

  // The way on to Studio.
  await expect(page.getByRole("link", { name: "Talk about your website" }).first()).toHaveAttribute("href", "/studio#talk");

  expect(await page.locator("main").innerText()).not.toMatch(/\bfree\b|—|–/i);
  expect(await axe(page)).toEqual([]);
  expect(await sideways(page)).toBe(0);
});

test("says plainly when speed could not be measured", async ({ page }) => {
  await page.route("**/api/website-check/scan", ok({ ...RESULT, speed: null, strengths: [] }));
  await page.goto("/website-check");
  await startCheck(page);
  await expect(page.locator("#results-heading")).toBeFocused();
  await expect(page.getByTestId("speed-unmeasured")).toContainText("Speed on a phone could not be measured this time");
  await expect(page.getByRole("heading", { name: "What is working" })).toHaveCount(0);
  expect(await axe(page)).toEqual([]);
});

test("the report form checks its fields, posts the result and signature as received, and shows the reply", async ({ page }) => {
  const posted: Array<Record<string, unknown>> = [];
  await page.route("**/api/website-check/scan", ok());
  await page.route("**/api/website-check/report", async (r) => {
    posted.push(r.request().postDataJSON());
    if (posted.length === 1) {
      await r.fulfill({ status: 400, contentType: "application/json", body: JSON.stringify({ ok: false, error: "Use an email address you check.", field: "email" }) });
    } else {
      await r.fulfill({ contentType: "application/json", body: JSON.stringify({ ok: true, message: "Your report is on its way to pat@example.com." }) });
    }
  });
  await page.goto("/website-check");
  await startCheck(page);
  await expect(page.locator("#results-heading")).toBeFocused();

  // Inline validation first, focus on the first field that needs fixing.
  const send = page.getByRole("button", { name: "Email me the report" });
  await send.click();
  await expect(page.getByText("Enter your name.", { exact: true })).toBeVisible();
  await expect(page.getByText("Choose your role.", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Your name", { exact: true })).toBeFocused();
  expect(posted).toHaveLength(0);
  expect(await axe(page)).toEqual([]);

  await page.getByLabel("Your name", { exact: true }).fill("Pat Doctor");
  await page.getByLabel("Practice name", { exact: true }).fill("Smile Dental");
  await page.getByLabel("Email", { exact: true }).fill("pat@example.com");
  await page.getByLabel("Your role", { exact: true }).selectOption("Office manager");
  await send.click();

  // A field error from the server lands on its field.
  const email = page.getByLabel("Email", { exact: true });
  await expect(page.getByText("Use an email address you check.", { exact: true })).toBeVisible();
  await expect(email).toHaveAttribute("aria-invalid", "true");
  await expect(email).toBeFocused();

  await send.click();
  const reply = page.getByText("Your report is on its way to pat@example.com.", { exact: true });
  await expect(reply).toBeVisible();
  expect(posted).toHaveLength(2);
  expect(posted[1]).toEqual({
    result: RESULT,
    signature: "sig-test-123",
    name: "Pat Doctor",
    practice: "Smile Dental",
    email: "pat@example.com",
    role: "Office manager",
    website: "",
  });
  expect(await axe(page)).toEqual([]);
});

test("a refused address shows the server's reason on the field; other failures show an alert", async ({ page }) => {
  let n = 0;
  await page.route("**/api/website-check/scan", (r) => {
    n++;
    return n === 1
      ? r.fulfill({ status: 400, contentType: "application/json", body: JSON.stringify({ ok: false, error: "Enter a public website address, for example smiledental.com." }) })
      : r.fulfill({ status: 429, contentType: "application/json", body: JSON.stringify({ ok: false, error: "This connection has run several checks in the last hour. Please try again later." }) });
  });
  await page.goto("/website-check");
  await startCheck(page);
  const address = page.getByLabel("Your practice's website");
  await expect(page.locator("#wc-domain-error")).toHaveText("Enter a public website address, for example smiledental.com.");
  await expect(address).toHaveAttribute("aria-invalid", "true");
  await expect(address).toBeFocused();

  await page.getByRole("button", { name: "Run the complimentary website check" }).click();
  await expect(page.locator("#check-form").getByRole("alert")).toHaveText("This connection has run several checks in the last hour. Please try again later.");
  await expect(page.locator("#results-heading")).toHaveCount(0);
  expect(await axe(page)).toEqual([]);
});

test("waits more than 70 seconds, says it is still working, then gives up with a clear message", async ({ page }) => {
  await page.clock.install();
  let release!: () => void;
  const gate = new Promise<void>((r) => (release = r));
  await page.route("**/api/website-check/scan", async (r) => {
    await gate;
    await ok()(r).catch(() => {});
  });
  await page.goto("/website-check");
  await startCheck(page);
  const progress = page.getByTestId("check-progress");
  await expect(progress).toBeVisible();

  await page.clock.fastForward(13_000);
  await expect(progress.locator('[aria-current="step"]')).toContainText("Measuring speed on a phone");

  await page.clock.fastForward(48_000); // 61 s
  await expect(progress).toContainText("Still working.");

  await page.clock.fastForward(8_000); // 69 s: not yet given up
  await expect(page.locator("#check-form").getByRole("alert")).toHaveCount(0);
  await expect(progress).toBeVisible();

  await page.clock.fastForward(8_000); // 77 s
  await expect(page.locator("#check-form").getByRole("alert")).toHaveText("The check took longer than expected. Please try again in a few minutes.");
  await expect(progress).toBeHidden();
  release();
});

test("at 390px the results and the report form fit with no sideways scroll", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route("**/api/website-check/scan", ok({ ...RESULT, host: "www.a-very-long-practice-name-family-and-cosmetic-dentistry-example.com" }));
  await page.goto("/website-check");
  expect(await sideways(page)).toBe(0);
  await startCheck(page);
  await expect(page.locator("#results-heading")).toBeFocused();
  // open every details block, so long lines inside them are measured too
  await page.locator("section#results details").evaluateAll((ds) => ds.forEach((d) => ((d as HTMLDetailsElement).open = true)));
  expect(await sideways(page)).toBe(0);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  expect(await axe(page)).toEqual([]);
});

test("/studio links to the check, and the link loads it", async ({ page }) => {
  await page.goto("/studio");
  const section = page.locator("#check");
  await expect(section.getByRole("heading", { name: "See how your website scores" })).toBeVisible();
  const run = section.getByRole("link", { name: "Run the complimentary website check" });
  await expect(run).toHaveAttribute("href", "/website-check");
  await expect(page.locator("footer").getByRole("link", { name: "Complimentary website check" })).toHaveAttribute("href", "/website-check");
  await run.click();
  await expect(page).toHaveURL(/\/website-check$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("See how your practice website scores");
});
