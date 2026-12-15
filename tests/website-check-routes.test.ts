import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

/**
 * Route-level tests for the Complimentary Practice Website Check: the
 * authorization checkbox, the guards, the rate limits, the signed result and
 * the emailed report. The engine is a stub, Resend is a fake and createLead
 * is a spy, so nothing here touches the network or a database. The store is
 * the in-memory one (no DATABASE_URL), whose limits match the Postgres one.
 */

const runWebsiteCheck = vi.fn();
vi.mock("@/lib/website-check/scan", () => ({
  runWebsiteCheck: (...a: unknown[]) => runWebsiteCheck(...a),
}));

type SendArgs = {
  from: string;
  to: string[];
  replyTo?: string;
  subject: string;
  html: string;
  text?: string;
  attachments?: Array<{ filename: string; content: Buffer }>;
};
const send = vi.fn(async (_m: SendArgs): Promise<{ data: { id: string } | null; error: { message: string } | null }> => ({
  data: { id: "re_test" },
  error: null,
}));
vi.mock("resend", () => ({
  Resend: class {
    emails = { send: (m: SendArgs) => send(m) };
  },
}));

const createLead = vi.fn();
vi.mock("@/lib/leads/create-lead", async (orig) => ({
  ...(await orig<typeof import("@/lib/leads/create-lead")>()),
  createLead: (...a: unknown[]) => createLead(...a),
}));

import { POST as scan } from "@/app/api/website-check/scan/route";
import { POST as report } from "@/app/api/website-check/report/route";
import { getStore, resetStoreCache } from "@/lib/security-check/store";
import { signResult, verifyResult } from "@/lib/security-check/tokens";
import { CONTACT_EMAIL } from "@/lib/site-config";
import {
  SITE_AUTHORIZATION_TEXT,
  SITE_AUTHORIZATION_VERSION,
  SITE_CHECK_LABELS,
  SITE_CHECK_ORDER,
  SITE_CHECK_WEIGHTS,
  SITE_RESULT_DISCLAIMER,
  type WebsiteCheckResult,
} from "@/lib/website-check/types";

function sampleResult(host = "smiledental.com", scannedAt = new Date().toISOString()): WebsiteCheckResult {
  return {
    version: 1,
    kind: "website",
    host,
    domain: host.replace(/^www\./, ""),
    scannedAt,
    score: 72,
    grade: "C",
    checks: SITE_CHECK_ORDER.map((id) => ({
      id,
      label: SITE_CHECK_LABELS[id],
      status: id === "privacy" ? "fail" : "pass",
      weight: SITE_CHECK_WEIGHTS[id],
      summary: id === "privacy" ? "A tracking tool loads on the booking page." : "No problems found.",
      details: id === "privacy" ? ["Meta Pixel on the booking page"] : [],
      findings: [],
    })),
    findings: [
      {
        id: "trackers_on_booking",
        severity: "fail",
        check: "privacy",
        title: "A tracking tool loads on the booking page",
        why: "Booking pages can reveal that a person is a patient.",
        fix: "Remove the tracking tool from booking and portal pages.",
        detail: "Meta Pixel on the booking page",
      },
      {
        id: "schema_missing",
        severity: "warn",
        check: "findability",
        title: "No structured business details",
        why: "Search engines and AI answers read structured details first.",
        fix: "Add LocalBusiness structured data with your name, address and phone.",
      },
    ],
    strengths: [],
    pages: [
      { kind: "home", path: "/", status: 200, bytes: 250_000, trackers: [] },
      { kind: "booking", path: "/book", status: 200, bytes: 120_000, trackers: ["Meta Pixel"] },
    ],
    externalBooking: ["portal.example-booking.com"],
    speed: {
      source: "pagespeed",
      performance: 48,
      accessibility: 81,
      seo: 90,
      lcpMs: 4200,
      cls: 0.12,
      tbtMs: 610,
      field: { lcpMs: 3100, inpMs: 240, cls: 0.05 },
      failingAudits: [{ id: "image-alt", title: "Image elements do not have [alt] attributes" }],
    },
    requests: [
      { method: "GET", url: `https://${host}/`, status: 200 },
      { method: "GET", url: `https://${host}/book`, status: 200 },
    ],
    pageUrl: `https://${host}/`,
  };
}

function post(path: string, body: unknown, ip = "203.0.113.10", headers: Record<string, string> = {}) {
  return new NextRequest(`http://localhost${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": ip, host: "localhost", "user-agent": "vitest", ...headers },
    body: JSON.stringify(body),
  });
}

/** Every visitor-facing sentence a route returned, checked against the copy rules at the end. */
const said: string[] = [];
async function read(res: Response): Promise<Record<string, unknown>> {
  const body = (await res.json()) as Record<string, unknown>;
  for (const k of ["error", "message"]) if (typeof body[k] === "string") said.push(body[k] as string);
  return body;
}

const runScan = (body: unknown, ip?: string, headers?: Record<string, string>) => scan(post("/api/website-check/scan", body, ip, headers));
const runReport = (body: unknown, ip?: string, headers?: Record<string, string>) => report(post("/api/website-check/report", body, ip, headers));

const lead = { name: "Pat Lee", practice: "Smile Dental", email: "pat@smiledental.com", phone: "(941) 555-0123", role: "Office manager" };

function signed(r: WebsiteCheckResult = sampleResult()) {
  return { result: r, signature: signResult(JSON.stringify(r)) };
}

beforeEach(() => {
  delete process.env.DATABASE_URL;
  delete process.env.VERCEL_ENV;
  delete process.env.SECURITY_CHECK_ALLOW_MEMORY;
  delete process.env.SECURITY_CHECK_SECRET;
  delete process.env.SECURITY_CHECK_ALERT_TO;
  delete process.env.CRON_SECRET;
  process.env.ADMIN_SESSION_SECRET = "test-secret-at-least-sixteen-chars";
  process.env.RESEND_API_KEY = "re_test_key";
  resetStoreCache();
  vi.clearAllMocks();
  runWebsiteCheck.mockReset();
  runWebsiteCheck.mockImplementation(async (h: string) => ({ ok: true, result: sampleResult(h) }));
  createLead.mockReset();
  createLead.mockResolvedValue({ ok: true, contactId: "c-1", created: true, deduped: false });
  send.mockImplementation(async () => ({ data: { id: "re_test" }, error: null }));
});
afterEach(() => {
  delete process.env.VERCEL_ENV;
  delete process.env.RESEND_API_KEY;
});

describe("scan: guards", () => {
  it("refuses a cross-site POST", async () => {
    const res = await runScan({ domain: "smiledental.com", authorized: true }, "203.0.113.50", { origin: "https://evil.example.net" });
    expect(res.status).toBe(403);
    expect(await read(res)).toMatchObject({ ok: false });
    expect(runWebsiteCheck).not.toHaveBeenCalled();
  });

  it("requires the box: missing, false or a truthy non-boolean is refused and nothing is checked", async () => {
    for (const authorized of [undefined, false, "true", 1]) {
      const res = await runScan({ domain: "smiledental.com", authorized });
      expect(res.status).toBe(400);
      const body = await read(res);
      expect(body.ok).toBe(false);
      expect(body.error).toMatch(/Tick the box to confirm you own or manage this website/);
    }
    expect(runWebsiteCheck).not.toHaveBeenCalled();
  });

  it.each(["http://169.254.169.254/latest", "localhost", "not a domain", "10.0.0.1", ""])("refuses the address %j before any limit or check", async (domain) => {
    const res = await runScan({ domain, authorized: true }, "192.0.2.30");
    expect(res.status).toBe(400);
    expect(await read(res)).toMatchObject({ ok: false, error: expect.any(String) });
    expect(runWebsiteCheck).not.toHaveBeenCalled();
  });

  it("refuses a body that is not the request shape", async () => {
    const res = await runScan({ domain: 42, authorized: true });
    expect(res.status).toBe(400);
    expect((await read(res)).error).toMatch(/website address/);
  });

  it("refuses a filled honeypot", async () => {
    const res = await runScan({ domain: "smiledental.com", authorized: true, website: "spam" });
    expect(res.status).toBe(400);
    expect(runWebsiteCheck).not.toHaveBeenCalled();
  });

  it("closes in production without the database, like the Security Check, unless memory mode is allowed", async () => {
    process.env.VERCEL_ENV = "production";
    const res = await runScan({ domain: "smiledental.com", authorized: true });
    expect(res.status).toBe(503);
    expect(await read(res)).toMatchObject({ ok: false, unavailable: true, error: expect.stringContaining("(941) 206-4709") });
    expect(runWebsiteCheck).not.toHaveBeenCalled();
    process.env.SECURITY_CHECK_ALLOW_MEMORY = "1";
    expect((await runScan({ domain: "smiledental.com", authorized: true })).status).toBe(200);
  });
});

describe("scan: success and engine outcomes", () => {
  it("returns ok, the result and a signature the report route will accept", async () => {
    const res = await runScan({ domain: "https://www.SmileDental.com/", authorized: true }, "198.51.100.23");
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    const body = (await res.json()) as { ok: boolean; result: WebsiteCheckResult; signature: string };
    expect(body.ok).toBe(true);
    expect(runWebsiteCheck).toHaveBeenCalledWith("www.smiledental.com");
    expect(body.result.host).toBe("www.smiledental.com");
    expect(typeof body.signature).toBe("string");
    expect(verifyResult(JSON.stringify(body.result), body.signature)).toBe(true);
  });

  it("without a database, emails the authorization record to the alert inbox", async () => {
    await runScan({ domain: "smiledental.com", authorized: true }, "198.51.100.24");
    await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(1));
    const m = send.mock.calls[0][0];
    expect(m.to).toEqual([CONTACT_EMAIL]);
    expect(m.subject).toMatch(/^Website check record: smiledental\.com/);
    for (const s of ["smiledental.com", "198.51.100.24", "vitest", SITE_AUTHORIZATION_VERSION]) expect(m.html).toContain(s);
    expect(m.html).toContain(SITE_AUTHORIZATION_TEXT.replace(/'/g, "&#39;"));
  });

  it("returns a null signature when no signing key is configured", async () => {
    delete process.env.ADMIN_SESSION_SECRET;
    const body = (await (await runScan({ domain: "smiledental.com", authorized: true })).json()) as { ok: boolean; signature: unknown };
    expect(body).toMatchObject({ ok: true, signature: null });
  });

  it.each([
    ["refused", 422],
    ["not_found", 400],
    ["invalid_target", 400],
  ] as const)("maps an engine %s to %i with its message", async (reason, status) => {
    runWebsiteCheck.mockImplementationOnce(async () => ({ ok: false, reason, message: "We could not reach that website." }));
    const res = await runScan({ domain: "smiledental.com", authorized: true });
    expect(res.status).toBe(status);
    expect(await read(res)).toEqual({ ok: false, error: "We could not reach that website." });
  });

  it("answers a crash with a calm 503 and no stack trace", async () => {
    runWebsiteCheck.mockImplementationOnce(async () => {
      throw new Error("ECONNRESET at secret/internal/path.ts:12");
    });
    const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const res = await runScan({ domain: "smiledental.com", authorized: true });
    spy.mockRestore();
    expect(res.status).toBe(503);
    const text = await res.text();
    expect(text).not.toMatch(/ECONNRESET|path\.ts|at /);
    expect(JSON.parse(text)).toEqual({ ok: false, error: "The check could not run just now. Please try again in a few minutes." });
  });
});

describe("scan: rate limits (memory store)", () => {
  it("allows 3 checks per IP per hour and refuses the 4th with Retry-After", async () => {
    const ip = "203.0.113.77";
    for (const d of ["a-dental.com", "b-dental.com", "c-dental.com"]) {
      expect((await runScan({ domain: d, authorized: true }, ip)).status).toBe(200);
    }
    const fourth = await runScan({ domain: "d-dental.com", authorized: true }, ip);
    expect(fourth.status).toBe(429);
    expect(Number(fourth.headers.get("retry-after"))).toBeGreaterThan(3500);
    expect((await read(fourth)).error).toMatch(/3 website checks an hour\. Try again in \d+ minutes\./);
    expect(runWebsiteCheck).toHaveBeenCalledTimes(3);
    expect((await runScan({ domain: "d-dental.com", authorized: true }, "203.0.113.78")).status).toBe(200);
  });

  it("checks each website at most 3 times in 24 hours, whoever asks, counting www and the bare name together", async () => {
    for (const [d, ip] of [["smile.com", "192.0.2.1"], ["www.smile.com", "192.0.2.2"], ["smile.com", "192.0.2.3"]]) {
      expect((await runScan({ domain: d, authorized: true }, ip)).status).toBe(200);
    }
    const fourth = await runScan({ domain: "www.smile.com", authorized: true }, "192.0.2.4");
    expect(fourth.status).toBe(429);
    expect(Number(fourth.headers.get("retry-after"))).toBeGreaterThan(86_000);
    expect((await read(fourth)).error).toMatch(/checked 3 times in the last 24 hours.*about 24 hours.*\(941\) 206-4709/);
    expect(runWebsiteCheck).toHaveBeenCalledTimes(3);
    expect((await runScan({ domain: "other-dental.com", authorized: true }, "192.0.2.4")).status).toBe(200);
  });

  it("does not share its allowance with the Security Check", async () => {
    const store = await getStore();
    for (let i = 0; i < 5; i++) await store.takeSlot("scan-ip", "192.0.2.50", 3, 3600_000);
    expect((await runScan({ domain: "smiledental.com", authorized: true }, "192.0.2.50")).status).toBe(200);
  });
});

describe("report: the signed result", () => {
  it("refuses a cross-site POST", async () => {
    const res = await runReport({ ...signed(), ...lead }, "203.0.113.50", { origin: "https://evil.example.net" });
    expect(res.status).toBe(403);
    expect(send).not.toHaveBeenCalled();
  });

  it("refuses a tampered result", async () => {
    const r = sampleResult();
    const sig = signResult(JSON.stringify(r));
    const res = await runReport({ result: { ...r, score: 99, grade: "A" }, signature: sig, ...lead });
    expect(res.status).toBe(410);
    expect(await read(res)).toEqual({ ok: false, error: "That check has expired. Please run the check again to get your report." });
    expect(send).not.toHaveBeenCalled();
    expect(createLead).not.toHaveBeenCalled();
  });

  it("refuses an expired signature, a missing one, and any result when no signing key is configured", async () => {
    const r = sampleResult();
    const old = signResult(JSON.stringify(r), Date.now() - 25 * 3600_000);
    expect((await runReport({ result: r, signature: old, ...lead }, "198.51.100.60")).status).toBe(410);
    expect((await runReport({ result: r, signature: null, ...lead }, "198.51.100.61")).status).toBe(410);
    const good = signed(r);
    delete process.env.ADMIN_SESSION_SECRET;
    expect((await runReport({ ...good, ...lead }, "198.51.100.62")).status).toBe(410);
    expect(send).not.toHaveBeenCalled();
  });

  it("refuses another feature's signed result", async () => {
    const securityShaped = {
      version: 1, host: "smiledental.com", domain: "smiledental.com", scannedAt: new Date().toISOString(), score: 80, grade: "B",
      checks: [], findings: [], strengths: [], requests: [], pageUrl: null,
    };
    const res = await runReport({ result: securityShaped, signature: signResult(JSON.stringify(securityShaped)), ...lead });
    expect(res.status).toBe(410);
    expect(send).not.toHaveBeenCalled();
  });
});

describe("report: validation", () => {
  it.each([
    ["name", "Bob 1234"],
    ["name", "<b>Bob</b>"],
    ["name", ""],
    ["practice", "Visit evil.example now"],
    ["practice", "Call 800 555 0199"],
    ["practice", "x"],
    ["email", "not-an-email"],
    ["email", ""],
    ["phone", "call me maybe"],
    ["phone", "123"],
    ["role", "Chief of everything"],
    ["role", undefined],
  ])("refuses a %s of %j and names the field", async (field, value) => {
    const res = await runReport({ ...signed(), ...lead, [field]: value });
    expect(res.status).toBe(400);
    const body = await read(res);
    expect(body).toMatchObject({ ok: false, field, error: expect.any(String) });
    expect(send).not.toHaveBeenCalled();
    expect(createLead).not.toHaveBeenCalled();
  });

  it("accepts an empty phone and a phone with an extension", async () => {
    expect((await runReport({ ...signed(sampleResult("a-dental.com")), ...lead, email: "a@a-dental.com", phone: "" }, "198.51.100.70")).status).toBe(200);
    expect((await runReport({ ...signed(sampleResult("b-dental.com")), ...lead, email: "b@b-dental.com", phone: "+1 941-555-0123 ext 12" }, "198.51.100.71")).status).toBe(200);
  });

  it("refuses a filled honeypot without naming a field", async () => {
    const res = await runReport({ ...signed(), ...lead, website: "spam" });
    expect(res.status).toBe(400);
    const body = await read(res);
    expect(body.field).toBeUndefined();
    expect(send).not.toHaveBeenCalled();
  });

  it("refuses a body that is not JSON", async () => {
    const res = await report(
      new NextRequest("http://localhost/api/website-check/report", { method: "POST", headers: { host: "localhost" }, body: "not json" })
    );
    expect(res.status).toBe(400);
    expect(await read(res)).toMatchObject({ ok: false });
  });

  it("closes in production without the database", async () => {
    process.env.VERCEL_ENV = "production";
    const res = await runReport({ ...signed(), ...lead });
    expect(res.status).toBe(503);
    expect(await read(res)).toMatchObject({ ok: false, unavailable: true });
    expect(send).not.toHaveBeenCalled();
  });
});

describe("report: success", () => {
  it("emails the PDF to the visitor, alerts the inbox, adds the lead and answers ok", async () => {
    const r = sampleResult();
    const res = await runReport({ ...signed(r), ...lead, email: " Pat@SmileDental.com " }, "198.51.100.80");
    expect(res.status).toBe(200);
    expect(await read(res)).toEqual({
      ok: true,
      message: "Your report is on its way to pat@smiledental.com. A member from our team will reach out to go through it with you.",
    });

    expect(send).toHaveBeenCalledTimes(2);
    const [toVisitor, alert] = send.mock.calls.map((c) => c[0]);
    expect(toVisitor.to).toEqual(["pat@smiledental.com"]);
    expect(toVisitor.subject).toBe("Your website check for smiledental.com: grade C");
    expect(toVisitor.html).toContain(SITE_RESULT_DISCLAIMER);
    expect(toVisitor.text).toContain("A member from our team will reach out");
    expect(toVisitor.attachments?.[0].filename).toBe("website-check-smiledental.com.pdf");
    expect(toVisitor.attachments?.[0].content.subarray(0, 5).toString()).toBe("%PDF-");

    expect(alert.to).toEqual([CONTACT_EMAIL]);
    expect(alert.replyTo).toBe("pat@smiledental.com");
    expect(alert.subject).toBe("Website check lead: Smile Dental (smiledental.com, grade C, 72/100)");
    for (const s of ["Pat Lee", "(941) 555-0123", "Office manager", "sent (re_test)", "198.51.100.80", SITE_AUTHORIZATION_VERSION]) {
      expect(alert.html).toContain(s);
    }
    expect(alert.attachments?.[0].filename).toBe("website-check-smiledental.com.pdf");

    expect(createLead).toHaveBeenCalledTimes(1);
    expect(createLead).toHaveBeenCalledWith({
      source: "website_check",
      name: "Pat Lee",
      email: "pat@smiledental.com",
      phone: "(941) 555-0123",
      company: "Smile Dental",
      role: "Office manager",
      summary:
        "Website check: grade C (72) for smiledental.com. Top findings: A tracking tool loads on the booking page; No structured business details. Phone speed score 48.",
      pageUrl: "https://smiledental.com/",
      activityType: "form",
      activityDirection: "inbound",
      consentSms: false,
    });
  });

  it("sends alerts to SECURITY_CHECK_ALERT_TO when it is set", async () => {
    process.env.SECURITY_CHECK_ALERT_TO = "leads@redrosetechnologies.com";
    await runReport({ ...signed(), ...lead }, "198.51.100.81");
    expect(send.mock.calls[1][0].to).toEqual(["leads@redrosetechnologies.com"]);
  });

  it("a CRM failure never blocks the report", async () => {
    createLead.mockRejectedValueOnce(new Error("db down"));
    const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const res = await runReport({ ...signed(), ...lead }, "198.51.100.82");
    await new Promise((r) => setTimeout(r, 0));
    spy.mockRestore();
    expect(res.status).toBe(200);
  });

  it("still sends the report a suppressed address asked for, as the Security Check does, and tells the team", async () => {
    const store = await getStore();
    await store.suppress("pat@smiledental.com", "test");
    const res = await runReport({ ...signed(), ...lead }, "198.51.100.83");
    expect(res.status).toBe(200);
    expect(await read(res)).toEqual({
      ok: true,
      message: "Your report is on its way to pat@smiledental.com. A member from our team will reach out to go through it with you.",
    });
    expect(send).toHaveBeenCalledTimes(2);
    const recipients = send.mock.calls.map((c) => c[0].to);
    expect(recipients).toContainEqual(["pat@smiledental.com"]);
    const alert = send.mock.calls.find((c) => JSON.stringify(c[0].to) === JSON.stringify([CONTACT_EMAIL]))![0];
    expect(alert.html).toContain("unsubscribed from marketing");
    expect(createLead).toHaveBeenCalledTimes(1);
  });

  it("says so when the report email fails, and the team still gets the request", async () => {
    send.mockImplementationOnce(async () => ({ data: null, error: { message: "rejected" } }));
    const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const res = await runReport({ ...signed(), ...lead }, "198.51.100.84");
    spy.mockRestore();
    expect(res.status).toBe(502);
    expect((await read(res)).error).toBe("We could not send the report just now. Our team has your request and will email it to you.");
    expect(send.mock.calls[1][0].html).toContain("FAILED: rejected");
    expect(createLead).toHaveBeenCalledTimes(1);
  });
});

describe("report: rate limits (memory store)", () => {
  it("emails any one address at most twice a day, whatever the result", async () => {
    for (const [i, expected] of [[1, 200], [2, 200], [3, 429]] as const) {
      const res = await runReport({ ...signed(sampleResult(`site${i}.com`)), ...lead, email: "someone@example-mail.com" }, `198.51.100.${90 + i}`);
      expect(res.status).toBe(expected);
      if (expected === 429) {
        expect(Number(res.headers.get("retry-after"))).toBeGreaterThan(0);
        expect((await read(res)).error).toMatch(/already sent reports to this address today/);
      }
    }
  });

  it("emails one result at most twice", async () => {
    const body = signed();
    expect((await runReport({ ...body, ...lead, email: "a@smiledental.com" }, "198.51.100.101")).status).toBe(200);
    expect((await runReport({ ...body, ...lead, email: "b@smiledental.com" }, "198.51.100.102")).status).toBe(200);
    const third = await runReport({ ...body, ...lead, email: "c@smiledental.com" }, "198.51.100.103");
    expect(third.status).toBe(429);
    expect((await read(third)).error).toMatch(/already been emailed/);
  });

  it("allows 5 report requests per IP per hour", async () => {
    const ip = "198.51.100.110";
    for (let i = 1; i <= 5; i++) {
      expect((await runReport({ ...signed(sampleResult(`ip${i}.com`)), ...lead, email: `p${i}@ip${i}.com` }, ip)).status).toBe(200);
    }
    const sixth = await runReport({ ...signed(sampleResult("ip6.com")), ...lead, email: "p6@ip6.com" }, ip);
    expect(sixth.status).toBe(429);
    expect(Number(sixth.headers.get("retry-after"))).toBeGreaterThan(3500);
  });
});

describe("copy rules on every sentence the routes returned", () => {
  it("no exclamation marks, dashes, or the banned words", () => {
    expect(said.length).toBeGreaterThan(20);
    for (const s of said) {
      expect({ s, bad: /!|–|—|\bfree\b|certified|guarantee/i.test(s) }).toEqual({ s, bad: false });
    }
  });
});
