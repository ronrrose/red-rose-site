import { ReactNode } from "react";
import { notFound } from "next/navigation";
import { isLocale, locales } from "@/i18n/config";

/*
 * The locale segment only checks the locale. Each route group renders its own
 * <html>: (classic) is the original site chrome (nav, footer, chat, Tailwind),
 * (rose) is the 2026-12 redesign (home, /managed-it, /credits) with its own
 * stylesheets and scripts. Moving between the two is a full page load.
 */
export const dynamic = "force-static";
// Only the real locales. Anything else (say /old-page.php, which skips the
// middleware) falls through to app/not-found.tsx instead of being rendered on
// demand as a fake locale, which Next 14 answers with an empty error shell.
export const dynamicParams = false;

export async function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default async function LocaleSegmentLayout({
  children,
  params: paramsPromise,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const params = await paramsPromise;
  if (!isLocale(params.locale)) {
    notFound();
  }
  return children;
}
