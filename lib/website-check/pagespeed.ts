import type { SpeedMeasure } from "@/lib/website-check/types";

/**
 * Google PageSpeed Insights, mobile run, as the speed and accessibility
 * measure for the Website Check.
 *
 * The one call this module makes goes to Google's fixed API host, never to
 * the practice's site, so it uses the platform fetch rather than the SSRF
 * fenced client. The practice's homepage address travels only as the url
 * query parameter, and only after parseTarget has accepted the host.
 *
 * Never throws. Any error, a 429 from the daily quota, a timeout or a
 * response we cannot read gives null, and the check grades without it.
 * The API key is optional (PAGESPEED_API_KEY); without one Google applies a
 * lower shared quota.
 */

export const PAGESPEED_ENDPOINT = "https://www.googleapis.com/pagespeedonline/v5/runPagespeed";
export const PAGESPEED_TIMEOUT_MS = 40_000;
const MAX_FAILING_AUDITS = 8;

export type PageSpeedOptions = {
  apiKey?: string;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
};

/** The request URL. Exported so tests can assert exactly what is sent. */
export function pageSpeedRequestUrl(url: string, apiKey?: string): string {
  const q = new URLSearchParams();
  q.set("url", url);
  q.set("strategy", "mobile");
  q.append("category", "performance");
  q.append("category", "accessibility");
  q.append("category", "seo");
  if (apiKey) q.set("key", apiKey);
  return `${PAGESPEED_ENDPOINT}?${q.toString()}`;
}

export async function fetchPageSpeed(url: string, opts: PageSpeedOptions = {}): Promise<SpeedMeasure | null> {
  const apiKey = opts.apiKey ?? (process.env.PAGESPEED_API_KEY || undefined);
  const timeoutMs = opts.timeoutMs ?? PAGESPEED_TIMEOUT_MS;
  const fetchImpl = opts.fetchImpl ?? fetch;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    // Race the abort as well, so a fetch implementation that ignores the
    // signal still cannot hold the check past the timeout.
    const aborted = new Promise<null>((resolve) => controller.signal.addEventListener("abort", () => resolve(null)));
    const run = (async () => {
      const res = await fetchImpl(pageSpeedRequestUrl(url, apiKey), {
        method: "GET",
        headers: { Accept: "application/json" },
        signal: controller.signal,
        cache: "no-store",
      });
      if (!res.ok) return null;
      return parsePageSpeed(await res.json());
    })();
    return await Promise.race([run.catch(() => null), aborted]);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
    controller.abort();
  }
}

/* ── Parsing ────────────────────────────────────────────────────────────── */

type Json = Record<string, unknown>;

function obj(v: unknown): Json | null {
  return v && typeof v === "object" && !Array.isArray(v) ? (v as Json) : null;
}

function num(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

function score100(category: unknown): number | null {
  const s = num(obj(category)?.score);
  if (s === null || s < 0 || s > 1) return null;
  return Math.round(s * 100);
}

function auditValue(audits: Json | null, id: string): number | null {
  const v = num(obj(audits?.[id])?.numericValue);
  return v === null || v < 0 ? null : v;
}

function fieldPercentile(metrics: Json | null, key: string): number | null {
  const v = num(obj(metrics?.[key])?.percentile);
  return v === null || v < 0 ? null : v;
}

const AUDIT_ID = /^[a-z0-9-]{1,80}$/;

/** Google's audit titles carry Markdown code marks; keep the words, drop the marks. */
function cleanTitle(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const printable = Array.from(raw, (ch) => {
    const c = ch.charCodeAt(0);
    return c < 32 || c === 127 ? " " : ch;
  }).join("");
  const t = printable.replace(/`/g, "").replace(/\s+/g, " ").trim();
  if (!t) return null;
  return t.length > 160 ? `${t.slice(0, 157).trimEnd()}...` : t;
}

/**
 * Map a PageSpeed Insights v5 response to our SpeedMeasure. Pure, for tests.
 * Returns null when the response has no Lighthouse result, Lighthouse
 * reports a run error, or no category score came back.
 */
export function parsePageSpeed(json: unknown): SpeedMeasure | null {
  const root = obj(json);
  const lh = obj(root?.lighthouseResult);
  if (!lh) return null;
  const runtimeError = obj(lh.runtimeError);
  if (runtimeError && typeof runtimeError.code === "string" && runtimeError.code !== "NO_ERROR") return null;

  const categories = obj(lh.categories);
  const audits = obj(lh.audits);
  const performance = score100(categories?.performance);
  const accessibility = score100(categories?.accessibility);
  const seo = score100(categories?.seo);
  if (performance === null && accessibility === null && seo === null) return null;

  const lcp = auditValue(audits, "largest-contentful-paint");
  const cls = auditValue(audits, "cumulative-layout-shift");
  const tbt = auditValue(audits, "total-blocking-time");

  // Real-visitor data (Chrome UX Report). CLS is reported multiplied by 100.
  const metrics = obj(obj(root?.loadingExperience)?.metrics);
  let field: SpeedMeasure["field"] = null;
  if (metrics) {
    const fLcp = fieldPercentile(metrics, "LARGEST_CONTENTFUL_PAINT_MS");
    const fInp = fieldPercentile(metrics, "INTERACTION_TO_NEXT_PAINT");
    const fCls = fieldPercentile(metrics, "CUMULATIVE_LAYOUT_SHIFT_SCORE");
    if (fLcp !== null || fInp !== null || fCls !== null) {
      field = {
        lcpMs: fLcp === null ? null : Math.round(fLcp),
        inpMs: fInp === null ? null : Math.round(fInp),
        cls: fCls === null ? null : Math.round(fCls) / 100,
      };
    }
  }

  // Failing accessibility audits: score exactly 0, heaviest first, Google's own titles.
  const failing: Array<{ id: string; title: string; weight: number; order: number }> = [];
  const refs = obj(categories?.accessibility)?.auditRefs;
  if (Array.isArray(refs)) {
    refs.forEach((ref, order) => {
      const id = obj(ref)?.id;
      if (typeof id !== "string" || !AUDIT_ID.test(id)) return;
      const audit = obj(audits?.[id]);
      if (!audit || audit.score !== 0) return;
      const title = cleanTitle(audit.title);
      if (!title) return;
      failing.push({ id, title, weight: num(obj(ref)?.weight) ?? 0, order });
    });
  }
  failing.sort((a, b) => b.weight - a.weight || a.order - b.order);

  return {
    source: "pagespeed",
    performance,
    accessibility,
    seo,
    lcpMs: lcp === null ? null : Math.round(lcp),
    cls: cls === null ? null : Math.round(cls * 1000) / 1000,
    tbtMs: tbt === null ? null : Math.round(tbt),
    field,
    failingAudits: failing.slice(0, MAX_FAILING_AUDITS).map(({ id, title }) => ({ id, title })),
  };
}
