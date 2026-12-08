import type { Metadata } from "next";
import { localeAlternates, pageOpenGraph } from "@/lib/metadata";
import type { Locale } from "@/i18n/config";
import RosePage from "@/components/rose/RosePage";
import { studioSchema, withBookingUrl } from "@/lib/rose-page";
import { BOOKING_URL } from "@/lib/site-config";
import html from "@/content/rose/studio.html";

const TITLE = "Rose Studio: Videos for Dental and Medical Practices";
const DESCRIPTION =
  "Short, on-brand videos for dental and medical practices, with nobody on camera. Try Rose Studio for 3 days: up to 3 videos of 30 seconds each.";

export async function generateMetadata({ params }: { params: { locale: Locale } }): Promise<Metadata> {
  return {
    title: { absolute: TITLE },
    description: DESCRIPTION,
    openGraph: pageOpenGraph({ title: TITLE, description: DESCRIPTION }),
    alternates: localeAlternates("/studio", params.locale),
  };
}

/** /studio: the sales page for Rose Studio. The app itself lives at studio.redrosetechnologies.com. */
export default function StudioPage() {
  return (
    <>
      <RosePage html={withBookingUrl(html, BOOKING_URL)} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(studioSchema(DESCRIPTION)).replace(/</g, "\\u003c") }}
      />
    </>
  );
}
