import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { z } from "zod";
import { PHONE_DISPLAY } from "@/lib/site-config";
import { createLead } from "@/lib/leads/create-lead";
import { SMS_CONSENT_TEXT } from "@/lib/consent";
import { ipAddress } from "@vercel/functions";

/**
 * Lazily construct the Resend client.
 *
 * Throwing at module scope broke every Preview build: Next evaluates route
 * modules while collecting page data, and RESEND_API_KEY is only set on
 * Production, so the client is built on first use instead.
 */
function getResend(): Resend {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    throw new Error("Missing RESEND_API_KEY environment variable");
  }
  return new Resend(key);
}

// In-memory rate limiting: 3 submissions per IP per 15 minutes
const submissionsByIp = new Map<string, number[]>();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_SUBMISSIONS = 3;

function rateLimit(ip: string): boolean {
  const now = Date.now();
  const windowStart = now - WINDOW_MS;
  const timestamps = (submissionsByIp.get(ip) || []).filter((t) => t > windowStart);
  timestamps.push(now);
  submissionsByIp.set(ip, timestamps);
  return timestamps.length <= MAX_SUBMISSIONS;
}

/**
 * Detect gibberish strings: random chars bots use for names/messages.
 * Checks consonant-to-vowel ratio, digit mixing, and uppercase randomness.
 */
function isGibberish(text: string): boolean {
  if (!text || text.length < 3) return false;
  const clean = text.replace(/\s+/g, "");
  if (clean.length < 3) return false;

  // High ratio of digits mixed with letters (e.g. "0Bx54gfKzc")
  const digits = (clean.match(/\d/g) || []).length;
  const letters = (clean.match(/[a-zA-Z]/g) || []).length;
  if (digits > 0 && letters > 0 && digits / clean.length > 0.2) return true;

  // Very low vowel ratio (e.g. "LJbNzwRQkVA4cM9IDL39NRa")
  const vowels = (clean.match(/[aeiouAEIOU]/g) || []).length;
  if (letters > 5 && vowels / letters < 0.15) return true;

  // Random uppercase in the middle of a word (e.g. "HqM4mlF2jO")
  const words = text.split(/\s+/);
  for (const word of words) {
    if (word.length < 4) continue;
    // An all-caps word is an acronym (HIPAA, MSP, CPAP), not a random string, so it is skipped.
    // "HIPAA paperwork" from the homepage checkup was being dropped as gibberish (2026-12-21).
    if (!/[a-z]/.test(word)) continue;
    const midCaps = (word.slice(1).match(/[A-Z]/g) || []).length;
    if (midCaps >= 2 && midCaps / word.length > 0.3) return true;
  }

  return false;
}

/** Check if a name looks like a real human name */
function isValidName(name: string): boolean {
  // Must be 2-50 chars, only letters, spaces, hyphens, apostrophes
  if (!/^[a-zA-ZÀ-ÿ' -]{2,50}$/.test(name)) return false;
  // Must not be gibberish
  if (isGibberish(name)) return false;
  return true;
}

/**
 * Request schema.
 *
 * Lengths are capped here so an oversized field is rejected before it reaches
 * the spam heuristics, the email template, or the database.
 */
const contactSchema = z.object({
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  email: z.string().min(3).max(254),
  phone: z.string().max(50).optional(),
  businessType: z.string().max(60).optional(),
  message: z.string().max(4000).optional(),
  recaptchaToken: z.string().max(4000).optional(),
  /** Hidden honeypot field. A real browser leaves it empty. */
  website: z.string().max(200).optional(),
  /** Unchecked by default in the form; true only if the visitor ticked it. */
  smsConsent: z.boolean().optional(),
  pageUrl: z.string().max(500).optional(),
  utm: z.record(z.string(), z.string().max(200)).optional(),
});

type ContactBody = z.infer<typeof contactSchema>;

/**
 * Known solicitors who fill in the form by hand or with outreach tools.
 *
 * They pass the honeypot and the gibberish checks because their names and
 * messages read like a person's. Taken from the info@ inbox (Mar to Dec 2026):
 * "Operators Capital" / "New York Savings" MSP-funding pitches from rotating
 * .co domains, jmailservice.com ad sellers, lenders and agencies. Matching
 * submissions are dropped silently (no CRM row, no email, no auto-reply).
 * Add to these lists when a new campaign shows up.
 */
const BLOCKED_EMAIL_DOMAINS = [
  "jmailservice.com",
  "heylending.com",
  "whatnotlab.com",
  "scalelogangrowth.com",
  "badoutdoors.com",
  "dumbofirm.co",
  "brookgrange.co",
  "bayrow.co",
  "caryagency.co",
  "cobblebrow.co",
  "auburnunion.co",
  "marltonadvisory.co",
  "odessapartners.co",
  "korper.nl",
  "networking4all.com",
];

/** Digits only, US numbers without the leading 1. */
const BLOCKED_PHONES = ["6313256351", "5187393131", "8054002077", "9294510548"];

/** Lowercase phrases from the campaigns' scripts. */
const BLOCKED_PHRASES = [
  "operators capital",
  "new york savings",
  "back managed it providers",
  "backs managed it providers",
  "backing managed it providers",
  "backing of businesses like yours",
  "targeted visitors",
  "showing up first whenever someone searches",
  "banner at the top of search results",
  "guaranteed traffic",
  "traffic estimates",
  "approve a line of credit",
];

function digitsOnly(s: string): string {
  const d = s.replace(/\D/g, "");
  return d.length === 11 && d.startsWith("1") ? d.slice(1) : d;
}

/** True when the submission matches a known solicitation campaign. */
function isKnownSolicitor(body: ContactBody): string | null {
  const domain = body.email.trim().toLowerCase().split("@").pop() || "";
  const blockedDomain = BLOCKED_EMAIL_DOMAINS.find((d) => domain === d || domain.endsWith("." + d));
  if (blockedDomain) return `email domain ${blockedDomain}`;

  const text = `${body.phone ?? ""} ${body.message ?? ""}`;
  const phones = [digitsOnly(body.phone ?? ""), digitsOnly(text)];
  const blockedPhone = BLOCKED_PHONES.find((p) => phones.some((d) => d.includes(p)));
  if (blockedPhone) return `phone ${blockedPhone}`;

  const lower = (body.message ?? "").toLowerCase().replace(/\s+/g, " ");
  const blockedPhrase = BLOCKED_PHRASES.find((p) => lower.includes(p));
  if (blockedPhrase) return `phrase "${blockedPhrase}"`;

  return null;
}

const RECAPTCHA_SECRET = process.env.RECAPTCHA_SECRET_KEY || "";
// NEXT_PUBLIC_ values are inlined at build time, on the server as well as in
// the browser, so this is exactly the site key the visitor's page was built
// with. Without it the page never loads reCAPTCHA and never sends a token.
const RECAPTCHA_SITE_KEY = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY || "";
/**
 * reCAPTCHA is enforced only when both halves are configured. With the secret
 * alone, every real submission arrives without a token and was rejected as
 * "Security verification failed": every lead lost, silently. Half a setup now
 * falls back to the honeypot, name and gibberish checks and the rate limit,
 * and says so once in the logs.
 */
const RECAPTCHA_ENFORCED = Boolean(RECAPTCHA_SECRET && RECAPTCHA_SITE_KEY);
const RECAPTCHA_THRESHOLD = 0.5;
let warnedHalfConfigured = false;

function warnIfHalfConfigured() {
  if (warnedHalfConfigured || RECAPTCHA_ENFORCED || (!RECAPTCHA_SECRET && !RECAPTCHA_SITE_KEY)) return;
  warnedHalfConfigured = true;
  console.warn(
    RECAPTCHA_SECRET
      ? "reCAPTCHA is half configured: RECAPTCHA_SECRET_KEY is set but NEXT_PUBLIC_RECAPTCHA_SITE_KEY was not in the build, so the form cannot send a token. Not enforcing reCAPTCHA until both are set (then redeploy)."
      : "reCAPTCHA is half configured: NEXT_PUBLIC_RECAPTCHA_SITE_KEY is set but RECAPTCHA_SECRET_KEY is missing, so tokens cannot be verified. Not enforcing reCAPTCHA until both are set."
  );
}

async function verifyRecaptcha(token: string): Promise<{ success: boolean; score: number }> {
  if (!RECAPTCHA_SECRET || !token) return { success: false, score: 0 };
  try {
    const res = await fetch("https://www.google.com/recaptcha/api/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: `secret=${encodeURIComponent(RECAPTCHA_SECRET)}&response=${encodeURIComponent(token)}`,
    });
    const data = await res.json();
    return { success: data.success === true, score: data.score ?? 0 };
  } catch {
    return { success: false, score: 0 };
  }
}

export async function POST(req: NextRequest) {
  warnIfHalfConfigured();
  try {
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      ipAddress(req) ||
      "unknown";
    if (!rateLimit(ip)) {
      return NextResponse.json(
        { error: "Too many submissions, slow down." },
        { status: 429 }
      );
    }

    const parsed = contactSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: "First name, last name, and email are required." },
        { status: 400 }
      );
    }
    const body: ContactBody = parsed.data;

    if (!body.firstName.trim() || !body.lastName.trim() || !body.email.trim()) {
      return NextResponse.json(
        { error: "First name, last name, and email are required." },
        { status: 400 }
      );
    }

    // Basic email format check
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    // Honeypot check — if the hidden "website" field is filled, it's a bot
    if (body.website) {
      // Silently accept so the bot thinks it succeeded
      return NextResponse.json({ success: true });
    }

    // Name validation — reject gibberish names (e.g. "0Bx54gfKzc TTKX3zau30")
    if (!isValidName(body.firstName.trim()) || !isValidName(body.lastName.trim())) {
      // Silently accept so the bot thinks it succeeded
      console.warn(`Spam blocked (bad name): "${body.firstName} ${body.lastName}" from ${ip}`);
      return NextResponse.json({ success: true });
    }

    // Message gibberish check (e.g. "EyFcrFhZMDkoB0dkzRiHMfYN54AHylZZocNe...")
    if (body.message && isGibberish(body.message)) {
      console.warn(`Spam blocked (gibberish message) from ${ip}`);
      return NextResponse.json({ success: true });
    }

    // Known solicitation campaigns: silently accept so they do not retry
    const solicitor = isKnownSolicitor(body);
    if (solicitor) {
      console.warn(`Spam blocked (known solicitor: ${solicitor}) from ${ip}`);
      return NextResponse.json({ success: true });
    }

    // reCAPTCHA v3 verification (only when both keys are configured)
    if (RECAPTCHA_ENFORCED) {
      if (!body.recaptchaToken) {
        return NextResponse.json(
          { error: "Security verification failed. Please refresh and try again." },
          { status: 400 }
        );
      }
      const captcha = await verifyRecaptcha(body.recaptchaToken);
      if (!captcha.success || captcha.score < RECAPTCHA_THRESHOLD) {
        console.warn(`reCAPTCHA failed: success=${captcha.success}, score=${captcha.score}, ip=${ip}`);
        return NextResponse.json(
          { error: "Security verification failed. Please try again." },
          { status: 403 }
        );
      }
    }

    // Reject very short or very long messages
    if (body.message && (body.message.length < 10 || body.message.length > 4000)) {
      return NextResponse.json(
        { error: "Invalid message length" },
        { status: 400 }
      );
    }

    // Silently drop obvious spam (many links)
    const linkCount = (body.message?.match(/https?:\/\//gi) || []).length;
    if (linkCount > 3) {
      return NextResponse.json({ success: true });
    }

    /*
     * Store the lead before sending anything.
     *
     * createLead writes to our own database first and mirrors to Quo in the
     * background, so a Quo or Resend outage cannot lose the submission. It is
     * awaited because the write is fast and we want the lead recorded even if
     * Resend then throws.
     */
    const leadResult = await createLead({
      source: "website_form",
      name: `${body.firstName.trim()} ${body.lastName.trim()}`.trim(),
      phone: body.phone ?? null,
      email: body.email.trim(),
      company: null,
      summary: buildLeadSummary(body),
      pageUrl: body.pageUrl ?? req.headers.get("referer"),
      utm: body.utm ?? null,
      consentSms: body.smsConsent === true,
      consentText: body.smsConsent === true ? SMS_CONSENT_TEXT : null,
      consentIp: body.smsConsent === true ? ip : null,
      activityType: "form",
      activityDirection: "inbound",
    });

    if (!leadResult.ok) {
      // The visitor still gets their confirmation email below; losing the CRM
      // row is our problem to fix, not a reason to make them submit twice.
      console.error(`contact form: lead not stored (${leadResult.reason})`);
    }

    // Sanitize inputs for HTML email
    const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    const safe = {
      firstName: esc(body.firstName.trim()),
      lastName: esc(body.lastName.trim()),
      email: esc(body.email.trim()),
      phone: body.phone ? esc(body.phone.trim()) : "",
      message: body.message ? esc(body.message.trim()) : "",
    };

    // Escaped like every other field: an unknown value is visitor-supplied text.
    const businessDisplay = body.businessType
      ? BUSINESS_LABELS[body.businessType] || esc(body.businessType)
      : "Not specified";

    // Send notification to the team inbox
    await getResend().emails.send({
      from: "Red Rose Technologies <noreply@redrosetechnologies.com>",
      to: ["info@redrosetechnologies.com"],
      replyTo: body.email,
      subject: `New Contact: ${safe.firstName} ${safe.lastName}`,
      html: `
        <div style="font-family:system-ui,sans-serif;max-width:600px;margin:0 auto;">
          <h2 style="color:#8b1a1a;margin-bottom:4px;">New Contact Form Submission</h2>
          <p style="color:#666;font-size:14px;margin-top:0;">From redrosetechnologies.com</p>
          <hr style="border:none;border-top:1px solid #e5e5e5;margin:16px 0;" />
          <table style="width:100%;font-size:14px;border-collapse:collapse;">
            <tr><td style="padding:8px 0;color:#666;width:140px;">Name</td><td style="padding:8px 0;font-weight:600;">${safe.firstName} ${safe.lastName}</td></tr>
            <tr><td style="padding:8px 0;color:#666;">Email</td><td style="padding:8px 0;"><a href="mailto:${safe.email}">${safe.email}</a></td></tr>
            <tr><td style="padding:8px 0;color:#666;">Phone</td><td style="padding:8px 0;">${safe.phone || "Not provided"}</td></tr>
            <tr><td style="padding:8px 0;color:#666;">Business Type</td><td style="padding:8px 0;">${businessDisplay}</td></tr>
          </table>
          ${safe.message ? `<hr style="border:none;border-top:1px solid #e5e5e5;margin:16px 0;" /><p style="font-size:14px;color:#666;margin-bottom:4px;">Message:</p><p style="font-size:14px;line-height:1.6;">${safe.message.replace(/\n/g, "<br>")}</p>` : ""}
          <hr style="border:none;border-top:1px solid #e5e5e5;margin:16px 0;" />
          <p style="font-size:12px;color:#999;">You can reply directly to this email to respond to ${safe.firstName}.</p>
        </div>
      `,
    });

    // Send confirmation to the person who submitted
    await getResend().emails.send({
      from: "Red Rose Technologies <noreply@redrosetechnologies.com>",
      to: [body.email],
      subject: "We got your message | Red Rose Technologies",
      html: `
        <div style="font-family:system-ui,sans-serif;max-width:600px;margin:0 auto;">
          <h2 style="color:#8b1a1a;">Thanks for reaching out, ${safe.firstName}!</h2>
          <p style="font-size:15px;line-height:1.6;color:#333;">
            We received your message and a member from our team will reach out to you within one business day.
          </p>
          <p style="font-size:15px;line-height:1.6;color:#333;">
            If it's urgent, please call us directly at <strong>${PHONE_DISPLAY}</strong>.
          </p>
          <hr style="border:none;border-top:1px solid #e5e5e5;margin:24px 0;" />
          <p style="font-size:12px;color:#999;">
            Red Rose Technologies: IT, Automation & Security for Local Businesses<br>
            Lakewood Ranch, FL
          </p>
        </div>
      `,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Contact form error:", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}

/**
 * One-paragraph description of the need, for the CRM row and the Quo note.
 *
 * Business type is spelled out rather than left as a form value, so the note
 * reads the same way the notification email does.
 */
function buildLeadSummary(body: ContactBody): string {
  const parts: string[] = [];
  if (body.businessType) {
    parts.push(`Business type: ${BUSINESS_LABELS[body.businessType] ?? body.businessType}`);
  }
  if (body.message?.trim()) parts.push(body.message.trim());
  return parts.join("\n\n");
}

const BUSINESS_LABELS: Record<string, string> = {
  dental: "Dental Practice",
  healthcare: "Healthcare",
  legal: "Legal Firm",
  nonprofit: "Nonprofit",
  smb: "Small/Medium Business",
  other: "Something Else",
};
