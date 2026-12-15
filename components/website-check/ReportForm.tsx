"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Loader2, Mail } from "lucide-react";
import {
  SITE_REPORT_ROLES,
  type SiteReportRole,
  type WebsiteReportRequest,
  type WebsiteReportResponse,
} from "@/lib/website-check/types";
import type { WebsiteCheckState } from "@/components/website-check/WebsiteCheckState";

type Fields = { name: string; practice: string; email: string; phone: string; role: "" | SiteReportRole };
type Key = keyof Fields;
type Errors = Partial<Record<Key, string>>;

const LABELS: Record<Key, string> = {
  name: "Your name",
  practice: "Practice name",
  email: "Email",
  phone: "Phone (optional)",
  role: "Your role",
};

const AUTOCOMPLETE: Record<Exclude<Key, "role">, { type: string; autoComplete: string; inputMode?: "email" | "tel" }> = {
  name: { type: "text", autoComplete: "name" },
  practice: { type: "text", autoComplete: "organization" },
  email: { type: "email", autoComplete: "email", inputMode: "email" },
  phone: { type: "tel", autoComplete: "tel", inputMode: "tel" },
};

/** Catches the common mistakes before sending; the server checks again. */
const LINK_LIKE = /(:\/\/|www\.|@|[a-z0-9-]\.[a-z]{2,24}(\b|$))/i;

export function validateReport(f: Fields): Errors {
  const e: Errors = {};
  if (f.name.trim().length < 2) e.name = "Enter your name.";
  else if (/\d/.test(f.name) || LINK_LIKE.test(f.name)) e.name = "Please enter your name using letters only.";
  if (f.practice.trim().length < 2) e.practice = "Enter your practice's name.";
  else if (LINK_LIKE.test(f.practice)) e.practice = "Please enter your practice's name without a web address.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.trim())) e.email = "Enter a valid email address, like name@example.com.";
  if (f.phone.trim() && f.phone.replace(/\D/g, "").length < 10) e.phone = "Enter a 10 digit phone number, or leave it blank.";
  if (!f.role) e.role = "Choose your role.";
  return e;
}

const FIELD_CLASS =
  "min-h-[44px] w-full rounded-xl border border-input-border bg-input-bg px-4 py-2 text-base text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/40";

export default function ReportForm({ check }: { check: WebsiteCheckState }) {
  const [fields, setFields] = useState<Fields>({ name: "", practice: "", email: "", phone: "", role: "" });
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const honeypot = useRef<HTMLInputElement>(null);
  const refs = useRef<Partial<Record<Key, HTMLInputElement | HTMLSelectElement | null>>>({});
  const sentRef = useRef<HTMLDivElement>(null);
  const alertRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (sent) sentRef.current?.focus();
  }, [sent]);
  useEffect(() => {
    if (formError) alertRef.current?.focus();
  }, [formError]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    const errs = validateReport(fields);
    setErrors(errs);
    const first = (Object.keys(LABELS) as Key[]).find((k) => errs[k]);
    if (first) {
      refs.current[first]?.focus();
      return;
    }
    setBusy(true);
    setFormError(null);
    try {
      const body: WebsiteReportRequest = {
        result: check.result,
        signature: check.signature,
        name: fields.name.trim(),
        practice: fields.practice.trim(),
        email: fields.email.trim(),
        phone: fields.phone.trim() || undefined,
        role: fields.role as SiteReportRole,
        website: honeypot.current?.value ?? "",
      };
      const res = await fetch("/api/website-check/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await res.json().catch(() => null)) as WebsiteReportResponse | null;
      if (data && !data.ok && data.field) {
        const key = data.field;
        setErrors({ [key]: data.error });
        refs.current[key]?.focus();
        return;
      }
      if (!res.ok || !data || !data.ok) {
        setFormError(data && !data.ok && data.error ? data.error : "We could not send the report just now. Please try again.");
        return;
      }
      setSent(data.message);
    } catch {
      setFormError("We could not send the report just now. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  const error = (key: Key) =>
    errors[key] ? (
      <p id={`wr-${key}-error`} className="mt-1 text-sm font-medium text-red-700 dark:text-red-400">
        {errors[key]}
      </p>
    ) : null;

  const input = (key: Exclude<Key, "role">) => (
    <div>
      <label htmlFor={`wr-${key}`} className="mb-1 block text-sm font-semibold text-ink">
        {LABELS[key]}
      </label>
      <input
        ref={(el) => {
          refs.current[key] = el;
        }}
        id={`wr-${key}`}
        name={key}
        type={AUTOCOMPLETE[key].type}
        inputMode={AUTOCOMPLETE[key].inputMode}
        autoComplete={AUTOCOMPLETE[key].autoComplete}
        value={fields[key]}
        onChange={(e) => setFields({ ...fields, [key]: e.target.value })}
        aria-invalid={errors[key] ? true : undefined}
        aria-describedby={errors[key] ? `wr-${key}-error` : undefined}
        className={FIELD_CLASS}
      />
      {error(key)}
    </div>
  );

  return (
    <div className="grid gap-8 border-t border-line pt-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14">
      <div>
        <h3 id="report-heading" className="text-2xl font-bold text-ink md:text-3xl [text-wrap:balance]">
          Get this report as a PDF
        </h3>
        <p className="mt-3 text-base text-secondary [text-wrap:pretty]">
          We email the report to you now, with every finding and fix, so you can share it with whoever looks after your website.
        </p>
        <p className="mt-3 text-sm text-faded">Do not enter any patient information. We never ask for it.</p>
      </div>

      {sent ? (
        <div ref={sentRef} tabIndex={-1} role="status" className="self-start rounded-xl bg-raised p-6 focus:outline-none">
          <p className="text-base font-semibold text-ink">{sent}</p>
        </div>
      ) : (
        <form onSubmit={onSubmit} noValidate aria-labelledby="report-heading">
          <div className="grid gap-4 sm:grid-cols-2">
            {input("name")}
            {input("practice")}
            {input("email")}
            {input("phone")}
            <div className="sm:col-span-2">
              <label htmlFor="wr-role" className="mb-1 block text-sm font-semibold text-ink">
                {LABELS.role}
              </label>
              <select
                ref={(el) => {
                  refs.current.role = el;
                }}
                id="wr-role"
                name="role"
                value={fields.role}
                onChange={(e) => setFields({ ...fields, role: e.target.value as Fields["role"] })}
                aria-invalid={errors.role ? true : undefined}
                aria-describedby={errors.role ? "wr-role-error" : undefined}
                className={FIELD_CLASS}
              >
                <option value="">Choose one</option>
                {SITE_REPORT_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
              {error("role")}
            </div>
          </div>
          {/* Honeypot. Hidden from people and from assistive technology. */}
          <div className="hidden" aria-hidden="true">
            <label htmlFor="wr-website">Leave this empty</label>
            <input ref={honeypot} id="wr-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="mt-6 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-brand-700 px-6 py-3 text-base font-semibold text-white transition-colors hover:bg-brand-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-[.98] disabled:cursor-wait disabled:opacity-80 sm:w-auto"
          >
            {busy ? (
              <Loader2 className="h-5 w-5 animate-spin motion-reduce:animate-none" aria-hidden="true" />
            ) : (
              <Mail className="h-5 w-5" aria-hidden="true" />
            )}
            {busy ? "Sending your report" : "Email me the report"}
          </button>
          {formError && (
            <p ref={alertRef} role="alert" tabIndex={-1} className="mt-4 rounded-xl bg-raised p-4 text-sm font-medium text-ink">
              {formError}
            </p>
          )}
        </form>
      )}
    </div>
  );
}
