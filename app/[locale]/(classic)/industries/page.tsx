import type { Metadata } from "next";
import { localeAlternates, pageOpenGraph } from "@/lib/metadata";
import IndustriesContent from "./IndustriesContent";
import type { Locale } from "@/i18n/config";

export async function generateMetadata({
  params: paramsPromise,
}: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const params = await paramsPromise;
  return {
    title: "IT Services for Dental Practices | HIPAA Compliance",
    description:
      "Specialized IT support for dental offices: HIPAA compliance automation, Microsoft Sentinel SIEM, practice management software integration, and 24/7 monitoring.",
    openGraph: pageOpenGraph({
      title: "IT Services for Dental Practices | HIPAA Compliance | Red Rose Technologies",
      description:
        "Specialized IT support for dental offices: HIPAA compliance automation, Microsoft Sentinel SIEM, practice management software integration, and 24/7 monitoring.",
    }),
    alternates: localeAlternates("/industries", params.locale),
  };
}

export default function IndustriesPage() {
  return <IndustriesContent />;
}
