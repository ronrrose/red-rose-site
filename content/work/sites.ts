/**
 * The /work portfolio: live sites Red Rose built. Only facts we can check go
 * on the page (what we did, the platform, a link to the live site). No
 * results, numbers or prices. How each one was confirmed is listed in the
 * pull request that added it.
 *
 * Screenshots live in public/work, captured from the live sites at 1440x900
 * and 390x844 (2x) and encoded as WebP:
 *   <slug>-desktop-720.webp, <slug>-desktop-1440.webp
 *   <slug>-phone-390.webp,   <slug>-phone-780.webp
 *
 * Client names here need Ron's yes before the page goes live (see the PR).
 */

export type WorkSite = {
  slug: string;
  name: string;
  /** client: built for another business. own: a brand Ron Rose founded. */
  kind: "client" | "own";
  /** The live site; host is what the link text shows. */
  url: string;
  host: string;
  /** Extra live links that belong to the same entry (shown after the main one). */
  more?: { url: string; host: string; label: string }[];
  /** One plain sentence: who it is for and what the site does. */
  summary: string;
  /** Short verifiable facts: what we did, then the platform. */
  facts: string[];
  /** Required when the screenshots show AI-generated people or footage. */
  aiNote?: string;
};

export const WORK_SITES: WorkSite[] = [
  {
    slug: "gs-fitness",
    name: "GS Fitness Personal Training",
    kind: "client",
    url: "https://gsfitnessfl.com/",
    host: "gsfitnessfl.com",
    summary:
      "A new site for a virtual personal trainer. Visitors book a free 15-minute workout straight into the trainer's Google Calendar.",
    facts: ["Built from scratch", "Static HTML on Vercel"],
  },
  {
    slug: "occupational-medical-care",
    name: "Occupational Medical Care",
    kind: "client",
    url: "https://www.occmedcare.com/",
    host: "occmedcare.com",
    summary:
      "A new site for an occupational medicine practice with clinics in Pasadena and Nederland, Texas, with separate paths for employers and injured workers.",
    facts: ["Replaced the old site", "English and Spanish", "Next.js on Vercel"],
  },
  {
    slug: "enovi-solutions",
    name: "Enovi Solutions",
    kind: "client",
    url: "https://www.enovisolutions.com/",
    host: "enovisolutions.com",
    summary:
      "A new site for a back-office services firm that handles bookkeeping, billing, data cleanup, websites and software for small businesses.",
    facts: ["Built from scratch", "Next.js on Vercel"],
    aiNote: "The people in this site's photos are AI-generated.",
  },
  {
    slug: "accredited-tax-advisors",
    name: "Accredited Tax Advisors",
    kind: "client",
    url: "https://accreditedtaxadvisors.com/",
    host: "accreditedtaxadvisors.com",
    summary:
      "A site for an owner-run tax practice in New York, with its services, steps for new clients and consultation booking.",
    facts: ["Built from scratch", "Static HTML on Vercel"],
  },
  {
    slug: "red-rose-technologies",
    name: "Red Rose Technologies",
    kind: "own",
    url: "https://www.redrosetechnologies.com/",
    host: "redrosetechnologies.com",
    summary: "This site. Redesigned in December 2026, with Rose as its host.",
    facts: ["Redesigned", "Next.js on Vercel"],
    aiNote: "Rose, the host, is AI-generated.",
  },
  {
    slug: "ciy-capital",
    name: "CIY Capital",
    kind: "own",
    url: "https://www.ciycapital.com/",
    host: "ciycapital.com",
    summary: "Ron Rose's trading education brand: daily NQ futures prep, live sessions and memberships.",
    facts: ["Built and run in house", "Next.js on Vercel"],
    aiNote: "The background video on this site is AI-generated.",
  },
  {
    slug: "rise-grow-own",
    name: "Rise Grow Own",
    kind: "own",
    url: "https://risegrowown.org/",
    host: "risegrowown.org",
    more: [{ url: "https://class.risegrowown.org/", host: "class.risegrowown.org", label: "Open RGO Class" }],
    summary:
      "A free stock market program for high school classrooms: the program site and RGO Class, the game students play in a browser.",
    facts: ["Built and run in house", "Next.js on Cloudflare"],
  },
];

/** The before and after film of this site's own redesign (live December 7, 2026). */
export const BEFORE_AFTER = {
  src: "/work/red-rose-technologies-before-after-1280x720.mp4",
  poster: "/work/red-rose-technologies-before-after-poster-1280.webp",
  width: 1280,
  height: 720,
  seconds: 36,
};

export const shot = (slug: string, view: "desktop" | "phone", width: number) => `/work/${slug}-${view}-${width}.webp`;
