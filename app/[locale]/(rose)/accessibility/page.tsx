import type { Metadata } from "next";
import { localeAlternates, pageOpenGraph } from "@/lib/metadata";
import type { Locale } from "@/i18n/config";
import RosePage from "@/components/rose/RosePage";
import html from "@/content/rose/accessibility.html";

export async function generateMetadata({ params: paramsPromise }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const params = await paramsPromise;
  return {
    title: "Accessibility statement",
    description:
      "How Red Rose Technologies works toward WCAG 2.2 AA on redrosetechnologies.com, its known limits, and how to tell us about a barrier.",
    openGraph: pageOpenGraph({ title: "Accessibility statement: Red Rose Technologies" }),
    alternates: localeAlternates("/accessibility", params.locale),
  };
}

export default function AccessibilityPage() {
  return <RosePage html={html} />;
}
