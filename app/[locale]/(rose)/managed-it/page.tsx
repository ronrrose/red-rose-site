import type { Metadata } from "next";
import { localeAlternates, pageOpenGraph } from "@/lib/metadata";
import type { Locale } from "@/i18n/config";
import RosePage from "@/components/rose/RosePage";
import html from "@/content/rose/managed-it.html";

export async function generateMetadata({ params: paramsPromise }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const params = await paramsPromise;
  return {
    title: { absolute: "Red Rose Shield: Managed IT and Security for Practices" },
    description:
      "Help desk, 24/7 monitoring, backups, penetration testing and HIPAA paperwork for medical and dental practices near Lakewood Ranch. No contracts.",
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
