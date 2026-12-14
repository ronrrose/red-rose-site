/**
 * The tracking tools the Website Check looks for, and how it spots them.
 *
 * A fixed catalogue: the result only ever names a tool by the display name
 * below, so nothing a page says about itself reaches the visitor. Detection
 * reads three places in the HTML and nothing else:
 *   - script src addresses, plus iframe and img src addresses (pixels)
 *   - the text of inline scripts (well-known loader snippets)
 * Link tags, prefetch hints and ordinary page text are never matched, so a
 * blog post that mentions a tool does not count as the tool being present.
 *
 * Pure functions, no network. Every pattern is a plain literal or a single
 * character class followed by a literal, so a hostile page cannot make the
 * matching slow.
 */

export type TrackerCategory = "advertising" | "analytics" | "session_replay" | "tag_manager";

export type TrackerDef = {
  /** Display name, shown to the visitor. */
  name: string;
  category: TrackerCategory;
  /** The company the tool reports to, for the details list. */
  company: string;
  /** Matched against src addresses and inline script text. */
  urls: RegExp[];
  /** Matched against inline script text only. */
  inline: RegExp[];
};

export const TRACKER_CATALOGUE: readonly TrackerDef[] = [
  /* Advertising and analytics */
  {
    name: "Meta Pixel",
    category: "advertising",
    company: "Meta",
    urls: [/connect\.facebook\.net\/[a-z_]{2,8}\/fbevents\.js/i, /connect\.facebook\.net\/signals\//i, /facebook\.com\/tr[/?]/i],
    inline: [/\bfbq\s*\(\s*['"]init['"]/],
  },
  {
    name: "Google Analytics",
    category: "analytics",
    company: "Google",
    urls: [
      /google-analytics\.com\/(?:analytics|ga|urchin)\.js/i,
      /googletagmanager\.com\/gtag\/js\?[^"'\s<>]{0,40}id=(?:g|ua|gt)-/i,
    ],
    inline: [
      /\bgtag\s*\(\s*['"]config['"]\s*,\s*['"](?:g|ua|gt)-/i,
      /\bga\s*\(\s*['"]create['"]/,
      /GoogleAnalyticsObject/,
      /\b_gaq\.push\b/,
    ],
  },
  {
    name: "Google Ads",
    category: "advertising",
    company: "Google",
    urls: [
      /googletagmanager\.com\/gtag\/js\?[^"'\s<>]{0,40}id=aw-/i,
      /googleadservices\.com\/pagead\/conversion/i,
      /googleads\.g\.doubleclick\.net\/pagead\//i,
    ],
    inline: [/\bgtag\s*\(\s*['"]config['"]\s*,\s*['"]aw-/i, /\bgoogle_conversion_id\b/],
  },
  {
    name: "Google Tag Manager",
    category: "tag_manager",
    company: "Google",
    urls: [/googletagmanager\.com\/gtm\.js/i, /googletagmanager\.com\/ns\.html/i],
    inline: [/['"]gtm\.start['"]/],
  },
  {
    name: "TikTok Pixel",
    category: "advertising",
    company: "TikTok",
    urls: [/analytics\.tiktok\.com\/i18n\/pixel\//i],
    inline: [/\bttq\.load\s*\(/, /\bTiktokAnalyticsObject\b/],
  },
  {
    name: "LinkedIn Insight Tag",
    category: "advertising",
    company: "LinkedIn",
    urls: [/snap\.licdn\.com\/li\.lms-analytics\//i, /px\.ads\.linkedin\.com\//i],
    inline: [/\b_linkedin_partner_id\b/],
  },
  {
    name: "Microsoft Advertising",
    category: "advertising",
    company: "Microsoft",
    urls: [/bat\.bing\.com\/(?:bat\.js|action\/)/i],
    inline: [/\buetq\b/],
  },
  {
    name: "X (Twitter) Pixel",
    category: "advertising",
    company: "X",
    urls: [/static\.ads-twitter\.com\/(?:uwt|oct)\.js/i, /analytics\.twitter\.com\/i\/adsct/i, /\/\/t\.co\/i\/adsct/i],
    inline: [/\btwq\s*\(\s*['"](?:init|config)['"]/],
  },
  {
    name: "Snap Pixel",
    category: "advertising",
    company: "Snap",
    urls: [/sc-static\.net\/scevent\.min\.js/i, /tr\.snapchat\.com\//i],
    inline: [/\bsnaptr\s*\(\s*['"]init['"]/],
  },
  {
    name: "Pinterest Tag",
    category: "advertising",
    company: "Pinterest",
    urls: [/s\.pinimg\.com\/ct\/core\.js/i, /ct\.pinterest\.com\/v3/i],
    inline: [/\bpintrk\s*\(\s*['"]load['"]/],
  },
  {
    name: "Nextdoor Pixel",
    category: "advertising",
    company: "Nextdoor",
    urls: [/ads\.nextdoor\.com\/public\/pixel\//i, /flask\.nextdoor\.com\//i],
    inline: [/\bndp\s*\(\s*['"]init['"]/],
  },

  /* Session replay: tools that can record what a visitor does on the page */
  {
    name: "Microsoft Clarity",
    category: "session_replay",
    company: "Microsoft",
    urls: [/clarity\.ms\/tag\//i],
    inline: [],
  },
  {
    name: "Hotjar",
    category: "session_replay",
    company: "Hotjar",
    urls: [/static\.hotjar\.com\/c\/hotjar-/i, /script\.hotjar\.com\//i],
    inline: [/\b_hjSettings\b/],
  },
  {
    name: "FullStory",
    category: "session_replay",
    company: "FullStory",
    urls: [/fullstory\.com\/s\/fs\.js/i, /edge\.fullstory\.com\//i],
    inline: [/\b_fs_org\b/],
  },
  {
    name: "Mouseflow",
    category: "session_replay",
    company: "Mouseflow",
    urls: [/cdn\.mouseflow\.com\/projects\//i],
    inline: [/\b_mfq\b/],
  },
  {
    name: "Lucky Orange",
    category: "session_replay",
    company: "Lucky Orange",
    urls: [/tools\.luckyorange\.com\//i],
    inline: [/\b__lo_site_id\b/],
  },
  {
    name: "Smartlook",
    category: "session_replay",
    company: "Smartlook",
    urls: [/web-sdk\.smartlook\.com\//i, /rec\.smartlook\.com\//i],
    inline: [/\bsmartlook\s*\(\s*['"]init['"]/],
  },
  {
    name: "LogRocket",
    category: "session_replay",
    company: "LogRocket",
    urls: [/cdn\.(?:logrocket\.(?:io|com)|lr-ingest\.(?:io|com)|lr-in\.com|lr-in-prod\.com)\//i],
    inline: [/\bLogRocket\.init\s*\(/],
  },
  {
    name: "Crazy Egg",
    category: "session_replay",
    company: "Crazy Egg",
    urls: [/script\.crazyegg\.com\/pages\/scripts\//i],
    inline: [],
  },
];

const BY_NAME = new Map(TRACKER_CATALOGUE.map((t) => [t.name, t]));

/** The catalogue entry for a display name, or undefined for a name not in the list. */
export function trackerByName(name: string): TrackerDef | undefined {
  return BY_NAME.get(name);
}

/** Advertising, analytics and session replay tools: the ones that report visits to a third party. */
export function reportsVisits(name: string): boolean {
  const c = BY_NAME.get(name)?.category;
  return c === "advertising" || c === "analytics" || c === "session_replay";
}

export function isSessionReplay(name: string): boolean {
  return BY_NAME.get(name)?.category === "session_replay";
}

/* ── Reading the HTML ───────────────────────────────────────────────────── */

export type TrackerEvidence = {
  /** script, iframe and img src values. */
  srcs: string[];
  /** Text of inline scripts (JSON-LD excluded). */
  inline: string[];
};

const MAX_INLINE_CHARS = 2_000_000;

function attr(tag: string, name: string): string | null {
  const re = new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'>]+))`, "i");
  const m = re.exec(tag);
  return m ? (m[1] ?? m[2] ?? m[3] ?? "") : null;
}

/** Collect script, iframe and img sources and inline script text. Linear scan, no rendering. */
export function trackerEvidence(html: string): TrackerEvidence {
  // ASCII-only lowercase keeps every index in step with the original string.
  const lower = html.replace(/[A-Z]+/g, (m) => m.toLowerCase());
  const srcs: string[] = [];
  const inline: string[] = [];
  let inlineChars = 0;

  let i = 0;
  while ((i = lower.indexOf("<script", i)) !== -1) {
    const after = lower.charCodeAt(i + 7);
    // "<script" must be the whole tag name (followed by space, slash or >).
    if (!(after === 62 || after === 47 || after === 32 || (after >= 9 && after <= 13))) {
      i += 7;
      continue;
    }
    const tagEnd = lower.indexOf(">", i);
    if (tagEnd === -1) break;
    const tag = html.slice(i, tagEnd + 1);
    const close = lower.indexOf("</script", tagEnd);
    const bodyEnd = close === -1 ? lower.length : close;
    const src = attr(tag, "src");
    if (src) srcs.push(src);
    const type = (attr(tag, "type") ?? "").toLowerCase();
    if (!src && !type.includes("ld+json") && inlineChars < MAX_INLINE_CHARS) {
      const body = html.slice(tagEnd + 1, bodyEnd);
      inline.push(body);
      inlineChars += body.length;
    }
    i = close === -1 ? lower.length : close + 8;
  }

  // [^<>] keeps each try short when a page is full of unclosed tags.
  for (const re of [/<iframe\b[^<>]*>/gi, /<img\b[^<>]*>/gi]) {
    for (const m of Array.from(html.matchAll(re))) {
      const src = attr(m[0], "src");
      if (src) srcs.push(src);
    }
  }
  return { srcs, inline };
}

/** Display names of the catalogue tools present, in catalogue order. */
export function detectTrackersIn(ev: TrackerEvidence): string[] {
  const found: string[] = [];
  for (const t of TRACKER_CATALOGUE) {
    const hit =
      t.urls.some((re) => ev.srcs.some((s) => re.test(s)) || ev.inline.some((s) => re.test(s))) ||
      t.inline.some((re) => ev.inline.some((s) => re.test(s)));
    if (hit) found.push(t.name);
  }
  return found;
}

export function detectTrackers(html: string): string[] {
  return detectTrackersIn(trackerEvidence(html));
}
