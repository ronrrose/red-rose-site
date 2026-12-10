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
      // Vercel matches paths case-sensitively, so the capitalised spelling someone
      // may type from the pamphlet gets its own entry.
      { source: "/shield", destination: "/managed-it", permanent: false },
      { source: "/Shield", destination: "/managed-it", permanent: false },
      { source: "/labs", destination: "/ai-clinics", permanent: false },
      { source: "/Labs", destination: "/ai-clinics", permanent: false },
    ];
  },
};

export default withNextIntl(nextConfig);
