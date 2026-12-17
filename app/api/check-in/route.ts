import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { PHONE_DISPLAY } from "@/lib/site-config";
import { isDbConfigured } from "@/lib/db/client";
import { logEvent } from "@/lib/db/queries";
import {
  CHECK_IN_PRIVACY_TEXT,
  CHECK_IN_PRIVACY_VERSION,
  checkInAlertTo,
  checkInEmail,
  checkInSchema,
  checkInRateLimited,
} from "@/lib/check-in";
import { ipAddress } from "@vercel/functions";

/**
 * POST /api/check-in: a client's private check-in, sent to Ron.
 *
 * Same pipeline as /api/contact: zod validation, a honeypot, a per-IP rate
 * limit, and a Resend email to our own inbox. The answer is the same for every
 * rating ({ ok: true }), so nothing on the page can depend on how the client
 * rated us; the page shows every client the Google review button.
 */

const FAILED = `Not sent. Your answers are still here; try again, or call us at ${PHONE_DISPLAY}.`;

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || ipAddress(req) || "unknown";
  if (checkInRateLimited(ip)) {
    return NextResponse.json({ error: `Too many check-ins at once. Call us at ${PHONE_DISPLAY}.` }, { status: 429 });
  }

  const parsed = checkInSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Choose a rating from 1 to 5, and write your name and email." }, { status: 400 });
  }
  const checkIn = parsed.data;

  // A bot filled the hidden field: answer like a success so it does not retry.
  if (checkIn.website) return NextResponse.json({ ok: true });

  const receivedAt = new Date().toISOString();
  const record = {
    rating: checkIn.rating,
    feedback: checkIn.feedback,
    name: checkIn.name,
    email: checkIn.email,
    pageUrl: checkIn.pageUrl ?? null,
    receivedAt,
    ip,
    privacyVersion: CHECK_IN_PRIVACY_VERSION,
    privacyText: CHECK_IN_PRIVACY_TEXT,
  };

  // Our own database first, when there is one, so the record outlives the email.
  let stored = false;
  if (isDbConfigured()) {
    try {
      await logEvent({ source: "client_check_in", payload: record, processed: true });
      stored = true;
    } catch (error) {
      console.error("check-in: not stored in the database:", error);
    }
  }

  const key = process.env.RESEND_API_KEY;
  if (!key) {
    // Previews have no RESEND_API_KEY (production only), so the page can be tried
    // end to end there; the check-in is kept in the function log instead.
    if (process.env.VERCEL_ENV !== "production") {
      console.info("check-in (not emailed, no RESEND_API_KEY):", JSON.stringify(record));
      return NextResponse.json({ ok: true });
    }
    console.error("check-in: RESEND_API_KEY is missing in production", JSON.stringify(record));
    return stored ? NextResponse.json({ ok: true }) : NextResponse.json({ error: FAILED }, { status: 503 });
  }

  const { subject, html, text } = checkInEmail(checkIn, { receivedAt, ip });
  try {
    const { error } = await new Resend(key).emails.send({
      from: "Red Rose Technologies <noreply@redrosetechnologies.com>",
      to: [checkInAlertTo()],
      replyTo: checkIn.email,
      subject,
      html,
      text,
    });
    if (error) throw new Error(error.message);
  } catch (error) {
    console.error("check-in: email to Ron failed:", error, JSON.stringify(record));
    // Stored in the database: Ron can still read it, so the client is not asked to send again.
    if (!stored) return NextResponse.json({ error: FAILED }, { status: 502 });
  }

  return NextResponse.json({ ok: true });
}
