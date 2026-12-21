/**
 * Single source of truth for Red Rose Technologies contact details.
 *
 * Everything the printed business cards reference lives here. Changing a value
 * in this file updates the header, footer, contact page, schema.org JSON-LD,
 * transactional email, and every call-to-action across all locales.
 */

/* ── Phone ────────────────────────────────────────────────────────────────
 * Quo line, Bradenton area code. Replaced the retired (954) 857-1100 number
 * on 2026-10-21 for the business-card launch.
 */
export const PHONE_DISPLAY = "(941) 206-4709";
export const PHONE_E164 = "+19412064709";
export const PHONE_HREF = `tel:${PHONE_E164}`;
/** schema.org prefers the hyphenated E.164 form. */
export const PHONE_SCHEMA = "+1-941-206-4709";
/** Example number shown in the contact form's phone input. */
export const PHONE_PLACEHOLDER = "(941) 555-0123";

/* ── Address ──────────────────────────────────────────────────────────────
 * The office address: "8433 Enterprise Cir, Suite 100, Bradenton, FL 34202".
 * Street and city match the Google Business Profile (the postal city for 34202
 * is Bradenton). Suite 100 is the leased office (Ron, Dec 13, 2026) and matches
 * the lease, invoices, IRS and state filings; it goes on the profile as address
 * line 2. The profile keeps it hidden as a service-area business;
 * the site shows it so Google sees one consistent name, address and phone.
 * Lakewood Ranch stays the city we name in marketing copy (HOME_CITY below).
 * Consumers: footer microdata, LocalBusiness and /security-reviews JSON-LD,
 * Ava's briefing, and the security check's follow-up email footer.
 * Set both to null to fall back to a city-only address.
 */
export const STREET_ADDRESS: string | null = "8433 Enterprise Cir, Suite 100";
export const POSTAL_CODE: string | null = "34202";

export const ADDRESS_LOCALITY = "Bradenton";
export const ADDRESS_REGION = "FL";
export const ADDRESS_COUNTRY = "US";

/** "8433 Enterprise Cir, Suite 100, Bradenton, FL 34202", or city and state only. */
export const FULL_ADDRESS = [STREET_ADDRESS, `${ADDRESS_LOCALITY}, ${ADDRESS_REGION}${POSTAL_CODE ? ` ${POSTAL_CODE}` : ""}`]
  .filter(Boolean)
  .join(", ");

/** The city named in marketing copy and page kickers. Not the postal city. */
export const HOME_CITY = "Lakewood Ranch";

/** schema.org PostalAddress for every JSON-LD block, so they never disagree. */
export const POSTAL_ADDRESS_SCHEMA = {
  "@type": "PostalAddress",
  ...(STREET_ADDRESS ? { streetAddress: STREET_ADDRESS } : {}),
  addressLocality: ADDRESS_LOCALITY,
  addressRegion: ADDRESS_REGION,
  ...(POSTAL_CODE ? { postalCode: POSTAL_CODE } : {}),
  addressCountry: ADDRESS_COUNTRY,
} as const;

/** The single line shown in the site footer. */
export const SERVICE_AREA_LINE =
  "Lakewood Ranch, FL | Serving Tampa Bay, Manatee & Sarasota";

/* ── Email ────────────────────────────────────────────────────────────────── */
export const CONTACT_EMAIL = "info@redrosetechnologies.com";

/* ── Booking ──────────────────────────────────────────────────────────────
 * Ron's Roam lobby. Empty string disables the embed and falls back to the
 * contact form plus a prominent phone number.
 */
export const BOOKING_URL =
  process.env.NEXT_PUBLIC_BOOKING_URL ?? "https://ro.am/ronrose/meeting";

/* ── Calls to action ──────────────────────────────────────────────────────
 * Must match the printed card: "Book a complimentary IT checkup".
 */
export const PRIMARY_CTA_LABEL = "Book a complimentary IT checkup";

/* ── Canonical origin ─────────────────────────────────────────────────────
 * www is canonical: the apex 308-redirects to www at the host level, so every
 * absolute URL we publish (schema @id, canonical tags, sitemap, OG, hreflang)
 * has to be the www form or crawlers get a redirect hop on every entry.
 * Before this existed, sitemap.ts, layout.tsx, metadata.ts and JsonLd.tsx each
 * hard-coded the apex while robots.txt and Breadcrumbs.tsx used www.
 */
export const SITE_URL = "https://www.redrosetechnologies.com";

/* ── Public profiles (schema.org sameAs) ──────────────────────────────────
 * Only profiles Red Rose actually controls belong here: sameAs is an identity
 * claim, and pointing it at a directory scrape or a similarly named company
 * tells answer engines the wrong entity is us. A company called "Red Rose
 * Technologies Ltd" trades in Swindon, UK, and a cloudtango.net listing under
 * our name is in fact theirs, so neither is listed.
 *
 * Removed 2026-11-12: linkedin.com/company/red-rose-technologies resolves,
 * but it is a different company (software testing with an offshore model),
 * not the LLC. Add the LLC's own LinkedIn page here once Ron confirms its URL.
 *
 * Added 2026-12-12: the LLC's Google Business Profile ("Red Rose
 * Technologies", Computer support and services, 8433 Enterprise Cir, phone
 * (941) 206-4709, website redrosetechnologies.com). A bare search for the name
 * showed the UK company's profile, so this link is what ties the name to us.
 * Ron confirmed the LinkedIn page is his on 2026-12-12.
 *
 * Changed 2026-12-13: facebook.com/RedRoseTechnologies shows "Nebula
 * Technology Solution, Pune" (nebulatechsol.co.in) to logged-out visitors, so
 * it was not ours and told answer engines the wrong entity is us. Ron gave the
 * LLC's correct Facebook page on 2026-12-13.
 *
 * Added 2026-12-21: the LLC's claimed Yelp page (Red Rose Technologies, 8433
 * Enterprise Cir, Bradenton, (941) 206-4709). The homepage reviews section
 * links it as "Find us on Yelp", never as a request for reviews (Yelp's rules).
 */
export const GOOGLE_BUSINESS_PROFILE_URL = "https://maps.google.com/?cid=5775578853837261386";
export const LINKEDIN_URL = "https://www.linkedin.com/company/red-rose-technologies-llc";
export const FACEBOOK_URL = "https://www.facebook.com/profile.php?id=100069184922451";
export const YELP_URL = "https://www.yelp.com/biz/red-rose-technologies-bradenton";

export const PROFILE_URLS: string[] = [GOOGLE_BUSINESS_PROFILE_URL, LINKEDIN_URL, FACEBOOK_URL, YELP_URL];

/* ── IndexNow ─────────────────────────────────────────────────────────────
 * Submitting a URL to IndexNow pushes it to Bing and Yandex within minutes
 * instead of waiting on a crawl. The key is not a secret: it is published at
 * /<key>.txt so the endpoint can verify we own the host.
 */
export const INDEXNOW_KEY = "0d855a4472bb486aabe5c6488d6c4937";
