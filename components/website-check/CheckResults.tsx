"use client";

import { AlertTriangle, CheckCircle2, MinusCircle, XCircle } from "lucide-react";
import {
  SITE_CHECK_LABELS,
  SITE_CHECK_ORDER,
  SITE_RESULT_DISCLAIMER,
  type PageKind,
  type SiteCheckResult,
  type SiteCheckStatus,
  type SpeedMeasure,
  type WebsiteCheckResult,
} from "@/lib/website-check/types";

/**
 * The website check result. Every string shown here comes from the check's
 * own fixed vocabulary, Google's audit titles, or hostnames and paths that
 * passed the engine's patterns; React escapes all of it.
 */

const STATUS: Record<SiteCheckStatus, { word: string; className: string; Icon: typeof CheckCircle2 }> = {
  pass: { word: "Pass", className: "text-green-700 dark:text-green-400", Icon: CheckCircle2 },
  warn: { word: "Needs attention", className: "text-amber-700 dark:text-amber-300", Icon: AlertTriangle },
  fail: { word: "At risk", className: "text-red-700 dark:text-red-400", Icon: XCircle },
  skipped: { word: "Not measured", className: "text-faded", Icon: MinusCircle },
  error: { word: "Not measured", className: "text-faded", Icon: MinusCircle },
};

const PAGE_KIND: Record<PageKind, string> = {
  home: "Homepage",
  booking: "Booking page",
  portal: "Patient portal page",
  forms: "Forms page",
  contact: "Contact page",
};

/** The status as an icon and a word, so it never rests on color alone. */
export function StatusMark({ status }: { status: SiteCheckStatus }) {
  const s = STATUS[status];
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-semibold ${s.className}`}>
      <s.Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
      {s.word}
    </span>
  );
}

export function statusWord(status: SiteCheckStatus): string {
  return STATUS[status].word;
}

/** The five checks in the contract's order, plus any the engine added, so none is dropped. */
export function orderedChecks(checks: SiteCheckResult[]): SiteCheckResult[] {
  const known = SITE_CHECK_ORDER.flatMap((id) => checks.filter((c) => c.id === id));
  return [...known, ...checks.filter((c) => !SITE_CHECK_ORDER.includes(c.id))];
}

export function tally(checks: SiteCheckResult[]): string {
  const count = (s: SiteCheckStatus[]) => checks.filter((c) => s.includes(c.status)).length;
  const pass = count(["pass"]);
  const warn = count(["warn"]);
  const fail = count(["fail"]);
  const none = count(["skipped", "error"]);
  const parts = [
    pass && `${pass} pass`,
    warn && `${warn} ${warn === 1 ? "needs" : "need"} attention`,
    fail && `${fail} at risk`,
    none && `${none} not measured`,
  ].filter(Boolean);
  return `Of the ${checks.length} areas: ${parts.join(", ")}.`;
}

const seconds = (ms: number | null) => (ms === null ? null : `${(ms / 1000).toFixed(1)} s`);
const millis = (ms: number | null) => (ms === null ? null : `${Math.round(ms)} ms`);
const shift = (cls: number | null) => (cls === null ? null : cls.toFixed(2));
const outOf100 = (n: number | null) => (n === null ? null : `${Math.round(n)} of 100`);

function Figures({ rows }: { rows: Array<[string, string | null]> }) {
  return (
    <dl className="mt-3 border-t border-line">
      {rows.map(([label, value]) => (
        <div key={label} className="flex items-baseline justify-between gap-4 border-b border-line py-3">
          <dt className="text-sm text-secondary">{label}</dt>
          <dd className={`text-right text-sm tabular-nums ${value === null ? "text-faded" : "font-semibold text-ink"}`}>
            {value ?? "Not measured"}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function SpeedFigures({ speed }: { speed: SpeedMeasure | null }) {
  if (!speed) {
    return (
      <p className="rounded-xl bg-raised p-4 text-sm text-secondary [text-wrap:pretty]" data-testid="speed-unmeasured">
        Speed on a phone could not be measured this time, so Google&apos;s numbers are not shown. The other areas were still checked.
      </p>
    );
  }
  return (
    <div className="grid gap-8 md:grid-cols-2 md:gap-12">
      <div>
        <h4 className="text-sm font-semibold uppercase tracking-wide text-faded">Test run on a phone</h4>
        <Figures
          rows={[
            ["Performance score", outOf100(speed.performance)],
            ["Accessibility score", outOf100(speed.accessibility)],
            ["Search (SEO) score", outOf100(speed.seo)],
            ["Main content shown (LCP)", seconds(speed.lcpMs)],
            ["Layout shift (CLS)", shift(speed.cls)],
            ["Blocking time (TBT)", millis(speed.tbtMs)],
          ]}
        />
      </div>
      <div>
        <h4 className="text-sm font-semibold uppercase tracking-wide text-faded">Real visitors</h4>
        {speed.field ? (
          <Figures
            rows={[
              ["Main content shown (LCP)", seconds(speed.field.lcpMs)],
              ["Response to taps (INP)", millis(speed.field.inpMs)],
              ["Layout shift (CLS)", shift(speed.field.cls)],
            ]}
          />
        ) : (
          <p className="mt-3 border-t border-line pt-3 text-sm text-secondary [text-wrap:pretty]">
            Google does not have enough real-visitor data for this site yet, so only the phone test is shown.
          </p>
        )}
      </div>
    </div>
  );
}

export default function CheckResults({ result, note }: { result: WebsiteCheckResult; note?: string | null }) {
  const checks = orderedChecks(result.checks);
  const scanned = new Date(result.scannedAt);
  const checkedAt = Number.isNaN(scanned.getTime())
    ? null
    : scanned.toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" });
  const audits = result.speed?.failingAudits ?? [];

  return (
    <div className="space-y-16">
      {/* The grade, the host and the one-line tally. */}
      <div className="border-b border-line pb-10">
        <div className="grid gap-8 md:grid-cols-[auto_minmax(0,1fr)] md:items-end md:gap-14">
          <div className="flex items-end gap-6" aria-hidden="true">
            <p className="text-8xl font-extrabold leading-[0.8] tracking-tight text-ink md:text-9xl">{result.grade}</p>
            <div>
              <p className="text-sm text-faded">Grade</p>
              <p className="mt-1 text-3xl font-bold tabular-nums text-ink">
                {result.score}
                <span className="text-base font-medium text-faded"> of 100</span>
              </p>
            </div>
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold uppercase tracking-wide text-accent">Your website check</p>
            <h2 id="results-heading" tabIndex={-1} className="mt-1 scroll-mt-28 break-words text-2xl font-bold text-ink focus:outline-none md:text-3xl">
              <span className="sr-only">Website check results for </span>
              {result.host}
            </h2>
            <p className="sr-only">
              Grade {result.grade}, score {result.score} out of 100.
            </p>
            {checkedAt && <p className="mt-1 text-sm text-faded">Checked {checkedAt}</p>}
            <p className="mt-3 text-base text-secondary">{tally(checks)}</p>
          </div>
        </div>
        {note && <p className="mt-8 rounded-xl bg-raised p-4 text-sm text-secondary [text-wrap:pretty]">{note}</p>}
        <p className="mt-6 text-sm text-faded [text-wrap:pretty]">{SITE_RESULT_DISCLAIMER}</p>
      </div>

      {result.findings.length > 0 && (
        <div>
          <h3 className="text-2xl font-bold text-ink md:text-3xl">What to fix first</h3>
          <ol className="mt-6 border-t border-line">
            {result.findings.map((f, i) => (
              <li key={`${f.id}-${i}`} className="grid gap-x-6 gap-y-3 border-b border-line py-7 md:grid-cols-[3.5rem_minmax(0,1fr)]">
                <span className="text-3xl font-bold leading-none tabular-nums text-accent" aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                    <h4 className="text-lg font-semibold text-ink [text-wrap:balance]">{f.title}</h4>
                    <StatusMark status={f.severity} />
                  </div>
                  <p className="mt-1 text-sm text-faded">{SITE_CHECK_LABELS[f.check] ?? f.check}</p>
                  {f.detail && (
                    <p className="mt-3 break-words text-sm text-secondary">
                      <span className="font-semibold text-ink">What we saw: </span>
                      {f.detail}
                    </p>
                  )}
                  <dl className="mt-4 grid gap-4 lg:grid-cols-2 lg:gap-10">
                    <div>
                      <dt className="text-sm font-semibold text-ink">Why it matters</dt>
                      <dd className="mt-1 text-sm leading-relaxed text-secondary [text-wrap:pretty]">{f.why}</dd>
                    </div>
                    <div>
                      <dt className="text-sm font-semibold text-ink">The fix</dt>
                      <dd className="mt-1 text-sm leading-relaxed text-secondary [text-wrap:pretty]">{f.fix}</dd>
                    </div>
                  </dl>
                </div>
              </li>
            ))}
          </ol>
        </div>
      )}

      {result.strengths.length > 0 && (
        <div>
          <h3 className="text-xl font-semibold text-ink">What is working</h3>
          <ul className="mt-4 space-y-4">
            {result.strengths.map((s) => (
              <li key={`${s.check}-${s.title}`} className="flex gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-green-700 dark:text-green-400" aria-hidden="true" />
                <div>
                  <p className="text-base font-semibold text-ink">{s.title}</p>
                  <p className="mt-0.5 text-sm text-secondary [text-wrap:pretty]">{s.summary}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div>
        <h3 className="text-2xl font-bold text-ink md:text-3xl">The five areas</h3>
        <ol className="mt-6 border-t border-line">
          {checks.map((c, i) => {
            const label = c.label || SITE_CHECK_LABELS[c.id];
            const flagged = c.id === "accessibility" ? audits : [];
            const hasDetails = c.details.length > 0 || flagged.length > 0;
            return (
              <li key={c.id} className="border-b border-line py-6" data-check={c.id}>
                <div className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-4 sm:grid-cols-[2.5rem_minmax(0,1fr)_auto] sm:gap-x-6">
                  <span className="pt-0.5 text-sm font-semibold tabular-nums text-accent" aria-hidden="true">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div className="min-w-0">
                    <h4 className="text-base font-semibold text-ink md:text-lg">{label}</h4>
                    <p className="mt-1 break-words text-sm text-secondary [text-wrap:pretty]">{c.summary}</p>
                  </div>
                  <div className="col-start-2 mt-2 sm:col-start-3 sm:row-start-1 sm:mt-0 sm:text-right">
                    <StatusMark status={c.status} />
                  </div>
                </div>
                {hasDetails && (
                  <details className="mt-3 pl-14 sm:pl-16">
                    <summary className="cursor-pointer py-1 text-sm font-medium text-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent">
                      Show details<span className="sr-only"> for {label}</span>
                    </summary>
                    {c.details.length > 0 && (
                      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-secondary">
                        {c.details.map((d, j) => (
                          <li key={`${j}-${d}`} className="break-words">
                            {d}
                          </li>
                        ))}
                      </ul>
                    )}
                    {flagged.length > 0 && (
                      <>
                        <p className="mt-3 text-sm font-semibold text-ink">Flagged by Google&apos;s accessibility audit</p>
                        <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-secondary">
                          {flagged.map((a) => (
                            <li key={a.id} className="break-words">
                              {a.title}
                            </li>
                          ))}
                        </ul>
                      </>
                    )}
                  </details>
                )}
              </li>
            );
          })}
        </ol>
      </div>

      <div>
        <h3 className="text-2xl font-bold text-ink md:text-3xl">Speed and scores from Google</h3>
        <p className="mb-6 mt-2 text-sm text-secondary [text-wrap:pretty]">From Google PageSpeed Insights, measured on a phone.</p>
        <SpeedFigures speed={result.speed} />
      </div>

      <div>
        <h3 className="text-xl font-semibold text-ink">What we looked at</h3>
        <ul className="mt-4 border-t border-line">
          {result.pages.map((p, i) => (
            <li key={`${p.kind}-${p.path}-${i}`} className="grid gap-1 border-b border-line py-3 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-6">
              <span className="text-sm font-semibold text-ink">{PAGE_KIND[p.kind] ?? p.kind}</span>
              <span className="min-w-0 text-sm text-secondary">
                <span className="break-all font-mono">{p.path}</span>
                {p.status === null ? " (no answer)" : p.status >= 400 ? ` (error ${p.status})` : ""}
                {p.trackers.length > 0 && (
                  <span className="mt-0.5 block break-words">Tracking tools found: {p.trackers.join(", ")}</span>
                )}
              </span>
            </li>
          ))}
          {result.externalBooking.map((host) => (
            <li key={`ext-${host}`} className="grid gap-1 border-b border-line py-3 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-6">
              <span className="text-sm font-semibold text-ink">Booking or portal on another site</span>
              <span className="min-w-0 text-sm text-secondary">
                <span className="break-all font-mono">{host}</span> (not checked)
              </span>
            </li>
          ))}
        </ul>
        {result.requests.length > 0 && (
          <details className="mt-4">
            <summary className="cursor-pointer py-1 text-sm font-medium text-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent">
              Every request this check made to your site ({result.requests.length})
            </summary>
            <ul className="mt-2 space-y-1 text-xs text-secondary">
              {result.requests.map((r, i) => (
                <li key={i} className="break-all font-mono">
                  {`${r.method} ${r.url}: ${r.status ?? r.error ?? "no answer"}`}
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
    </div>
  );
}
