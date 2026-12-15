# Complimentary Practice Website Check: how it works and what Ron needs to set

Page: `/website-check`. Linked from `/studio` (section "See how your website scores"),
every footer, the sitemap and the bottom of the page itself. It sits beside the
security check at `/complimentary-security-check` and reuses its fences, storage,
signing and email settings.

## What runs where

| Piece | Where | Notes |
|---|---|---|
| Engine | `lib/website-check/scan.ts` | Public pages only, all through the security check's SSRF fences (`lib/security-check/safe-fetch.ts`) inside a 20 second budget. The full request list is at the top of `scan.ts` and enforced by `tests/website-check-scan.test.ts` |
| Five checks | `lib/website-check/checks.ts`, `trackers.ts` | Accessibility, speed on phones, patient privacy (19 tracking tools), found in search and AI answers, security basics |
| Speed and Google's accessibility score | `lib/website-check/pagespeed.ts` | Google PageSpeed Insights, mobile, in parallel, up to 40 seconds. Any error or quota answer counts as "not measured", never against the practice |
| Wording | `lib/website-check/finding-library.ts` | Static copy, no model call per check. Draft for Ron to review |
| Scoring | `lib/website-check/scoring.ts` | Same rules as the security check: pass full weight, needs attention half, at risk zero; "not measured" left out |
| API | `POST /api/website-check/scan`, `POST /api/website-check/report` | Same guards as the security check: same origin, authorization box, honeypot, production gating |
| PDF and emails | `lib/website-check/pdf.ts`, `emails.ts` | Report to the visitor with the PDF, lead alert to `SECURITY_CHECK_ALERT_TO`, CRM lead with source `website_check` |

What a check sends to the practice's site: one GET of the homepage over HTTPS
(3 redirects at most), one GET over plain HTTP that is not followed, robots.txt,
sitemap.xml (skipped when robots.txt names one), and at most 3 more same-site
pages picked from homepage links (booking, portal, patient forms, contact). Booking
or portal pages run by another company are listed by hostname and never fetched.

## 1. PageSpeed Insights key (Ron, needed for speed)

Without a key, speed always shows "not measured": Google's shared quota for
keyless calls was already used up when this was tested on December 14, 2026 (429).

1. Google Cloud console > create or pick a project > APIs and services > Library >
   **PageSpeed Insights API** > Enable.
2. APIs and services > Credentials > Create credentials > API key. Restrict it to
   the PageSpeed Insights API.
3. Vercel > redrosetechnologies-site > Settings > Environment Variables > add
   `PAGESPEED_API_KEY` for Production and Preview. Redeploy.

## 2. Settings it shares with the security check

Nothing new beyond the key above:

- `RESEND_API_KEY`: report and alert emails.
- `SECURITY_CHECK_ALERT_TO`: where lead alerts and authorization records go.
- `SECURITY_CHECK_SECRET` (or `ADMIN_SESSION_SECRET` / `CRON_SECRET`): signs each
  result so the report route only accepts results this site produced. Without one,
  every report request is refused.
- `DATABASE_URL` with migration 0002, or `SECURITY_CHECK_ALLOW_MEMORY=1`: production
  is closed without one of them, exactly like the security check.

## Limits

- 3 checks per visitor IP per hour, and each website at most 3 times a day, so a
  practice can run it again after a fix.
- Report emails: per IP per hour and per recipient per day, as the security check,
  and each result can be emailed at most twice.

## Records

Every check emails its authorization record (website, time, IP, browser, the box
text and its version) to `SECURITY_CHECK_ALERT_TO`, with or without the database.
There is no website check table. A visitor who unsubscribed from marketing still
gets the report they asked for; this check sends no follow-ups.
