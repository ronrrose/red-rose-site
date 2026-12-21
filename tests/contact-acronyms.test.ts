import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

/**
 * The contact form's gibberish filter silently dropped any message with an all-caps word of four or more
 * letters, so a practice that picked "HIPAA paperwork" on the homepage checkup got "Your checkup request
 * is in" and nobody heard about it (found by a live test, 2026-12-21). Acronyms are not random strings.
 */
delete process.env.RECAPTCHA_SECRET_KEY;
delete process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY;

const send = vi.fn(async (_: unknown) => ({ data: { id: "test" }, error: null as null | { message: string } }));
vi.mock("resend", () => ({
  Resend: class {
    emails = { send: (a: unknown) => send(a) };
  },
}));
vi.mock("@/lib/leads/create-lead", () => ({ createLead: vi.fn(async () => ({ ok: true })) }));

import { POST } from "@/app/api/contact/route";

let n = 0;
function req(message: string) {
  n += 1;
  const ip = `198.51.100.${n}`;
  return new NextRequest("http://localhost/api/contact", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": ip, "x-real-ip": ip },
    body: JSON.stringify({ firstName: "Pat", lastName: "Client", email: "pat@example.com", businessType: "Dental", message, website: "" }),
  });
}
const teamEmails = () => send.mock.calls.filter(([a]) => JSON.stringify(a).includes("info@redrosetechnologies.com")).length;

beforeEach(() => {
  send.mockClear();
  process.env.RESEND_API_KEY = "re_test";
});

describe("contact form: acronyms are not gibberish", () => {
  for (const worry of ["Email and phishing", "Ransomware and backups", "HIPAA paperwork", "Slow or broken IT"]) {
    it(`emails the team for the homepage answer "${worry}"`, async () => {
      const res = await POST(req(`Practice type: Dental\nComputers: 6 to 15\nBiggest worry: ${worry}`));
      expect(res.status).toBe(200);
      expect(teamEmails()).toBe(1);
    });
  }

  it("emails the team when a practice writes acronyms in its own words", async () => {
    const res = await POST(req("Practice: Smile DDS\nWhat to look at first: HIPAA risk assessment and our EHR backups"));
    expect(res.status).toBe(200);
    expect(teamEmails()).toBe(1);
  });

  it("still drops random mixed-case strings", async () => {
    const res = await POST(req("HqM4mlF2jO LJbNzwRQkVA4cM9IDL39NRa"));
    expect(res.status).toBe(200);
    expect(teamEmails()).toBe(0);
  });
});
