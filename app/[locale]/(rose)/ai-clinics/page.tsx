import type { Metadata } from "next";
import { localeAlternates, pageOpenGraph } from "@/lib/metadata";
import type { Locale } from "@/i18n/config";
import RosePage from "@/components/rose/RosePage";
import html from "@/content/rose/labs.html";

export async function generateMetadata({ params: paramsPromise }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const params = await paramsPromise;
  return {
    title: { absolute: "Red Rose Labs: Private AI and Automation for Practices" },
    description:
      "Private AI inside your practice, or cloud AI and Copilot set up for HIPAA. Live demos of Claude, ChatGPT, Gemini and Copilot, from Lakewood Ranch.",
    openGraph: pageOpenGraph({
      title: "Red Rose Labs: private AI and automation for practices",
      description: "Private AI in your building, or cloud AI set up for HIPAA, with automations your team actually uses.",
    }),
    alternates: localeAlternates("/ai-clinics", params.locale),
  };
}

export default function LabsPage() {
  return <RosePage html={html} />;
}
