/**
 * The /work portfolio: live sites Red Rose built, and client sites we look
 * after every month. Only facts we can check go on the page (what we did, the
 * platform, a link to the live site). No results, numbers or prices. How each
 * one was confirmed is listed in the pull request that added it.
 *
 * Screenshots live in public/work, captured from the live sites at 1440x900
 * and 390x844 (2x) and encoded as WebP:
 *   <slug>-desktop-720.webp, <slug>-desktop-1440.webp
 *   <slug>-phone-390.webp,   <slug>-phone-780.webp
 *
 * Ron confirmed every client below on 2026-12-12. A new client needs his yes
 * before it goes on this list.
 */

export type WorkSite = {
  slug: string;
  name: string;
  /** client: another business or organization. own: a brand Ron Rose founded. */
  kind: "client" | "own";
  /**
   * built: we made the site (from scratch, a redesign or in house).
   * care: we look after the site each month (updates, backups, monitoring).
   * A care site never claims we built it, on the page or in its schema.
   */
  role: "built" | "care";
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
    role: "built",
    url: "https://gsfitnessfl.com/",
    host: "gsfitnessfl.com",
    summary:
      "A new site for a virtual personal trainer. Visitors book a complimentary 15-minute workout on Google Meet straight from the trainer's Google Calendar.",
    facts: ["Built from scratch", "Static HTML on Vercel"],
  },
  {
    slug: "occupational-medical-care",
    name: "Occupational Medical Care",
    kind: "client",
    role: "built",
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
    role: "built",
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
    role: "built",
    url: "https://accreditedtaxadvisors.com/",
    host: "accreditedtaxadvisors.com",
    summary:
      "A site for an owner-run tax practice in New York, with its services, steps for new clients and consultation booking.",
    facts: ["Built from scratch", "Static HTML on Vercel"],
  },
  {
    slug: "brhpc",
    name: "Broward Regional Health Planning Council",
    kind: "client",
    role: "built",
    url: "https://www.brhpc.org/",
    host: "brhpc.org",
    summary:
      "The site for Broward County's regional health planning council, with its health programs, publications, data and careers.",
    facts: ["Built from scratch", "Monthly updates, backups and monitoring", "Duda"],
  },
  {
    slug: "hivpc",
    name: "Broward County HIV Health Services Planning Council",
    kind: "client",
    role: "built",
    url: "https://www.browardhivpc.org/",
    host: "browardhivpc.org",
    summary:
      "The site for the Broward County board that plans HIV care and sets priorities for Ryan White Part A funds, with its calendar, committees and publications.",
    facts: ["Built from scratch", "Monthly updates, backups and monitoring", "Duda"],
  },
  {
    slug: "red-rose-technologies",
    name: "Red Rose Technologies",
    kind: "own",
    role: "built",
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
    role: "built",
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
    role: "built",
    url: "https://risegrowown.org/",
    host: "risegrowown.org",
    more: [{ url: "https://class.risegrowown.org/", host: "class.risegrowown.org", label: "Open RGO Class" }],
    summary:
      "A complimentary stock market program for high school classrooms: the program site and RGO Class, the game students play in a browser.",
    facts: ["Built and run in house", "Next.js on Cloudflare"],
  },
];

/**
 * The before and after film of this site's own redesign (live December 7, 2026).
 * Before: the old homepage, captured December 7. After: the live homepage, recorded December 13, 2026.
 */
export const BEFORE_AFTER = {
  src: "/work/red-rose-technologies-before-after-2026-12-13-1280x720.mp4",
  poster: "/work/red-rose-technologies-before-after-2026-12-13-poster-1280.webp",
  width: 1280,
  height: 720,
  seconds: 36,
};

export const shot = (slug: string, view: "desktop" | "phone", width: number) => `/work/${slug}-${view}-${width}.webp`;
