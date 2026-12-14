/**
 * Rate limits for the Complimentary Practice Website Check. They count in the
 * same store as the Security Check (lib/security-check/store.ts) but in their
 * own buckets, so one feature never uses up the other's allowance.
 */
export const HOUR_MS = 60 * 60 * 1000;
export const DAY_MS = 24 * HOUR_MS;

/** Store buckets. */
export const SITE_BUCKETS = {
  scanIp: "site-ip",
  scanDomain: "site-domain",
  reportIp: "site-report-ip",
  reportResult: "site-report-result",
  reportTo: "site-report-to",
} as const;

/** 3 website checks per IP per hour. */
export const SITE_CHECKS_PER_IP_PER_HOUR = 3;
/** Each website at most 3 times per 24 hours, so a practice can check again after fixing something. */
export const SITE_CHECKS_PER_DOMAIN_PER_DAY = 3;
export const SITE_DOMAIN_WINDOW_MS = DAY_MS;

/** Report requests (each sends two emails). Same numbers as the Security Check. */
export const SITE_REPORTS_PER_IP_PER_HOUR = 5;
/** One check's result can be emailed at most this many times. */
export const SITE_REPORTS_PER_RESULT = 2;
/** Reports to any one address per day, from any check. */
export const SITE_REPORTS_PER_RECIPIENT_PER_DAY = 2;

/** "12 minutes" under 90 minutes, "about 5 hours" above. */
export function waitPhrase(seconds: number): string {
  const m = Math.max(1, Math.ceil(seconds / 60));
  if (m < 90) return m === 1 ? "1 minute" : `${m} minutes`;
  const h = Math.ceil(m / 60);
  return `about ${h} hours`;
}
