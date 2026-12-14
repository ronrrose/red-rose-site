import { z } from "zod";
import { CONTACT_EMAIL } from "@/lib/site-config";

/**
 * The private client check-in at /check-in.
 *
 * Ron, 2026-12-14: clients never get a bare Google review link. They get this
 * page first, so a problem reaches Ron privately and gets fixed. Google's
 * review policy bans selectively asking happy customers for reviews, so the
 * check-in is never a gate: after sending, every client sees the same thank-you
 * and the same Google review button, whatever rating they gave. A low rating
 * only adds a line saying Ron will reach out.
 */

/** Red Rose Technologies' Google review link (Google Business Profile share link). */
export const GOOGLE_REVIEW_URL = "https://share.google/tGJtyjJKQ6D4T4dH7";

/** Ratings at or below this add "Ron will reach out" to the thank-you. The Google button never changes. */
export const LOW_RATING_MAX = 3;

/**
 * What the client is told about their answers, shown under the form and
 * stored with every check-in, so the record says exactly what they agreed to.
 * Bump the version whenever the wording changes.
 */
export const CHECK_IN_PRIVACY_VERSION = "2026-12-14";
export const CHECK_IN_PRIVACY_TEXT =
  "Your answers go to Ron Rose at Red Rose Technologies only. We do not publish them or share them with anyone.";

/** Who receives check-ins: CHECK_IN_ALERT_TO when set (Ron's own inbox), else the team inbox. */
export function checkInAlertTo(): string {
  return (process.env.CHECK_IN_ALERT_TO || "").trim() || CONTACT_EMAIL;
}

// 5 check-ins per IP per 15 minutes: enough for a client to fix a typo and send again.
const sentByIp = new Map<string, number[]>();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_SENDS = 5;

/** Records a send from this IP and says whether it is over the limit. */
export function checkInRateLimited(ip: string, now = Date.now()): boolean {
  const recent = (sentByIp.get(ip) ?? []).filter((t) => t > now - WINDOW_MS);
  recent.push(now);
  sentByIp.set(ip, recent);
  return recent.length > MAX_SENDS;
}

/** Test hook: forget the rate limit window. */
export function resetCheckInRateLimit(): void {
  sentByIp.clear();
}

export const checkInSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  feedback: z.string().trim().max(4000).optional().default(""),
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().min(3).max(254).regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/),
  /** Hidden honeypot. A real browser leaves it empty. */
  website: z.string().max(200).optional().default(""),
  pageUrl: z.string().max(500).optional(),
});

export type CheckIn = z.infer<typeof checkInSchema>;

export function isLowRating(rating: number): boolean {
  return rating <= LOW_RATING_MAX;
}

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

/** Header-safe: no line breaks in a subject. */
const oneLine = (s: string) => s.replace(/[\r\n]+/g, " ").slice(0, 120);

/** The email Ron gets for each check-in. */
export function checkInEmail(c: CheckIn, meta: { receivedAt: string; ip: string }): { subject: string; html: string; text: string } {
  const low = isLowRating(c.rating);
  const subject = `${low ? "Needs a call: " : ""}Client check-in ${c.rating}/5 from ${oneLine(c.name)}`;
  const rows: [string, string][] = [
    ["Rating", `${c.rating} out of 5`],
    ["Name", c.name],
    ["Email", c.email],
    ["Received", meta.receivedAt],
    ["Page", c.pageUrl ?? ""],
  ];
  const feedback = c.feedback || "(left blank)";
  const html = `<div style="font-family:system-ui,sans-serif;max-width:600px;margin:0 auto;">
  <h2 style="color:#8b1a1a;margin-bottom:4px;">Client check-in: ${c.rating}/5</h2>
  ${low ? `<p style="font-size:15px;font-weight:600;">The client was told you will reach out personally.</p>` : ""}
  <table style="width:100%;font-size:14px;border-collapse:collapse;">
    ${rows.map(([k, v]) => `<tr><td style="padding:6px 0;color:#666;width:120px;">${esc(k)}</td><td style="padding:6px 0;">${esc(v)}</td></tr>`).join("")}
  </table>
  <p style="font-size:14px;color:#666;margin-bottom:4px;">Anything we should fix or do better?</p>
  <p style="font-size:15px;line-height:1.6;">${esc(feedback).replace(/\n/g, "<br>")}</p>
  <hr style="border:none;border-top:1px solid #e5e5e5;margin:16px 0;" />
  <p style="font-size:12px;color:#999;">Every client then saw the same Google review button, whatever the rating.<br>
  Privacy text shown (version ${CHECK_IN_PRIVACY_VERSION}): ${esc(CHECK_IN_PRIVACY_TEXT)}<br>IP: ${esc(meta.ip)}</p>
</div>`;
  const text = [
    `Client check-in: ${c.rating}/5`,
    low ? "The client was told you will reach out personally." : "",
    ...rows.map(([k, v]) => `${k}: ${v}`),
    "",
    "Anything we should fix or do better?",
    feedback,
    "",
    `Privacy text shown (version ${CHECK_IN_PRIVACY_VERSION}): ${CHECK_IN_PRIVACY_TEXT}`,
  ]
    .filter((l, i, a) => l !== "" || a[i - 1] !== "")
    .join("\n");
  return { subject, html, text };
}
