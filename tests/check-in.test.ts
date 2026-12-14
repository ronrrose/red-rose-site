import { beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { NextRequest } from "next/server";

/**
 * The private client check-in (/check-in, /api/check-in). Ron, 2026-12-14:
 * clients get this page instead of a bare Google review link. Answers go to
 * Ron privately; then every client, whatever their rating, sees the same
 * thank-you and the same Google review button. Google's review policy bans
 * selectively soliciting positive reviews, so the button is never gated.
 */

const send = vi.fn(async (_: unknown) => ({ data: { id: "test" }, error: null as null | { message: string } }));
vi.mock("resend", () => ({
  Resend: class {
    emails = { send: (a: unknown) => send(a) };
  },
}));

import { POST } from "@/app/api/check-in/route";
import sitemap from "@/app/sitemap";
import {
  CHECK_IN_PRIVACY_TEXT,
  CHECK_IN_PRIVACY_VERSION,
  GOOGLE_REVIEW_URL,
  checkInEmail,
  checkInSchema,
  resetCheckInRateLimit,
} from "@/lib/check-in";
import { withoutRoseDock } from "@/lib/rose-page";

const read = (f: string) => readFileSync(f, "utf8");
const FILES = [
  "app/[locale]/(rose)/check-in/page.tsx",
  "app/[locale]/(rose)/check-in/check-in.css",
  "app/api/check-in/route.ts",
  "lib/check-in.ts",
  "public/assets/site/check-in.js",
];
const page = read("app/[locale]/(rose)/check-in/page.tsx");
const script = read("public/assets/site/check-in.js");

function req(body: unknown, ip = "203.0.113.7") {
  return new NextRequest("http://localhost/api/check-in", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": ip },
    body: JSON.stringify(body),
  });
}
const valid = { rating: 2, feedback: "The contact form was slow.", name: "Pat Client", email: "pat@example.com", website: "" };

beforeEach(() => {
  resetCheckInRateLimit();
  send.mockClear();
  delete process.env.DATABASE_URL;
  delete process.env.CHECK_IN_ALERT_TO;
  process.env.RESEND_API_KEY = "re_test";
});

describe("/check-in: never a review gate", () => {
  it("links the Google review button to Red Rose's review link", () => {
    expect(GOOGLE_REVIEW_URL).toBe("https://share.google/tGJtyjJKQ6D4T4dH7");
    expect(page).toContain("href={GOOGLE_REVIEW_URL}");
    expect(page).toMatch(/Also leave a Google review/);
  });

  it("renders the Google button once, inside the thank-you, never inside a rating-only block", () => {
    expect(page.match(/GOOGLE_REVIEW_URL\}/g)).toHaveLength(1);
    const thanks = page.slice(page.indexOf("data-check-in-thanks"), page.indexOf("</noscript>"));
    expect(thanks).toContain("href={GOOGLE_REVIEW_URL}");
    const low = thanks.slice(thanks.indexOf("data-check-in-low"), thanks.indexOf("</p>", thanks.indexOf("data-check-in-low")));
    expect(low).not.toMatch(/google/i);
  });

  it("the script reveals the thank-you for every rating and uses the rating only for the low-rating line", () => {
    // Every line of code (comments dropped) that reads the rating, apart from collecting and sending it.
    const code = script.replace(/\/\*[\s\S]*?\*\//g, "").split("\n").filter((l) => !/^\s*\/\//.test(l));
    const ratingUses = code.filter((l) => /\brating\b/.test(l) && !/name="rating"|value\('rating'\)|ci-rating-err|^\s*rating,$/.test(l));
    expect(ratingUses.map((l) => l.trim())).toEqual(["if (low) low.hidden = !(rating <= lowMax);"]);
    expect(script).toContain("thanks.hidden = false;");
    // The link lives only in the server HTML; the script never builds or hides it.
    expect(script).not.toMatch(/share\.google|href/);
  });

  it("the API answers every rating the same way", async () => {
    const replies = [];
    for (const rating of [1, 2, 3, 4, 5]) {
      const res = await POST(req({ ...valid, rating }, `198.51.100.${rating}`));
      replies.push({ status: res.status, body: await res.json() });
    }
    expect(new Set(replies.map((r) => JSON.stringify(r))).size).toBe(1);
    expect(replies[0]).toEqual({ status: 200, body: { ok: true } });
  });
});

describe("/check-in: copy rules", () => {
  it("has no em dashes, never says free, offers no incentive", () => {
    for (const f of FILES) {
      const t = read(f);
      expect({ f, emDash: /—|&mdash;|\\u2014/.test(t) }).toEqual({ f, emDash: false });
      expect({ f, free: t.match(/\bfree\b[^\n]{0,30}/gi) }).toEqual({ f, free: null });
      expect({ f, incentive: /discount|gift card|coupon|reward|\bprize|in exchange|\bcredit\b/i.test(t) }).toEqual({ f, incentive: false });
    }
  });

  it("asks for an honest review and welcomes any opinion", () => {
    expect(page).toMatch(/an honest review on Google/);
    expect(page).toMatch(/Whatever you thought, it is welcome there too/);
    expect(page).toMatch(/Anything we should fix or do better\?/);
  });

  it("is kept out of search and the sitemap", () => {
    expect(page).toMatch(/robots: \{ index: false, follow: false/);
    expect(sitemap().map((e) => new URL(e.url).pathname)).not.toContain("/check-in");
  });

  it("keeps the shared header and footer but drops Rose's dock", () => {
    const credits = read("content/rose/credits.html");
    const out = withoutRoseDock(credits);
    expect(out).not.toContain('class="rose-dock"');
    expect(out).not.toContain("data-dock-me");
    expect(out).toContain("</footer>");
    expect(out).toContain('href="/accessibility"');
  });
});

describe("/api/check-in", () => {
  it("emails Ron the answers with the privacy text version, replying to the client", async () => {
    const res = await POST(req(valid));
    expect(res.status).toBe(200);
    expect(send).toHaveBeenCalledTimes(1);
    const mail = send.mock.calls[0][0] as { to: string[]; replyTo: string; subject: string; html: string; text: string };
    expect(mail.to).toEqual(["info@redrosetechnologies.com"]);
    expect(mail.replyTo).toBe("pat@example.com");
    expect(mail.subject).toBe("Needs a call: Client check-in 2/5 from Pat Client");
    expect(mail.text).toContain("The contact form was slow.");
    expect(mail.text).toContain(CHECK_IN_PRIVACY_VERSION);
    expect(mail.text).toContain(CHECK_IN_PRIVACY_TEXT);
  });

  it("sends to CHECK_IN_ALERT_TO when it is set", async () => {
    process.env.CHECK_IN_ALERT_TO = "owner@example.com";
    await POST(req(valid));
    expect((send.mock.calls[0][0] as { to: string[] }).to).toEqual(["owner@example.com"]);
  });

  it("escapes the client's words in the email", () => {
    const c = checkInSchema.parse({ ...valid, name: "<b>Pat</b>", feedback: "<script>x</script>" });
    const { html, subject } = checkInEmail(c, { receivedAt: "2026-12-14T00:00:00.000Z", ip: "1.2.3.4" });
    expect(html).not.toContain("<script>");
    expect(html).not.toContain("<b>Pat</b>");
    expect(subject).not.toMatch(/[\r\n]/);
  });

  it("refuses a missing rating, a rating out of range, or no name or email", async () => {
    for (const body of [{ ...valid, rating: undefined }, { ...valid, rating: 0 }, { ...valid, rating: 6 }, { ...valid, name: "" }, { ...valid, email: "nope" }]) {
      const res = await POST(req(body));
      expect(res.status).toBe(400);
    }
    expect(send).not.toHaveBeenCalled();
  });

  it("drops a filled honeypot silently", async () => {
    const res = await POST(req({ ...valid, website: "http://spam.example" }));
    expect(await res.json()).toEqual({ ok: true });
    expect(send).not.toHaveBeenCalled();
  });

  it("rate limits one address after five check-ins in 15 minutes", async () => {
    const statuses = [];
    for (let i = 0; i < 6; i++) statuses.push((await POST(req(valid, "192.0.2.50"))).status);
    expect(statuses).toEqual([200, 200, 200, 200, 200, 429]);
  });

  it("tells the client it was not sent when the email fails and there is no database", async () => {
    send.mockResolvedValueOnce({ data: null as never, error: { message: "down" } });
    const res = await POST(req(valid));
    expect(res.status).toBe(502);
    expect((await res.json()).error).toMatch(/Not sent/);
  });
});
