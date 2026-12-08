import type { Metadata } from "next";
import { localeAlternates, pageOpenGraph } from "@/lib/metadata";
import type { Locale } from "@/i18n/config";
import RosePage from "@/components/rose/RosePage";
import html from "@/content/rose/managed-it.html";

export async function generateMetadata({ params }: { params: { locale: Locale } }): Promise<Metadata> {
  return {
    title: { absolute: "Red Rose Shield: Managed IT and Security for Medical and Dental Practices" },
    description:
      "Help desk, 24/7 monitoring, backups, penetration testing and HIPAA paperwork for practices around Lakewood Ranch. No contracts. Start with a free IT checkup.",
    openGraph: pageOpenGraph({
      title: "Red Rose Shield: managed IT and security for practices",
      description: "Help desk, monitoring, backups and HIPAA paperwork from one local team. We sign your BAA.",
    }),
    alternates: localeAlternates("/managed-it", params.locale),
  };
}

export default function ManagedITPage() {
  return <RosePage html={html} />;
}
