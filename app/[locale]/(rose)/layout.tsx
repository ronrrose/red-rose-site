/* eslint-disable @next/next/no-css-tags, @next/next/no-sync-scripts --
   The redesign's design system ships as plain files in public/assets (the
   taste-skill kit: system.css, motion, moments). Its scripts load as plain
   module scripts, as in the approved mockup. Its four stylesheets load as one
   file, public/assets/rose-kit.css (scripts/build-rose-css.mjs: same order,
   comments stripped); the kit's backgrounds and icons files are left out
   because no page here uses them. */
import type { ReactNode } from "react";
import type { Viewport } from "next";
import { Red_Hat_Display, Red_Hat_Text } from "next/font/google";
import JsonLd from "@/components/JsonLd";
import ReloadIfSoftNavigated from "@/components/rose/ReloadIfSoftNavigated";
import type { Locale } from "@/i18n/config";

// Self-hosted at build time (the CSP allows fonts from this origin only).
const display = Red_Hat_Display({ subsets: ["latin"], variable: "--font-rh-display", display: "swap" });
const text = Red_Hat_Text({ subsets: ["latin"], variable: "--font-rh-text", display: "swap" });

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#ffffff",
};

/** Brand tokens: wine #8b1a1a on white, near-black ink. */
const TOKENS = `:root {
  --p-bg: #ffffff; --p-surface: #f2f0f0; --p-ink: #1a0306; --p-muted: #7a6768;
  --p-accent: #8b1a1a; --p-accent-ink: #ffffff; --p-action: #8b1a1a; --p-action-ink: #ffffff;
  --p-inv-bg: #1a0306; --p-inv-surface: #280f12; --p-inv-ink: #ffffff; --p-inv-muted: #a29394;
  --p-inv-accent: #ffffff; --p-inv-accent-ink: #1a0306; --p-inv-action: #ffffff; --p-inv-action-ink: #1a0306;
  --font-display: var(--font-rh-display), system-ui, sans-serif;
  --font-text: var(--font-rh-text), system-ui, sans-serif;
  --display-weight: 400;
  --display-tracking: -0.025em;
  --display-tracking-xl: -0.035em;
}
.rr-page { display: contents; }`;

// The hero enters once on load; motion.css holds content visible if scripts never run.
const ENTER =
  "document.documentElement.classList.add('m-enter');setTimeout(()=>document.documentElement.classList.add('m-enter-done'),700)";
const MOTION =
  "document.documentElement.classList.add('mo-js');setTimeout(()=>document.documentElement.classList.add('mo-safe'),2500)";


const MODULES = [
  "/assets/system.js",
  "/assets/motion/motion.js",
  "/assets/layout/layout.js",
  "/assets/site/checkup-form.js",
  // The accessibility button, the same one the classic pages show (components/AccessibilityWidget.tsx).
  "/assets/site/a11y.js",
  "/assets/site/focus-guard.js", // keeps keyboard focus clear of the fixed header, Rose and the a11y button
];

export default function RoseLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: { locale: Locale };
}) {
  return (
    <html
      lang={params.locale}
      className={`${display.variable} ${text.variable}`}
      data-type="service"
      data-radius="soft"
      data-buttons="tonal"
      data-motion=""
      // The inline scripts below add classes to <html> before React hydrates.
      suppressHydrationWarning
    >
      <head>
        <meta name="site-kind" content="other" />
        <meta name="page-type" content="service" />
        <link rel="stylesheet" href="/assets/rose-kit.css" />
        <style dangerouslySetInnerHTML={{ __html: TOKENS }} />
        <script dangerouslySetInnerHTML={{ __html: ENTER }} />
        <script dangerouslySetInnerHTML={{ __html: MOTION }} />
      </head>
      <body>
        {children}
        {MODULES.map((src) => (
          <script key={src} type="module" src={src} />
        ))}
        <JsonLd />
        <ReloadIfSoftNavigated />
      </body>
    </html>
  );
}
