import type { Metadata } from "next";
import { SITE_URL } from "@/lib/site-config";
import { POSITIONING_DESCRIPTION } from "@/lib/positioning";

export const metadata: Metadata = {
  title: {
    default: "Red Rose Technologies | Managed IT Services for Dental Practices in Bradenton, FL",
    template: "%s | Red Rose Technologies",
  },
  description:
    POSITIONING_DESCRIPTION,
  keywords: [
    "managed IT Lakewood Ranch",
    "managed IT Bradenton",
    "managed IT Sarasota",
    "AI automation small business",
    "AI automation Tampa Bay",
    "dental IT support Sarasota",
    "dental IT Lakewood Ranch",
    "HIPAA compliance Tampa Bay",
    "HIPAA compliance Manatee County",
    "cybersecurity Bradenton",
    "cybersecurity Sarasota",
    "IT support Manatee County",
    "IT services Lakewood Ranch",
    "Red Rose Technologies",
  ],
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: "Red Rose Technologies LLC",
    title: "Red Rose Technologies | Managed IT for Dental Practices in Bradenton, FL",
    description:
      POSITIONING_DESCRIPTION,
    images: [
      {
        url: `${SITE_URL}/opengraph-image`,
        width: 1200,
        height: 630,
        alt: "Red Rose Technologies - Managed IT for Dental Practices",
      },
    ],
    url: SITE_URL,
  },
  twitter: {
    card: "summary_large_image",
  },
  metadataBase: new URL(SITE_URL),
  // Google Search Console ownership (URL-prefix property for the www origin,
  // rrose@redrosetechnologies.com). Removing it un-verifies the property.
  verification: {
    google: "HN0vkNqRYnEtxYca-5GP-gkkR7F3x7zhUsvj88zzBEs",
  },
  alternates: {
    canonical: SITE_URL,
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
    ],
    apple: "/apple-touch-icon.png",
  },
};

// No stylesheet here: the (classic) group and /admin import globals.css (Tailwind),
// the (rose) group loads its own design system from public/assets.
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children;
}
