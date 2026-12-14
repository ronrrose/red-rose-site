import type { NextRequest } from "next/server";
import { z } from "zod";
import { waitUntil } from "@vercel/functions";
import { getStore } from "@/lib/security-check/store";
import { verifyResult } from "@/lib/security-check/tokens";
import { checkName, checkPractice } from "@/lib/security-check/lead-fields";
import { clientIp, ipRateKey, json, readJson, sameOrigin, unavailableInProduction } from "@/lib/security-check/http";
import { createLead } from "@/lib/leads/create-lead";
import { normalizeEmail } from "@/lib/phone";
import { PHONE_DISPLAY } from "@/lib/site-config";
import { buildWebsiteReportPdf } from "@/lib/website-check/pdf";
import { resultSummary, sendWebsiteLeadAlert, sendWebsiteReportEmail } from "@/lib/website-check/emails";
import {
  DAY_MS,
  HOUR_MS,
  SITE_BUCKETS,
  SITE_REPORTS_PER_IP_PER_HOUR,
  SITE_REPORTS_PER_RECIPIENT_PER_DAY,
  SITE_REPORTS_PER_RESULT,
  waitPhrase,
} from "@/lib/website-check/limits";
import {
  SITE_AUTHORIZATION_TEXT,
  SITE_AUTHORIZATION_VERSION,
  SITE_REPORT_ROLES,
  type WebsiteCheckResult,
  type WebsiteReportResponse,
} from "@/lib/website-check/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

type Field = "name" | "practice" | "email" | "phone" | "role";
const FIELDS: Field[] = ["name", "practice", "email", "phone", "role"];
const FIELD_MESSAGES: Record<Field, string> = {
  name: "Please enter your name.",
  practice: "Please enter your practice's name.",
  email: "Please enter a valid email address.",
  phone: "Please enter a phone number we can reach you on, or leave it blank.",
  role: "Please choose your role.",
};

const bodySchema = z.object({
  /** The result exactly as the scan route returned it, plus its signature. */
  result: z.unknown(),
  signature: z.string().max(200).nullable().optional(),
  name: z.string().trim().min(2).max(100),
  practice: z.string().trim().min(2).max(150),
  email: z.string().trim().min(5).max(254).email(),
  phone: z.string().trim().max(40).optional().default(""),
  role: z.enum(SITE_REPORT_ROLES),
  /** Honeypot. */
  website: z.string().max(200).optional(),
});

function fail(error: string, status: number, field?: Field, headers: Record<string, string> = {}) {
  const body: WebsiteReportResponse = field ? { ok: false, error, field } : { ok: false, error };
  return json(body, status, headers);
}

function tooMany(error: string, retryAfterSeconds: number) {
  return fail(error, 429, undefined, { "Retry-After": String(retryAfterSeconds) });
}

/** Digits, spaces and ( ) + - . with an optional extension; 7 to 15 digits. */
function phoneOk(raw: string): boolean {
  const m = /^([0-9+().\s-]+?)(?:\s*(?:ext\.?|x)\s*\d{1,6})?$/i.exec(raw);
  if (!m) return false;
  const digits = (m[1].match(/\d/g) ?? []).length;
  return digits >= 7 && digits <= 15;
}

/** The signature proves we made it; this proves it is a Website Check result and not another feature's. */
function isWebsiteResult(x: unknown): x is WebsiteCheckResult {
  if (!x || typeof x !== "object") return false;
  const r = x as Record<string, unknown>;
  return (
    r.kind === "website" &&
    r.version === 1 &&
    typeof r.host === "string" &&
    typeof r.scannedAt === "string" &&
    typeof r.score === "number" &&
    typeof r.grade === "string" &&
    Array.isArray(r.checks) &&
    Array.isArray(r.findings)
  );
}

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return fail("Refused.", 403);
  const parsed = bodySchema.safeParse(await readJson(req, 150_000));
  if (!parsed.success) {
    const field = FIELDS.find((f) => parsed.error.issues.some((i) => i.path[0] === f));
    if (field) return fail(FIELD_MESSAGES[field], 400, field);
    return fail("Please fill in your name, practice name, a valid email and your role.", 400);
  }
  const body = parsed.data;
  if (body.website) return fail("Something went wrong. Please try again.", 400);
  const name = checkName(body.name);
  if (!name.ok) return fail(name.message, 400, "name");
  const practice = checkPractice(body.practice);
  if (!practice.ok) return fail(practice.message, 400, "practice");
  const phone = body.phone || null;
  if (phone && !phoneOk(phone)) return fail(FIELD_MESSAGES.phone, 400, "phone");

  const ip = clientIp(req);
  const store = await getStore();
  if (unavailableInProduction(store)) {
    return json(
      {
        ok: false,
        unavailable: true,
        error: `The complimentary website check is temporarily unavailable. Call us at ${PHONE_DISPLAY} and we will go through your website with you.`,
      },
      503
    );
  }

  try {
    const slot = await store.takeSlot(SITE_BUCKETS.reportIp, ipRateKey(ip), SITE_REPORTS_PER_IP_PER_HOUR, HOUR_MS);
    if (!slot.allowed) {
      return tooMany(`Too many report requests. Try again in ${waitPhrase(slot.retryAfterSeconds)}.`, slot.retryAfterSeconds);
    }

    // The website check keeps no copy of its result, so the browser hands
    // back the signed one. Without a valid signature (tampered, older than a
    // day, or no signing key configured) nothing is sent.
    if (!verifyResult(JSON.stringify(body.result), body.signature) || !isWebsiteResult(body.result)) {
      return fail("That check has expired. Please run the check again to get your report.", 410);
    }
    const result = body.result;
    const email = normalizeEmail(body.email) ?? body.email.toLowerCase();

    // The address is not verified, so cap how often any one result, and any
    // one recipient, can be sent a report.
    const perResult = await store.takeSlot(SITE_BUCKETS.reportResult, `${result.host}|${result.scannedAt}`, SITE_REPORTS_PER_RESULT, DAY_MS);
    if (!perResult.allowed) {
      return tooMany("This result has already been emailed. Run the check again for a fresh report.", perResult.retryAfterSeconds);
    }
    const perRecipient = await store.takeSlot(SITE_BUCKETS.reportTo, email, SITE_REPORTS_PER_RECIPIENT_PER_DAY, DAY_MS);
    if (!perRecipient.allowed) {
      return tooMany("We have already sent reports to this address today. Please try again tomorrow.", perRecipient.retryAfterSeconds);
    }

    const pdf = await buildWebsiteReportPdf({ result, practice: practice.value, preparedFor: name.value });

    // The visitor asked for this report, so it is sent even to an address that
    // unsubscribed from marketing, as the Security Check does. The suppression
    // list stops marketing email; this check sends none.
    const suppressed = await store.isSuppressed(email);
    const sent: { ok: boolean; id?: string; error?: string } = await sendWebsiteReportEmail({
      to: email,
      name: name.value,
      practice: practice.value,
      result,
      pdf,
    });
    if (!sent.ok) console.error("website-check: report email failed:", sent.error ?? "unknown");

    const reportStatus = sent.ok
      ? `sent (${sent.id ?? "no id"})${suppressed ? "; this address unsubscribed from marketing, so no follow-up" : ""}`
      : `FAILED: ${sent.error ?? "unknown"}`;
    const alerted = await sendWebsiteLeadAlert({
      lead: { name: name.value, practice: practice.value, email, phone, role: body.role },
      result,
      requestIp: ip,
      storeKind: store.kind,
      reportStatus,
      authorizationText: SITE_AUTHORIZATION_TEXT,
      authorizationVersion: SITE_AUTHORIZATION_VERSION,
      pdf,
    });

    // Into the CRM in the background. A failure here never blocks the report.
    waitUntil(
      createLead({
        source: "website_check",
        name: name.value,
        email,
        phone,
        company: practice.value,
        role: body.role,
        summary: resultSummary(result),
        pageUrl: (result.pageUrl || `https://${result.host}/`).slice(0, 500),
        activityType: "form",
        activityDirection: "inbound",
        consentSms: false,
      })
        .then((lead) => {
          if (!lead.ok) console.error("website-check: createLead did not store the lead:", lead.reason);
        })
        .catch((err: unknown) => {
          console.error("website-check: createLead failed:", err instanceof Error ? err.message : "unknown");
        })
    );

    if (!sent.ok) {
      return fail(
        alerted
          ? "We could not send the report just now. Our team has your request and will email it to you."
          : "We could not send the report just now. Please try again in a few minutes.",
        502
      );
    }
    const ok: WebsiteReportResponse = {
      ok: true,
      message: `Your report is on its way to ${email}. A member from our team will reach out to go through it with you.`,
    };
    return json(ok);
  } catch (err) {
    console.error("website-check report failed:", err instanceof Error ? err.message : "unknown");
    return fail("We could not send the report just now. Please try again in a few minutes.", 503);
  }
}
