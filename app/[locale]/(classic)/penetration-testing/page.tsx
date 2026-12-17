import type { Metadata } from "next";
import { localeAlternates, pageOpenGraph } from "@/lib/metadata";
import PenTestContent from "./PenTestContent";
import type { Locale } from "@/i18n/config";

export async function generateMetadata({
  params: paramsPromise,
}: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const params = await paramsPromise;
  return {
    title: "Penetration Testing",
    description:
      "Authorized penetration testing for medical and dental practices and small businesses in Lakewood Ranch, Bradenton, Sarasota, and Tampa Bay. Written scope, rules of engagement, a full report and a complimentary retest.",
    openGraph: pageOpenGraph({
      title: "Penetration Testing for Medical and Dental Practices",
      description:
        "External, internal and web application penetration testing under a signed scope, with a prioritized report and a complimentary retest of fixed findings.",
    }),
    alternates: localeAlternates("/penetration-testing", params.locale),
  };
}

export default function PenetrationTestingPage() {
  return <PenTestContent />;
}
