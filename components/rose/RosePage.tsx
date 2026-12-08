import { faqSchema, faqsFromHtml, withSiteKeys } from "@/lib/rose-page";

/**
 * One redesigned page: the approved mockup's markup from content/rose, rendered
 * on the server into the static HTML. Its own inline scripts (Rose's player and
 * scroll stage) run as the browser parses it; the shared kit scripts load from
 * the (rose) layout. The markup is our own file, never visitor input.
 */
export default function RosePage({ html }: { html: string }) {
  const markup = withSiteKeys(html, process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY || "");
  const faqs = faqsFromHtml(html);
  return (
    <>
      <div className="rr-page" dangerouslySetInnerHTML={{ __html: markup }} />
      {faqs.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema(faqs)).replace(/</g, "\\u003c") }}
        />
      )}
    </>
  );
}
