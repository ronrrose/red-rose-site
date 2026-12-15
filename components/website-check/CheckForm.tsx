"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { flushSync } from "react-dom";
import { ArrowRight, Loader2 } from "lucide-react";
import { SITE_AUTHORIZATION_TEXT, type WebsiteCheckRequest, type WebsiteCheckResponse } from "@/lib/website-check/types";
import { useWebsiteCheck } from "@/components/website-check/WebsiteCheckState";
import CheckProgress, { stageAnnouncement } from "@/components/website-check/CheckProgress";
import CheckUnavailable from "@/components/website-check/CheckUnavailable";

/** The check can take up to about a minute; the browser waits this long before calling it failed. */
export const CHECK_TIMEOUT_MS = 75_000;

type FieldError = { field: "domain" | "authorized" | "form" | "unavailable"; message: string };

const MESSAGES = {
  empty: "Enter your practice's website address, for example smiledental.com.",
  shape: "Enter a full website address, for example smiledental.com.",
  box: "Tick the box to confirm you own or manage this website and ask us to check it.",
  timeout: "The check took longer than expected. Please try again in a few minutes.",
  failed: "The check could not run just now. Please try again in a few minutes.",
  offline: "The check could not run just now. Check your connection and try again.",
};

export default function CheckForm() {
  const { setCheck } = useWebsiteCheck();
  const [domain, setDomain] = useState("");
  const [authorized, setAuthorized] = useState(false);
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState("");
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState<FieldError | null>(null);
  const honeypot = useRef<HTMLInputElement>(null);
  const domainRef = useRef<HTMLInputElement>(null);
  const boxRef = useRef<HTMLInputElement>(null);
  const alertRef = useRef<HTMLParagraphElement>(null);

  // A one-second clock while the check runs: it moves the progress list along.
  useEffect(() => {
    if (!busy) return;
    const started = Date.now();
    setSeconds(0);
    const id = window.setInterval(() => setSeconds(Math.floor((Date.now() - started) / 1000)), 1000);
    return () => window.clearInterval(id);
  }, [busy]);

  useEffect(() => {
    if (error?.field === "form") alertRef.current?.focus();
  }, [error]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    const value = domain.trim();
    if (!value) {
      setError({ field: "domain", message: MESSAGES.empty });
      domainRef.current?.focus();
      return;
    }
    if (!value.includes(".") || /\s/.test(value)) {
      setError({ field: "domain", message: MESSAGES.shape });
      domainRef.current?.focus();
      return;
    }
    if (!authorized) {
      setError({ field: "authorized", message: MESSAGES.box });
      boxRef.current?.focus();
      return;
    }
    setError(null);
    setChecking(value);
    setSeconds(0);
    setBusy(true);
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), CHECK_TIMEOUT_MS);
    try {
      const body: WebsiteCheckRequest = { domain: value, authorized: true, website: honeypot.current?.value ?? "" };
      const res = await fetch("/api/website-check/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
      const data = (await res.json().catch(() => null)) as (WebsiteCheckResponse & { unavailable?: boolean }) | null;
      if (data && "unavailable" in data && data.unavailable) {
        setError({ field: "unavailable", message: "" });
        return;
      }
      if (!data || !data.ok || !res.ok) {
        const message = data && !data.ok && data.error ? data.error : MESSAGES.failed;
        if (res.status === 503 && !(data && !data.ok && data.error)) {
          setError({ field: "unavailable", message: "" });
          return;
        }
        setError({ field: res.status === 400 ? "domain" : "form", message });
        if (res.status === 400) domainRef.current?.focus();
        return;
      }
      // Draw the results now, then move focus to them. Waiting a frame was not enough: on a slow device the frame
      // can come before React has drawn the results, and focus stayed on the form.
      flushSync(() => setCheck({ result: data.result, signature: data.signature ?? null, note: data.message ?? null }));
      const heading = document.getElementById("results-heading");
      heading?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      heading?.focus({ preventScroll: true });
    } catch (err) {
      const aborted = err instanceof DOMException && err.name === "AbortError";
      setError({ field: "form", message: aborted ? MESSAGES.timeout : MESSAGES.offline });
    } finally {
      window.clearTimeout(timer);
      setBusy(false);
    }
  }

  return (
    <form
      id="check-form"
      onSubmit={onSubmit}
      noValidate
      aria-describedby="wc-help"
      aria-busy={busy || undefined}
      className="glass-card rounded-2xl p-6 text-left md:p-8"
    >
      <label htmlFor="wc-domain" className="mb-1 block text-base font-semibold text-ink">
        Your practice&apos;s website
      </label>
      <p id="wc-domain-hint" className="mb-2 text-sm text-faded">
        For example, smiledental.com
      </p>
      <input
        ref={domainRef}
        id="wc-domain"
        name="domain"
        type="text"
        inputMode="url"
        autoComplete="url"
        autoCapitalize="none"
        spellCheck={false}
        placeholder="smiledental.com"
        value={domain}
        onChange={(e) => setDomain(e.target.value)}
        aria-invalid={error?.field === "domain" || undefined}
        aria-describedby={error?.field === "domain" ? "wc-domain-hint wc-domain-error" : "wc-domain-hint"}
        className="min-h-[48px] w-full rounded-xl border border-input-border bg-input-bg px-4 py-3 text-base text-ink placeholder:text-faded focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/40"
      />
      {error?.field === "domain" && (
        <p id="wc-domain-error" className="mt-2 text-sm font-medium text-red-700 dark:text-red-400">
          {error.message}
        </p>
      )}

      <div className="mt-5 flex items-start gap-3">
        <input
          ref={boxRef}
          id="wc-authorize"
          name="authorized"
          type="checkbox"
          checked={authorized}
          onChange={(e) => setAuthorized(e.target.checked)}
          aria-required="true"
          aria-invalid={error?.field === "authorized" || undefined}
          aria-describedby={error?.field === "authorized" ? "wc-authorize-error" : undefined}
          className="mt-0.5 h-6 w-6 shrink-0 cursor-pointer accent-[rgb(var(--color-accent))]"
        />
        <label htmlFor="wc-authorize" className="cursor-pointer text-sm text-secondary [text-wrap:pretty]">
          {SITE_AUTHORIZATION_TEXT}
        </label>
      </div>
      {error?.field === "authorized" && (
        <p id="wc-authorize-error" className="mt-2 text-sm font-medium text-red-700 dark:text-red-400">
          {error.message}
        </p>
      )}

      {/* Honeypot. Hidden from people and from assistive technology. */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="wc-website">Leave this empty</label>
        <input ref={honeypot} id="wc-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <button
        type="submit"
        disabled={busy}
        className="mt-6 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-brand-700 px-4 py-3 text-base font-semibold text-white transition-colors hover:bg-brand-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-[.98] disabled:cursor-wait disabled:opacity-80 sm:px-6 sm:text-lg"
      >
        {busy ? (
          <>
            <Loader2 className="h-5 w-5 animate-spin motion-reduce:animate-none" aria-hidden="true" />
            Checking your website
          </>
        ) : (
          <>
            Run the complimentary website check
            <ArrowRight className="h-5 w-5 shrink-0" aria-hidden="true" />
          </>
        )}
      </button>
      <p id="wc-help" className="mt-3 text-center text-sm text-faded">
        Public pages only. Results in up to about a minute.
      </p>

      <div role="status" aria-live="polite" className="sr-only">
        {busy ? stageAnnouncement(seconds) : ""}
      </div>
      {busy && <CheckProgress domain={checking} seconds={seconds} />}
      {error?.field === "unavailable" && <CheckUnavailable />}
      {error?.field === "form" && (
        <p ref={alertRef} role="alert" tabIndex={-1} className="mt-4 rounded-xl bg-raised p-4 text-sm font-medium text-ink">
          {error.message}
        </p>
      )}
    </form>
  );
}
