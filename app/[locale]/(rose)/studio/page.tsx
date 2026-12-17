import type { Metadata } from "next";
import { localeAlternates, pageOpenGraph } from "@/lib/metadata";
import type { Locale } from "@/i18n/config";
import RosePage from "@/components/rose/RosePage";
import html from "@/content/rose/studio.html";

export async function generateMetadata({ params: paramsPromise }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const params = await paramsPromise;
  return {
    title: { absolute: "Red Rose Studio: Websites and Marketing for Practices" },
    description:
      "Websites built in house, accurate search listings and marketing for practices near Lakewood Ranch, checked for accessibility, speed and security.",
    openGraph: pageOpenGraph({
      title: "Red Rose Studio: websites and marketing for practices",
      description: "Websites, search listings and marketing, built in house by the team that keeps practices secure.",
    }),
    alternates: localeAlternates("/studio", params.locale),
  };
}

export default function StudioPage() {
  return <RosePage html={html} />;
}
