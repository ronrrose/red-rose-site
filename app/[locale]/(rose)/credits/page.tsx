import type { Metadata } from "next";
import { localeAlternates } from "@/lib/metadata";
import type { Locale } from "@/i18n/config";
import RosePage from "@/components/rose/RosePage";
import html from "@/content/rose/credits.html";

export async function generateMetadata({ params }: { params: { locale: Locale } }): Promise<Metadata> {
  return {
    title: "Photograph credits",
    description: "The photographers, licences and source pages of the photographs on the Red Rose Technologies website.",
    alternates: localeAlternates("/credits", params.locale),
  };
}

export default function CreditsPage() {
  return <RosePage html={html} />;
}
