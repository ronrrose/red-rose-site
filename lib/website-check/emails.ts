import { CONTACT_EMAIL, PHONE_DISPLAY, SITE_URL } from "@/lib/site-config";
import { FROM, alertTo, esc, getResend } from "@/lib/security-check/emails";
import { SITE_RESULT_DISCLAIMER, type SiteCheckStatus, type WebsiteCheckResult } from "@/lib/website-check/types";
import { STUDIO_URL, fieldLines, formatCheckedAt, speedLines } from "@/lib/website-check/pdf";

/**
 * Every email the Website Check sends, built here so the wording sits in one
 * reviewable place. Sending reuses the Security Check's Resend client, From
 * address and alert inbox (SECURITY_CHECK_ALERT_TO).
 *
 *   Report            transactional: the visitor asked for it, PDF attached
 *   Lead alert        to the alert inbox, PDF attached
 *   Check record      same inbox, only when there is no database yet
 *
 * No follow-up sequence.
 */

const WRAP_OPEN =
  '<div style="font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;max-width:600px;margin:0 auto;color:#1a1a1f;line-height:1.5;">';
const WRAP_CLOSE = "</div>";

const STATUS_WORD: Record<SiteCheckStatus, string> = {
  pass: "Pass",
  warn: "Needs attention",
  fail: "Fail",
  skipped: "Not run",
  error: "Could not check",
};
const STATUS_COLOR: Record<SiteCheckStatus, string> = {
  pass: "#1a7333",
  warn: "#8a5a00",
  fail: "#a3161a",
  skipped: "#555",
  error: "#555",
};

export function pdfFilename(result: WebsiteCheckResult): string {
  return `website-check-${result.host.replace(/[^a-z0-9.-]/gi, "")}.pdf`;
}

/** One short line for a CRM note or an alert: grade, score, host and the top findings. */
export function resultSummary(result: WebsiteCheckResult): string {
  const top = (result.findings ?? []).slice(0, 3).map((f) => f.title);
  const findings = top.length ? ` Top findings: ${top.join("; ")}.` : " No findings needing attention.";
  const speed = typeof result.speed?.performance === "number" ? ` Phone speed score ${Math.round(result.speed.performance)}.` : "";
  return `Website check: grade ${result.grade} (${result.score}) for ${result.host}.${findings}${speed}`;
}

function checksHtml(result: WebsiteCheckResult): string {
  return `<table style="border-collapse:collapse;font-size:14px;width:100%;margin:0 0 16px;">${(result.checks ?? [])
    .map(
      (c) => `<tr>
        <td style="padding:6px 12px 6px 0;vertical-align:top;font-weight:600;white-space:nowrap;">${esc(c.label)}</td>
        <td style="padding:6px 12px 6px 0;vertical-align:top;color:${STATUS_COLOR[c.status] ?? "#555"};white-space:nowrap;">${esc(STATUS_WORD[c.status] ?? c.status)}</td>
        <td style="padding:6px 0;vertical-align:top;">${esc(c.summary)}</td>
      </tr>`
    )
    .join("")}</table>`;
}

function findingsHtml(result: WebsiteCheckResult): string {
  const findings = result.findings ?? [];
  if (!findings.length) return "<p>Nothing in the five areas we check needs attention right now.</p>";
  return findings
    .map(
      (f, i) => `
      <div style="margin:0 0 16px;">
        <p style="margin:0 0 4px;font-weight:600;color:${f.severity === "fail" ? "#a3161a" : "#8a5a00"};">${i + 1}. ${esc(f.title)}</p>
        ${f.detail ? `<p style="margin:0 0 4px;color:#555;font-size:14px;">What we saw: ${esc(f.detail)}</p>` : ""}
        <p style="margin:0 0 4px;font-size:14px;"><strong>Why it matters:</strong> ${esc(f.why)}</p>
        <p style="margin:0;font-size:14px;"><strong>Fix:</strong> ${esc(f.fix)}</p>
      </div>`
    )
    .join("");
}

function speedHtml(result: WebsiteCheckResult): string {
  if (!result.speed) return "";
  const lines = [...speedLines(result.speed), ...fieldLines(result.speed)];
  if (!lines.length) return "";
  return `<p style="margin:16px 0 4px;font-weight:600;">Speed on phones, measured by Google PageSpeed Insights</p>
    <ul style="margin:0 0 16px;padding-left:20px;font-size:14px;">${lines.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>`;
}

function speedText(result: WebsiteCheckResult): string[] {
  if (!result.speed) return [];
  const lines = [...speedLines(result.speed), ...fieldLines(result.speed)];
  return lines.length ? ["Speed on phones, measured by Google PageSpeed Insights:", ...lines.map((l) => `- ${l}`), ""] : [];
}

/* ── The report ─────────────────────────────────────────────────────────── */

export type WebsiteReportEmailInput = {
  to: string;
  name: string;
  practice: string;
  result: WebsiteCheckResult;
  pdf: Uint8Array;
};

export function websiteReportEmail(input: WebsiteReportEmailInput) {
  const { result } = input;
  const first = input.name.trim().split(/\s+/)[0] || "there";
  const subject = `Your website check for ${result.host}: grade ${result.grade}`;
  const html = `${WRAP_OPEN}
    <p>Hi ${esc(first)},</p>
    <p>Here is the Complimentary Practice Website Check for <strong>${esc(result.host)}</strong>, the website for ${esc(input.practice)}. The full report is attached as a PDF.</p>
    <p style="font-size:20px;font-weight:700;margin:16px 0 4px;">Grade ${esc(result.grade)}, ${result.score} out of 100</p>
    <p style="margin:0 0 16px;font-size:13px;color:#555;">Checked ${esc(formatCheckedAt(result.scannedAt))}. ${esc(SITE_RESULT_DISCLAIMER)}</p>
    ${checksHtml(result)}
    <p style="margin:16px 0 8px;font-weight:600;">${(result.findings ?? []).length ? "What to fix first" : "What we found"}</p>
    ${findingsHtml(result)}
    ${speedHtml(result)}
    <p style="margin:24px 0 8px;">A member from our team will reach out to go through the results with you. If you would rather talk now, call us at ${esc(PHONE_DISPLAY)}.</p>
    <p style="margin:0 0 8px;font-size:14px;">Red Rose Studio builds and looks after practice websites: <a href="${esc(STUDIO_URL)}">${esc(STUDIO_URL.replace("https://", ""))}</a></p>
    <p style="margin:24px 0 4px;font-size:12px;color:#555;">${esc(SITE_RESULT_DISCLAIMER)}</p>
    <p style="margin:0;font-size:12px;color:#555;">You are receiving this because you asked for this report on ${esc(SITE_URL.replace("https://", ""))}. It is a one-time email.</p>
  ${WRAP_CLOSE}`;
  const text = [
    `Hi ${first},`,
    "",
    `Here is the Complimentary Practice Website Check for ${result.host}, the website for ${input.practice}. The full report is attached as a PDF.`,
    "",
    `Grade ${result.grade}, ${result.score} out of 100`,
    `Checked ${formatCheckedAt(result.scannedAt)}.`,
    SITE_RESULT_DISCLAIMER,
    "",
    ...(result.checks ?? []).map((c) => `${c.label}: ${STATUS_WORD[c.status] ?? c.status}. ${c.summary}`),
    "",
    (result.findings ?? []).length ? "What to fix first:" : "Nothing in the five areas we check needs attention right now.",
    ...(result.findings ?? []).flatMap((f, i) => [
      `${i + 1}. ${f.title}`,
      ...(f.detail ? [`What we saw: ${f.detail}`] : []),
      `Why it matters: ${f.why}`,
      `Fix: ${f.fix}`,
      "",
    ]),
    ...speedText(result),
    `A member from our team will reach out to go through the results with you. If you would rather talk now, call us at ${PHONE_DISPLAY}.`,
    `Red Rose Studio builds and looks after practice websites: ${STUDIO_URL}`,
    "",
    `You are receiving this because you asked for this report on ${SITE_URL.replace("https://", "")}. It is a one-time email.`,
  ].join("\n");
  return { subject, html, text };
}

export async function sendWebsiteReportEmail(input: WebsiteReportEmailInput): Promise<{ ok: boolean; id?: string; error?: string }> {
  const resend = getResend();
  if (!resend) return { ok: false, error: "RESEND_API_KEY not configured" };
  const { subject, html, text } = websiteReportEmail(input);
  const { data, error } = await resend.emails.send({
    from: FROM,
    to: [input.to],
    replyTo: CONTACT_EMAIL,
    subject,
    html,
    text,
    attachments: [{ filename: pdfFilename(input.result), content: Buffer.from(input.pdf) }],
  });
  return error ? { ok: false, error: error.message } : { ok: true, id: data?.id };
}

/* ── Lead alert ─────────────────────────────────────────────────────────── */

/** What the visitor agreed to before the check ran. */
export type SiteAuthorizationRecord = {
  host: string;
  domain: string;
  ip: string | null;
  userAgent: string | null;
  authorizedAt: string;
  authorizationText: string;
  authorizationVersion: string;
};

export type WebsiteLeadAlertInput = {
  lead: { name: string; practice: string; email: string; phone: string | null; role: string };
  result: WebsiteCheckResult;
  /** The report request's own connection; the check's record is a separate email or log. */
  requestIp: string | null;
  storeKind: "postgres" | "memory";
  reportStatus: string;
  authorizationText: string;
  authorizationVersion: string;
  pdf: Uint8Array | null;
};

function rows(pairs: Array<[string, string]>, size = 14): string {
  return `<table style="border-collapse:collapse;font-size:${size}px;">${pairs
    .map(([k, v]) => `<tr><td style="padding:4px 12px 4px 0;color:#666;vertical-align:top;">${esc(k)}</td><td style="padding:4px 0;">${esc(v)}</td></tr>`)
    .join("")}</table>`;
}

export function websiteLeadAlertEmail(input: WebsiteLeadAlertInput) {
  const { lead, result } = input;
  const subject = `Website check lead: ${lead.practice} (${result.host}, grade ${result.grade}, ${result.score}/100)`;
  const pages = (result.pages ?? []).map((p) => `${p.kind} ${p.path}${p.trackers?.length ? ` (trackers: ${p.trackers.join(", ")})` : ""}`);
  const html = `${WRAP_OPEN}
    <h2 style="margin:0 0 12px;">New Complimentary Practice Website Check lead</h2>
    ${rows([
      ["Name", lead.name],
      ["Practice", lead.practice],
      ["Email", lead.email],
      ["Phone", lead.phone ?? ""],
      ["Role", lead.role],
      ["Report email", input.reportStatus],
      ["CRM", "being added in the background as source website_check (needs DATABASE_URL)"],
      ["Storage", input.storeKind === "postgres" ? "database (rate limits only)" : "none yet: this email is the record"],
    ])}
    <h3>Result: grade ${esc(result.grade)}, ${result.score}/100 for ${esc(result.host)}</h3>
    <p style="font-size:14px;">${esc(resultSummary(result))}</p>
    <ul>${(result.checks ?? []).map((c) => `<li><strong>${esc(c.label)}</strong>: ${esc(c.status)}. ${esc(c.summary)}</li>`).join("")}</ul>
    ${speedHtml(result)}
    ${pages.length ? `<p style="font-size:14px;margin:0 0 4px;"><strong>Pages read:</strong></p><ul style="font-size:13px;">${pages.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>` : ""}
    ${(result.externalBooking ?? []).length ? `<p style="font-size:14px;"><strong>Booking or portal hosts off the site:</strong> ${esc(result.externalBooking.join(", "))}</p>` : ""}
    <h3>Authorization</h3>
    ${rows(
      [
        ["Website", result.host],
        ["Checked at", result.scannedAt],
        ["Requests to the site", String((result.requests ?? []).length)],
        ["Checkbox text", input.authorizationText],
        ["Checkbox version", input.authorizationVersion],
        ["Result signature", "verified: this result came from our own check, which runs only after the box is ticked"],
        ["Report requested from IP", input.requestIp ?? "unknown"],
      ],
      13
    )}
  ${WRAP_CLOSE}`;
  return { subject, html };
}

export async function sendWebsiteLeadAlert(input: WebsiteLeadAlertInput): Promise<boolean> {
  const resend = getResend();
  if (!resend) return false;
  const { subject, html } = websiteLeadAlertEmail(input);
  const { error } = await resend.emails.send({
    from: FROM,
    to: [alertTo()],
    replyTo: input.lead.email,
    subject,
    html,
    attachments: input.pdf ? [{ filename: pdfFilename(input.result), content: Buffer.from(input.pdf) }] : undefined,
  });
  if (error) console.error("website-check: lead alert failed:", error.message);
  return !error;
}

/* ── Check record (no database) ─────────────────────────────────────────── */

export function websiteCheckRecordEmail(a: SiteAuthorizationRecord, result: WebsiteCheckResult) {
  const subject = `Website check record: ${a.host} (grade ${result.grade}, ${result.score}/100)`;
  const html = `${WRAP_OPEN}<p>There is no database yet, so this email is the authorization record for this website check.</p>${rows(
    [
      ["Website", a.host],
      ["Domain", a.domain],
      ["Authorized at", a.authorizedAt],
      ["IP", a.ip ?? "unknown"],
      ["Browser", a.userAgent ?? "unknown"],
      ["Checkbox text", a.authorizationText],
      ["Checkbox version", a.authorizationVersion],
      ["Result", `grade ${result.grade}, ${result.score}/100`],
      ["Requests to the site", String((result.requests ?? []).length)],
    ],
    13
  )}${WRAP_CLOSE}`;
  return { subject, html };
}

/** Sent only when there is no database, so the authorization record exists somewhere durable. */
export async function sendWebsiteCheckRecord(a: SiteAuthorizationRecord, result: WebsiteCheckResult): Promise<void> {
  const resend = getResend();
  if (!resend) {
    console.error("website-check: no database and no RESEND_API_KEY; check record only in logs", JSON.stringify(a));
    return;
  }
  const { subject, html } = websiteCheckRecordEmail(a, result);
  const { error } = await resend.emails.send({ from: FROM, to: [alertTo()], subject, html });
  if (error) console.error("website-check: check record email failed:", error.message);
}
