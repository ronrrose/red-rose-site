import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { locales, type Locale } from "@/i18n/config";
import { localeAlternates, pageOpenGraph } from "@/lib/metadata";
import { cities, getCityBySlug } from "@/lib/city-data";
import CityLandingContent from "./CityLandingContent";

interface CityPageProps {
  params: Promise<{ locale: Locale; city: string }>;
}

// Unknown city slugs get the branded 404 rather than an on-demand render.
export const dynamicParams = false;

export async function generateStaticParams() {
  return locales.flatMap((locale) =>
    cities.map((c) => ({ locale, city: c.slug }))
  );
}

export async function generateMetadata({ params: paramsPromise }: CityPageProps): Promise<Metadata> {
  const params = await paramsPromise;
  const city = getCityBySlug(params.city);
  if (!city) return {};

  const title = `IT Support and Managed IT Services in ${city.name}, FL`;
  const description = `IT support and managed IT for practices and businesses in ${city.name}, ${city.nearbyCities.join(", ")} and ${city.county} County. HIPAA-focused dental IT specialists.`;

  return {
    title,
    description,
    openGraph: pageOpenGraph({
      title: `${title} | Red Rose Technologies`,
      description,
    }),
    alternates: localeAlternates(`/managed-it/${city.slug}`, params.locale),
  };
}

export default async function CityPage({ params: paramsPromise }: CityPageProps) {
  const params = await paramsPromise;
  const city = getCityBySlug(params.city);
  if (!city) notFound();

  return <CityLandingContent city={city} />;
}
