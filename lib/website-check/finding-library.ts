import type { SiteCheckId, SiteFindingId } from "@/lib/website-check/types";

/**
 * Plain-English wording for every finding the Website Check can raise.
 *
 * STATUS: DRAFT, awaiting Ron's approval, like the Security Check library.
 * Written once by Claude (claude-opus-5-5) on 2026-12-14 and committed as
 * static copy, so no check ever calls a model to produce this text.
 *
 * Written for the person who runs a practice: short, plain, calm and
 * specific. Rules (tests/website-check-copy.test.ts enforces them): never the
 * word for no cost (say "complimentary"), no em or en dashes, no exclamation
 * marks, no numbers or statistics, never "certified" or a promise of an
 * outcome, and no legal conclusions. Privacy copy says what a tool can send
 * and to whom, and that booking and portal pages are where HIPAA risk
 * concentrates; it never says a practice breaks the law.
 */

export type SiteFindingCopy = {
  check: SiteCheckId;
  title: string;
  why: string;
  fix: string;
};

export const FINDING_LIBRARY: Record<SiteFindingId, SiteFindingCopy> = {
  /* ── Accessibility ── */
  a11y_score_low: {
    check: "accessibility",
    title: "Google's accessibility test flags problems on your homepage",
    why: "Google runs a standard automated accessibility test on every page it measures. A low score usually means patients who rely on a screen reader, a keyboard or larger text will run into barriers before they can call or book.",
    fix: "Work through the items Google lists above, starting with forms and buttons, then run this check again.",
  },
  a11y_lang_missing: {
    check: "accessibility",
    title: "Your homepage does not declare its language",
    why: "Screen readers use the page language to choose a voice and pronunciation. Without it, a patient who relies on one may hear your content read with the wrong accent or rules.",
    fix: "Add a lang attribute, such as lang=\"en\", to the opening html tag of every page.",
  },
  a11y_images_no_alt: {
    check: "accessibility",
    title: "Some images have no text description",
    why: "A screen reader announces an image with no alt text as a file name, or skips it. A patient who cannot see the page misses what the image shows, such as a doctor's photo or an insurance logo.",
    fix: "Give every meaningful image a short alt description, and give decorative images an empty alt attribute.",
  },
  a11y_inputs_no_label: {
    check: "accessibility",
    title: "Some form fields have no label a screen reader can announce",
    why: "When a field has no label, a screen reader says only \"edit text\", so a patient cannot tell whether it wants a name, a date of birth or an insurance number. On booking and patient forms, that can stop someone from finishing at all.",
    fix: "Connect a visible label to every field, or ask your booking or form vendor for its accessible version.",
  },
  a11y_links_no_name: {
    check: "accessibility",
    title: "Some links have no name",
    why: "Icon links, such as a phone, map or social media icon with no text, are announced only as \"link\". A patient using a screen reader cannot tell where they lead.",
    fix: "Add visible text or an aria-label to each icon link, for example \"Call our office\".",
  },
  a11y_buttons_no_name: {
    check: "accessibility",
    title: "Some buttons have no name",
    why: "A button made only of an icon, such as a menu button, is announced only as \"button\". On a phone, that menu may be the only way to reach your booking page.",
    fix: "Give each icon button an aria-label that says what it does, such as \"Open menu\".",
  },
  a11y_zoom_blocked: {
    check: "accessibility",
    title: "Your site stops patients from zooming in",
    why: "The page tells phones not to allow pinch to zoom. Patients with low vision, including many older patients, depend on zoom to read text and to tap the right button.",
    fix: "Remove user-scalable=no and any low maximum-scale value from the viewport tag in the page header.",
  },
  a11y_no_h1: {
    check: "accessibility",
    title: "Your homepage has no main heading",
    why: "Screen reader users often jump straight to the main heading to learn what a page is about. Without one, they have to listen through the page to find their place.",
    fix: "Mark the main headline on each page as its single top-level heading.",
  },
  a11y_title_missing: {
    check: "accessibility",
    title: "Your homepage has no page title",
    why: "The page title is the first thing a screen reader announces and the name on the browser tab. Without it, a patient with several tabs open cannot tell which one is your practice.",
    fix: "Give each page a title that names the page and the practice, such as \"New patients at Smile Dental\".",
  },

  /* ── Speed on phones ── */
  speed_score_low: {
    check: "speed",
    title: "Your homepage is slow on phones",
    why: "Google's phone test measures how quickly a visitor can see and use the page. Slow pages lose visitors before they reach the phone number or the booking button, and speed is one of the signals Google considers in search.",
    fix: "Compress large images, remove scripts and plugins the site no longer uses, and ask your host about caching.",
  },
  speed_lcp_slow: {
    check: "speed",
    title: "Real visitors wait too long for your main content",
    why: "This comes from Chrome users who actually visited your site. The largest part of the page, often the main photo or headline, takes longer to appear than Google recommends, and patients on a phone tend to give up while they wait.",
    fix: "Resize and compress the main image, serve it in a modern format, and load it before other images.",
  },
  speed_cls_high: {
    check: "speed",
    title: "Your page jumps around while it loads",
    why: "Real visitors see text and buttons move as images and banners load in. That leads to mis-taps, such as hitting the wrong link while reaching for the call button.",
    fix: "Set a width and height on images, and reserve space for banners and embeds so the layout holds still.",
  },
  speed_inp_slow: {
    check: "speed",
    title: "Your site is slow to respond to taps",
    why: "Real visitors tap a button or menu and wait before anything happens. That pause reads as a broken site, and patients may tap again or leave.",
    fix: "Trim heavy scripts such as chat widgets, sliders and unused tracking tools, or load them after the page is ready.",
  },
  speed_page_heavy: {
    check: "speed",
    title: "Your homepage code is unusually heavy",
    why: "The page's HTML alone is large before any images load. Page builders and pasted-in content often cause this, and it slows the first view on a phone connection.",
    fix: "Ask your developer to remove unused sections and inline code, or have Red Rose Studio review the build.",
  },
  speed_no_viewport: {
    check: "speed",
    title: "Your site is not set up for phones",
    why: "The page has no mobile viewport setting, so phones show a shrunken desktop layout that patients have to pinch and scroll to read. Google also treats a page like this as not built for phones.",
    fix: "Add a responsive viewport tag and a mobile layout, or ask Red Rose Studio about a phone-first rebuild.",
  },

  /* ── Patient privacy ── */
  trackers_on_booking: {
    check: "privacy",
    title: "Tracking tools run on your booking or patient pages",
    why: "Advertising and analytics tools on these pages can send the page address, what was clicked and sometimes what was typed to the company that makes the tool. Booking pages, patient portals and patient forms are where HIPAA risk concentrates, because a visit there can show that someone is, or wants to become, a patient.",
    fix: "Remove these tools from booking, portal and form pages, and review any that stay with your compliance advisor.",
  },
  session_replay: {
    check: "privacy",
    title: "A session recording tool runs on your site",
    why: "Session recording tools capture clicks, scrolling and mouse movement so a visit can be replayed later, and depending on setup they can capture what visitors type into forms. That data goes to the company that makes the tool.",
    fix: "Remove the recording tool, or at minimum keep it off every page with a form and turn on input masking.",
  },
  trackers_on_public: {
    check: "privacy",
    title: "Advertising or analytics tools report visits to other companies",
    why: "These tools tell the companies that make them which pages each visitor opens. On public pages like your homepage that is common, but the same tools tend to spread to booking and portal pages as a site changes, and those pages are where HIPAA risk concentrates.",
    fix: "Keep a list of every tool and who owns it, and set a rule that none of them load on booking, portal or form pages.",
  },
  tag_manager_present: {
    check: "privacy",
    title: "Google Tag Manager can load tools we cannot see",
    why: "Tag Manager loads other tracking tools from a container that your marketing vendor controls. Those tools do not appear in the page code, so neither this check nor your team can see them without opening the container.",
    fix: "Ask whoever manages your Tag Manager account for a list of every tag and the pages it runs on, and review it regularly.",
  },

  /* ── Found in search and AI answers ── */
  seo_title_missing: {
    check: "findability",
    title: "Your homepage title is missing or too short",
    why: "The page title is usually the headline patients see in Google results, and one of the first things search engines and AI tools read. A short or missing title gives a searching patient little reason to choose you.",
    fix: "Write a title that names the practice, its main service and its city, such as \"Family dentist in your city, Smile Dental\".",
  },
  seo_description_missing: {
    check: "findability",
    title: "Your homepage has no description for search results",
    why: "Without a meta description, Google picks a piece of page text on its own, which can be a cookie notice or a menu. The description is your chance to tell a searching patient why to call you.",
    fix: "Add a meta description of a sentence or two that says who you serve, where, and how to book.",
  },
  schema_missing: {
    check: "findability",
    title: "Search engines and AI tools get no structured facts about your practice",
    why: "Structured data is a short block of code that states your practice name, address, phone and hours in a form machines read reliably. Without it, Google and AI assistants have to work these details out from the page.",
    fix: "Add LocalBusiness structured data, or a closer type such as Dentist or MedicalClinic, with your name, address, phone and hours.",
  },
  schema_no_local_business: {
    check: "findability",
    title: "Your structured data does not say you are a local practice",
    why: "The site has structured data, but none of it identifies a local business or medical practice. That type is what ties your website to map results and to the practice details AI assistants repeat.",
    fix: "Add a LocalBusiness type, or a closer one such as Dentist, Physician or MedicalClinic, alongside what is already there.",
  },
  schema_no_nap: {
    check: "findability",
    title: "Your structured data leaves out your address or phone",
    why: "Your structured data names a local practice but leaves out the street address or the phone number. Search engines compare these details across the web, and gaps make it harder to match your site to your map listing.",
    fix: "Add the full street address and main phone number, written exactly as they appear on your Google Business Profile.",
  },
  sitemap_missing: {
    check: "findability",
    title: "We could not find a sitemap",
    why: "A sitemap lists the pages you want found, which helps search engines pick up new pages such as a new service or location. Without one, they rely on following links and can miss pages.",
    fix: "Publish a sitemap at /sitemap.xml and name it in robots.txt; most website platforms can create one for you.",
  },
  robots_blocks_all: {
    check: "findability",
    title: "Your robots.txt file tells search engines to stay out",
    why: "The file asks every search engine not to read any page on the site. This is often left over from when the site was being built, and it can keep the practice out of search results.",
    fix: "Remove the \"Disallow: /\" line from the general section of robots.txt, then ask Google to look at the site again.",
  },
  robots_blocks_ai: {
    check: "findability",
    title: "Your robots.txt file turns away some AI tools",
    why: "The file asks the AI tools named above not to read your site. Some of these names control whether AI companies can learn from your pages, and some control whether their assistants can find and cite you. Blocking them can be a deliberate choice.",
    fix: "If you want patients to find you through AI assistants, lift the blocks on their search tools and keep only the ones you chose on purpose.",
  },
  noindex_home: {
    check: "findability",
    title: "Your homepage asks search engines not to list it",
    why: "A noindex instruction tells Google and others to leave the homepage out of results, so patients searching for your name may not find the site. It is usually left over from a rebuild.",
    fix: "Remove the noindex instruction from the homepage, then request indexing in Google Search Console.",
  },

  /* ── Security basics ── */
  https_missing: {
    check: "security",
    title: "Your homepage does not load securely",
    why: "Browsers mark a page without working HTTPS as not secure, and anything a patient types travels without encryption. That warning is the first thing a cautious patient notices.",
    fix: "Ask your web host to install a valid certificate and send every visit to the https:// address.",
  },
  http_no_redirect: {
    check: "security",
    title: "Plain HTTP visits are not moved to HTTPS",
    why: "Anyone who types your address without https, or follows an old link, gets an unencrypted page. On public Wi-Fi, such as in a waiting room, that page can be read or changed in transit.",
    fix: "Set your site or host to permanently redirect every http:// request to https://.",
  },
  headers_missing: {
    check: "security",
    title: "Some browser security settings are missing",
    why: "Security headers tell a visitor's browser how to protect your pages, for example to refuse being framed inside a fake site. Without them, your site relies on the browser's weakest defaults.",
    fix: "Ask your web developer or host to add the missing headers listed above; most hosts can set them in one place.",
  },
};

/** One positive line per check, used when a check finds fewer than three issues. */
export const STRENGTH_TITLES: Record<SiteCheckId, string> = {
  accessibility: "No accessibility barriers turned up",
  speed: "Your site is quick on phones",
  privacy: "No tracking tools on the pages we read",
  findability: "Search engines and AI tools can read your site",
  security: "Your website loads securely",
};
