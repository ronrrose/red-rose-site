import type { Metadata } from "next";
import { localeAlternates, pageOpenGraph } from "@/lib/metadata";
import type { Locale } from "@/i18n/config";
import RosePage from "@/components/rose/RosePage";
import html from "@/content/rose/studio.html";

export async function generateMetadata({ params }: { params: { locale: Locale } }): Promise<Metadata> {
  return {
    title: { absolute: "Red Rose Studio: Websites, Search Listings and Marketing for Practices" },
    description:
      "Websites designed and built in house, search listings kept accurate, and marketing for practices around Lakewood Ranch. Every site is checked for accessibility, speed and security before launch.",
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
