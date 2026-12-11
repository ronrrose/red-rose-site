// Red Rose email signature system: brand tokens and approved copy.
// Every word here is either already on redrosetechnologies.com or in Ron's own signature.
// Change copy here, then run `node scripts/email-signatures/build.mjs`.

export const SITE = "https://www.redrosetechnologies.com";
export const ASSET_BASE = `${SITE}/email/v1`;

export const color = {
  ink: "#1A0306", // oxblood black: names, headings, the brand card
  red: "#8B1A1A", // Red Rose red: labels, buttons, rules
  surface: "#F2F0F0", // light panels
  hairline: "#E6DEDE", // dividers on white
  muted: "#6E5B5C", // secondary text on white (AA on white and on surface)
  white: "#FFFFFF",
  cardSurface: "#280F12", // inner band on the brand card
  cardMuted: "#C9B9BA", // secondary text on the brand card (AA on ink and cardSurface)
  cardAccent: "#F3C3C0", // labels on the brand card (AA on ink)
};

export const font = {
  display: "'Red Hat Display', Arial, Helvetica, sans-serif",
  text: "'Red Hat Text', Arial, Helvetica, sans-serif",
};

export const company = {
  name: "Red Rose Technologies",
  tagline: "IT and security for healthcare practices",
  phone: "941-206-4709",
  phoneHref: "tel:+19412064709",
  web: "redrosetechnologies.com",
  place: "Lakewood Ranch, Florida",
  reach: "Clients in Florida, California, New York and Texas",
  // Same hours as the site, its schema and tests/business-hours.test.ts.
  hours: "Monday to Friday, 8am to 6pm Eastern",
  hoursShort: "Mon to Fri, 8am to 6pm ET",
  info: "info@redrosetechnologies.com",
  microsoft: "Microsoft Partner (ID 6963034)",
  anthropic: "Verified in Anthropic's Cyber Verification Program (Defense Access)",
  booking: "https://ro.am/ronrose/meeting",
  roseTour: `${SITE}/?rose=play`,
};

// The three services, in the order the site shows them. Ron (2026-12-11): "three teams behind one
// front door" read as clever but unclear, so the signature calls them three connected services.
export const servicesHeading = "Three connected services to support you";

export const doors = [
  { key: "studio", name: "Red Rose Studio", short: "Studio", line: "Your website, search listings and marketing.", path: "/studio" },
  { key: "shield", name: "Red Rose Shield", short: "Shield", line: "Help desk, network, backups, security and HIPAA.", offer: "From $149 per user, per month", path: "/managed-it" },
  { key: "labs", name: "Red Rose Labs", short: "Labs", line: "AI for the phones, the front desk and the paperwork.", path: "/ai-clinics" },
];

// Rotating campaign banners. Each runs as its own scheduled CodeTwo rule.
export const banners = [
  {
    key: "shield",
    file: "banner-shield.jpg",
    alt: "Red Rose Shield. Managed IT and security for medical and dental practices. From $149 per user, per month. See Shield plans.",
    path: "/managed-it",
  },
  {
    key: "labs",
    file: "banner-labs.jpg",
    alt: "Red Rose Labs. Four assistants, side by side, live: Claude, ChatGPT, Gemini and Copilot on your own work. Book a live AI demo.",
    path: "/ai-clinics",
  },
  {
    key: "studio",
    file: "banner-studio.jpg",
    alt: "Red Rose Studio. Websites, search listings and marketing for practices. Connected with your IT and security services. Talk to Red Rose Studio.",
    path: "/studio",
  },
  {
    key: "rose",
    file: "banner-rose.jpg",
    alt: "Meet Rose, our AI-generated host. A 28-second video on how we secure your practice and keep you on top of HIPAA, with captions. Play the video.",
    path: "/?rose=play",
  },
  {
    key: "quote",
    file: "banner-quote.jpg",
    alt: "Ron looked at what we were spending and found $75,000 a year in savings. Dr. Yudancy Gangi, DMD, Gangi Dental Care, Bradenton. One client's reported result. Book a free IT checkup.",
    path: "/contact",
  },
];

// Ron's own notice from his current signature, word for word.
export const disclaimer =
  "Red Rose Technologies Confidentiality Notice: This message is intended solely for the individual or entity to whom it is addressed. It may contain information that is proprietary, privileged, confidential, or otherwise legally exempt from disclosure. If you are not the intended recipient, you are not authorized to read, print, retain, copy, or distribute this message or any part of it. If you have received this message in error, please notify the sender immediately by replying to this email and delete all copies of this message.";

// Shown only to government recipients (a recipient-domain rule in CodeTwo).
// Values come from Ron's current signature.
export const procurement = {
  uei: "LV4VFAH91YR5",
  cage: "9XGA9",
  naics: "423430, 541511, 541512, 541513, 541519",
  reseller: "Authorized reseller through Ingram Micro and Pax8",
};

// Link tags so every click shows up in the site's analytics.
export function tagged(path, content, campaign = "email-signature") {
  const url = new URL(path, SITE);
  url.searchParams.set("utm_source", "email-signature");
  url.searchParams.set("utm_medium", "email");
  url.searchParams.set("utm_campaign", campaign);
  url.searchParams.set("utm_content", content);
  return url.toString();
}
