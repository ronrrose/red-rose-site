import type { Metadata } from "next";
import { localeAlternates, pageOpenGraph } from "@/lib/metadata";
import type { Locale } from "@/i18n/config";
import RosePage from "@/components/rose/RosePage";
import html from "@/content/rose/home.html";

// Same search terms as the previous homepage, cut to fit search results: title 61 characters,
// description 152 (the gate scan warns past 65 and 165).
export async function generateMetadata({ params: paramsPromise }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const params = await paramsPromise;
  return {
    title: { absolute: "Medical & Dental IT and Cybersecurity | Red Rose Technologies" },
    description:
      "Managed IT, cybersecurity, HIPAA compliance and incident response for medical and dental practices in Lakewood Ranch, Bradenton, Sarasota and Tampa Bay.",
    openGraph: pageOpenGraph({
      title: "Medical & Dental IT and Cybersecurity | Red Rose Technologies",
      description:
        "Managed IT, cybersecurity, HIPAA compliance, 24/7 monitoring and AI automation for medical and dental practices in Tampa Bay.",
    }),
    alternates: localeAlternates("", params.locale),
  };
}

export default function HomePage() {
  return <RosePage html={html} />;
}
