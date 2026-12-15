"use client";

import { Loader2 } from "lucide-react";

/**
 * What the check does, in the order it does it. The browser cannot see the
 * server's progress, so the current step is an estimate from the time spent
 * so far: the list says what is happening, never that a step has finished.
 */
export const CHECK_STAGES = [
  { from: 0, text: "Reading your homepage" },
  { from: 5, text: "Finding your booking, portal, forms and contact pages" },
  { from: 12, text: "Measuring speed on a phone with Google PageSpeed Insights" },
  { from: 45, text: "Scoring the five areas" },
] as const;

/** After this many seconds the page says plainly that the check is still running. */
export const STILL_WORKING_AFTER = 60;

export function stageAt(seconds: number): number {
  let current = 0;
  CHECK_STAGES.forEach((s, i) => {
    if (seconds >= s.from) current = i;
  });
  return current;
}

/** The sentence the live region announces when the step changes. */
export function stageAnnouncement(seconds: number): string {
  if (seconds >= STILL_WORKING_AFTER) return "Still working. Google's speed test can take a little longer.";
  const i = stageAt(seconds);
  return i === 0
    ? `Checking your website. ${CHECK_STAGES[0].text}. This can take up to a minute.`
    : `${CHECK_STAGES[i].text}.`;
}

export default function CheckProgress({ domain, seconds }: { domain: string; seconds: number }) {
  const current = stageAt(seconds);
  return (
    <div className="mt-6 border-t border-line pt-6" data-testid="check-progress">
      <p className="break-words text-base font-semibold text-ink">Checking {domain}</p>
      <ol className="mt-4 space-y-3" aria-label="What the check is doing">
        {CHECK_STAGES.map((s, i) => {
          const now = i === current;
          return (
            <li key={s.text} aria-current={now ? "step" : undefined} className="flex items-start gap-3 text-sm">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center" aria-hidden="true">
                {now ? (
                  <Loader2 className="h-5 w-5 animate-spin text-accent motion-reduce:animate-none" />
                ) : (
                  <span className={`h-2.5 w-2.5 rounded-full ${i < current ? "bg-accent" : "border border-faded"}`} />
                )}
              </span>
              <span className={now ? "font-semibold text-ink" : "text-secondary"}>
                {s.text}
                {now && <span className="sr-only"> (in progress)</span>}
              </span>
            </li>
          );
        })}
      </ol>
      <p className="mt-5 text-sm text-faded [text-wrap:pretty]">
        {seconds >= STILL_WORKING_AFTER
          ? "Still working. Google's speed test can take a little longer. Keep this page open."
          : "This can take up to a minute. Keep this page open."}{" "}
        <span aria-hidden="true" className="tabular-nums">
          ({seconds} s)
        </span>
      </p>
    </div>
  );
}
