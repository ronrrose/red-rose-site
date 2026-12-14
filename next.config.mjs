// @ts-check
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // The redesigned pages' markup (content/rose/*.html) is imported as a string
  // and rendered on the server by components/rose/RosePage.tsx.
  webpack(config) {
    config.module.rules.push({ test: /content[\\/]rose[\\/].+\.html$/, type: "asset/source" });
    return config;
  },
  // The Spanish, French and Portuguese paths served the English page under a
  // foreign lang attribute. They now go permanently (308) to the English URL;
  // the query string is kept, so tracking parameters survive.
  async redirects() {
    return [
      { source: "/:lang(es|fr|pt)", destination: "/", permanent: true },
      { source: "/:lang(es|fr|pt)/:path*", destination: "/:path*", permanent: true },
      // Short addresses for print, cards and email: the team names lead to their pages.
      // Not permanent, so Shield and Labs can move to these addresses later without
      // browsers holding on to a cached redirect.
      // Vercel matches paths case-sensitively, so each address takes any mix of
      // capitals (/shield, /Shield, /SHIELD and so on), as people type them from print.
      { source: "/:short([sS][hH][iI][eE][lL][dD])", destination: "/managed-it", permanent: false },
      { source: "/:short([lL][aA][bB][sS])", destination: "/ai-clinics", permanent: false },
      // We never say "free" (Ron, 2026-12-13). The security check moved from
      // /free-security-check; printed QR codes, sent emails and their
      // unsubscribe links (?t= is kept) still land on the new address.
      { source: "/free-security-check", destination: "/complimentary-security-check", permanent: true },
      { source: "/free-security-check/:path*", destination: "/complimentary-security-check/:path*", permanent: true },
      // Rose replaced Ava as the site's host (2026-12). The old "Talk to Ava" page is retired;
      // anyone holding the old address meets Rose's introduction on the contact page.
      { source: "/ava", destination: "/contact", permanent: true },
    ];
  },
};

export default withNextIntl(nextConfig);
