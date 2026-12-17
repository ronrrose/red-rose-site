import type { Metadata } from "next";
import type { Locale } from "@/i18n/config";
import { localeAlternates, localeUrl } from "@/lib/metadata";
import KeywordLandingPage from "@/components/KeywordLandingPage";
import { referralPage as page } from "@/lib/referral-program";
import { SITE_URL } from "@/lib/site-config";

/** Referral program (option D, approved by Ron 2026-12-12). Copy lives in lib/referral-program.ts. */
export async function generateMetadata({
  params: paramsPromise,
}: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const params = await paramsPromise;
  return {
    title: page.title,
    description: page.description,
    openGraph: {
      type: "website",
      siteName: "Red Rose Technologies LLC",
      title: `${page.title} | Red Rose Technologies`,
      description: page.description,
      url: localeUrl(params.locale, page.path),
      images: [{ url: `${SITE_URL}/opengraph-image`, width: 1200, height: 630 }],
    },
    alternates: localeAlternates(page.path, params.locale),
  };
}

export default function ReferralsPage() {
  return <KeywordLandingPage page={page} />;
}
