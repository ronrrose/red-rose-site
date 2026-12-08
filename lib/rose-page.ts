import { SITE_URL } from "@/lib/site-config";

/**
 * Helpers for the redesigned pages (app/[locale]/(rose)), whose markup lives in
 * content/rose/*.html: the approved mockup, served as-is.
 */

/** The pages served by the (rose) group. Links to them from the old chrome load as full pages. */
export const REDESIGN_PATHS = ["/", "/managed-it", "/credits", "/studio", "/accessibility"];

export type Faq = { question: string; answer: string };

const ENTITIES: Record<string, string> = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'", "&nbsp;": " " };

function plainText(html: string): string {
  return html
    .replace(/<[^>]+>/g, "")
    .replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (m) => ENTITIES[m])
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * The questions and answers shown in a page's FAQ block
 * (<div class="faq__item"><h3>Q</h3><p>A</p></div>), read from the same markup
 * the visitor sees, so the FAQPage schema can never drift from the page.
 */
export function faqsFromHtml(html: string): Faq[] {
  const items = html.matchAll(/<div class="faq__item"><h3>([\s\S]*?)<\/h3>([\s\S]*?)<\/div>/g);
  return Array.from(items, (m) => ({ question: plainText(m[1]), answer: plainText(m[2]) }));
}

export function faqSchema(faqs: Faq[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: { "@type": "Answer", text: f.answer },
    })),
  };
}

/**
 * Fills build-time values into the markup. The checkup form reads its
 * reCAPTCHA site key from data-recaptcha-key; an empty key means the form
 * sends without a token, which the API accepts only when reCAPTCHA is off.
 */
export function withSiteKeys(html: string, recaptchaSiteKey: string): string {
  return html.replaceAll("__RECAPTCHA_SITE_KEY__", recaptchaSiteKey.replace(/[^A-Za-z0-9_-]/g, ""));
}

/**
 * The site's booking link (BOOKING_URL in lib/site-config.ts, Ron's Roam
 * lobby), made safe to place inside an href="" in the markup. Anything that is
 * not a plain https URL falls back to the contact page.
 */
export function bookingHref(bookingUrl: string): string {
  try {
    const url = new URL(bookingUrl);
    if (url.protocol !== "https:") return "/contact";
    return url.href.replace(/&/g, "&amp;").replace(/"/g, "%22").replace(/</g, "%3C").replace(/>/g, "%3E");
  } catch {
    return "/contact";
  }
}

/** Fills the booking link into markup that names it as __BOOKING_URL__. */
export function withBookingUrl(html: string, bookingUrl: string): string {
  return html.replaceAll("__BOOKING_URL__", bookingHref(bookingUrl));
}

/**
 * SoftwareApplication schema for /studio. No offers block: Rose Studio's prices
 * are not published until Red Rose approves them, and a schema price would be
 * a published price.
 */
export function studioSchema(description: string) {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "@id": `${SITE_URL}/studio#software`,
    name: "Rose Studio",
    description,
    url: `${SITE_URL}/studio`,
    applicationCategory: "MultimediaApplication",
    operatingSystem: "Web browser",
    audience: { "@type": "BusinessAudience", audienceType: "Dental and medical practices" },
    publisher: { "@id": `${SITE_URL}/#organization` },
  };
}
