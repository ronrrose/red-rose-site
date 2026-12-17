import type { Metadata } from "next";
import { localeAlternates, pageOpenGraph } from "@/lib/metadata";
import AboutContent from "./AboutContent";
import type { Locale } from "@/i18n/config";

export async function generateMetadata({
  params: paramsPromise,
}: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const params = await paramsPromise;
  return {
    title: "About / Why Red Rose",
    description:
      "Red Rose Technologies: a local team for IT, AI and automation, led by Ron Rose. Google AI certified, CompTIA credentialed. Lakewood Ranch, FL.",
    openGraph: pageOpenGraph({
      title: "About Red Rose Technologies: Built by an Operator, for Operators",
      description:
        "Meet Ron Rose and learn why Red Rose Technologies was built to serve dental practices, healthcare, legal firms, and local businesses differently.",
    }),
    alternates: localeAlternates("/about", params.locale),
  };
}

export default function AboutPage() {
  return <AboutContent />;
}
