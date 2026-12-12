/**
 * Helpers for the redesigned pages (app/[locale]/(rose)), whose markup lives in
 * content/rose/*.html: the approved mockup, served as-is.
 */

/** The pages served by the (rose) group. Links to them from the old chrome load as full pages. */
export const REDESIGN_PATHS = ["/", "/managed-it", "/studio", "/ai-clinics", "/credits", "/accessibility"];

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
