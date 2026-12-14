/**
 * Helpers for the redesigned pages (app/[locale]/(rose)), whose markup lives in
 * content/rose/*.html: the approved mockup, served as-is.
 */

/** The pages served by the (rose) group. Links to them from the old chrome load as full pages. */
export const REDESIGN_PATHS = ["/", "/managed-it", "/studio", "/ai-clinics", "/credits", "/accessibility", "/work"];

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
 * A page built in React inside the redesign's shared header and footer: the
 * markup before the page's <main> and after its </main>. /work borrows them
 * from content/rose/credits.html, so it always carries the same header, footer
 * and Rose dock as the ported pages without copying them.
 */
export function chromeAroundMain(html: string): { before: string; after: string } {
  const open = html.indexOf("<main");
  const close = html.indexOf("</main>");
  if (open < 0 || close < open || html.indexOf("<main", open + 1) >= 0) {
    throw new Error("expected exactly one <main> in the page markup");
  }
  return { before: html.slice(0, open), after: html.slice(close + "</main>".length) };
}

/**
 * The page chrome without Rose's corner dock (the aside and the script that
 * runs it). The private client check-in uses it: a client telling us how we
 * did should not get Rose offering them a checkup over the form.
 */
export function withoutRoseDock(html: string): string {
  const out = html.replace(/<aside class="rose-dock"[\s\S]*?<\/aside>\s*<script>[\s\S]*?<\/script>/, "");
  if (out === html) throw new Error("expected Rose's dock in the page markup");
  return out;
}
