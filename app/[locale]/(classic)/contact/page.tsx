import type { Metadata } from "next";
import { localeAlternates, pageOpenGraph } from "@/lib/metadata";
import ContactContent from "./ContactContent";
import type { Locale } from "@/i18n/config";

export async function generateMetadata({
  params: paramsPromise,
}: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const params = await paramsPromise;
  return {
    title: "Contact / Book a Call",
    description:
      "Talk to our team about your IT, AI, or security needs. Complimentary assessment. Serving Lakewood Ranch, Bradenton, Sarasota, and Tampa Bay.",
    openGraph: pageOpenGraph({
      title: "Contact Red Rose Technologies: Book a Complimentary IT Assessment",
      description:
        "Schedule a 30-minute call or send a message. Complimentary, no-pressure IT assessment for your business.",
    }),
    alternates: localeAlternates("/contact", params.locale),
  };
}

export default function ContactPage() {
  return <ContactContent />;
}
