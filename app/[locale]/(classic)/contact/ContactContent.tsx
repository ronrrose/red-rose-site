"use client";

import { useState, useRef, Suspense, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import Hero from "@/components/Hero";
import { MapPin, Phone, Mail, Send, CheckCircle, AlertCircle, Loader2 } from "lucide-react";
import BookingEmbed from "@/components/BookingEmbed";
import CardWelcomeBanner from "@/components/CardWelcomeBanner";
import GreetingVideo from "@/components/GreetingVideo";
import { PHONE_DISPLAY, PHONE_HREF, PHONE_PLACEHOLDER } from "@/lib/site-config";
import BorderBeam from "@/components/magicui/border-beam";

const serviceAreas = ["Lakewood Ranch","Bradenton","Sarasota","Manatee County","Tampa Bay","Parrish","Palmetto","North Port"];

type Status = "idle" | "sending" | "success" | "error";

declare global {
  interface Window {
    grecaptcha: {
      ready: (cb: () => void) => void;
      execute: (siteKey: string, options: { action: string }) => Promise<string>;
    };
  }
}

const RECAPTCHA_SITE_KEY = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY || "";
/** How long submit waits for a reCAPTCHA token before sending without one. */
const RECAPTCHA_WAIT_MS = 8000;

export default function ContactContent() {
  const t = useTranslations("Contact");
  const [status, setStatus] = useState<Status>("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const [showMap, setShowMap] = useState(false);

  /* ── reCAPTCHA v3 loads on first use of the form, not on page view ──
     Google's script sends the visitor's IP address to Google and sets Google
     cookies, so a visitor who only reads the page never loads it. Focusing
     any field starts the load; submit waits for it, because the server
     requires a token whenever both reCAPTCHA keys are configured. */
  const recaptchaReady = useRef<Promise<void> | null>(null);
  function loadRecaptcha(): Promise<void> {
    if (!RECAPTCHA_SITE_KEY) return Promise.resolve();
    if (!recaptchaReady.current) {
      recaptchaReady.current = new Promise<void>((resolve) => {
        if (window.grecaptcha) return resolve();
        const script = document.createElement("script");
        script.src = `https://www.google.com/recaptcha/api.js?render=${RECAPTCHA_SITE_KEY}`;
        script.async = true;
        script.onload = () => resolve();
        script.onerror = () => resolve();
        document.head.appendChild(script);
      });
    }
    return recaptchaReady.current;
  }

  /*
   * A token for this submit, or "" if none arrives within RECAPTCHA_WAIT_MS.
   * The script loads on first focus, so a quick visitor can press send before
   * it is ready: wait for it rather than racing it. grecaptcha exists a moment
   * before it is usable, and execute() can reject; both are handled, so a
   * Google hiccup can never leave the button stuck on "sending". If no token
   * arrives (for example a blocker stops Google), the form is still sent and
   * the server decides.
   */
  async function getRecaptchaToken(): Promise<string> {
    if (!RECAPTCHA_SITE_KEY) return "";
    const attempt = (async () => {
      await loadRecaptcha();
      const deadline = Date.now() + RECAPTCHA_WAIT_MS;
      while (!window.grecaptcha?.ready) {
        if (Date.now() > deadline) return "";
        await new Promise((r) => setTimeout(r, 100));
      }
      return await new Promise<string>((resolve) => {
        window.grecaptcha.ready(() => {
          window.grecaptcha
            .execute(RECAPTCHA_SITE_KEY, { action: "contact" })
            .then(resolve, () => resolve(""));
        });
      });
    })();
    const timeout = new Promise<string>((resolve) => setTimeout(() => resolve(""), RECAPTCHA_WAIT_MS));
    return Promise.race([attempt, timeout]).catch(() => "");
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus("sending");
    setErrorMsg("");

    const form = e.currentTarget;
    const data = {
      firstName: (form.elements.namedItem("firstName") as HTMLInputElement).value.trim(),
      lastName: (form.elements.namedItem("lastName") as HTMLInputElement).value.trim(),
      email: (form.elements.namedItem("email") as HTMLInputElement).value.trim(),
      phone: (form.elements.namedItem("phone") as HTMLInputElement).value.trim(),
      businessType: (form.elements.namedItem("businessType") as HTMLSelectElement).value,
      message: (form.elements.namedItem("message") as HTMLTextAreaElement).value.trim(),
      website: (form.elements.namedItem("website") as HTMLInputElement).value, // honeypot
      // Unchecked by default. Only a deliberate tick sends true.
      smsConsent: (form.elements.namedItem("smsConsent") as HTMLInputElement).checked,
      pageUrl: typeof window === "undefined" ? undefined : window.location.href,
      utm: readUtmParams(),
    };

    // Mark each missing or malformed required field, name them in the message, and move focus to the first one
    // (WCAG 3.3.1, 3.3.3; accessibility review, 2026-12-09).
    const checks: [string, string, boolean][] = [
      ["firstName", "first name", data.firstName !== ""],
      ["lastName", "last name", data.lastName !== ""],
      ["email", "a valid email", /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)],
    ];
    const bad: HTMLInputElement[] = [];
    const missing: string[] = [];
    for (const [name, label, ok] of checks) {
      const field = form.elements.namedItem(name) as HTMLInputElement;
      field.setAttribute("aria-invalid", String(!ok));
      if (ok) field.removeAttribute("aria-describedby");
      else { field.setAttribute("aria-describedby", "contact-form-error"); bad.push(field); missing.push(label); }
    }
    if (bad.length) {
      setStatus("error");
      setErrorMsg(`Please add your ${missing.join(", ").replace(/, ([^,]*)$/, " and $1")}.`);
      bad[0].focus();
      return;
    }

    try {
      /* ── Get reCAPTCHA token (waits briefly for the script, see above) ── */
      const recaptchaToken = await getRecaptchaToken();

      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, recaptchaToken }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "Something went wrong.");
      }

      setStatus("success");
      form.reset();
    } catch (err) {
      setStatus("error");
      setErrorMsg(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    }
  }

  return (
    <>
      <Suspense fallback={null}>
        <CardWelcomeBanner />
      </Suspense>
      <Hero
        badge={t("title")}
        title={<>{t("subtitle").split("\n")[0]}{" "}<span className="text-gradient bg-gradient-to-r from-brand-700 to-brand-500 dark:from-brand-400 dark:to-rose-300">{t("subtitle").split("\n")[1]}</span></>}
        subtitle={t("body")}
      />

      <section className="section-padding border-t border-line">
        <div className="container-site">
          <div className="grid lg:grid-cols-2 gap-16">
            <div>
              <GreetingVideo />
              {/* The one border beam on the site: the booking card. overflow-hidden keeps
                  the travelling beam from widening the page by ~95px at 375px. */}
              <div className="glass-card rounded-2xl p-8 mb-8 relative overflow-hidden">
                <BorderBeam duration={14} size={240} />
                <h2 className="text-2xl font-bold text-ink mb-4">{t("bookCall")}</h2>
                <p className="text-faded mb-6 text-sm">{t("noCommitment")}</p>
                {/* Bleed past the card's padding so the scheduler runs edge to edge,
                    which matters most on the phones that scan the card QR. */}
                <div className="-mx-8 -mb-8 w-[calc(100%+4rem)] overflow-hidden rounded-b-2xl">
                  <Suspense fallback={<div className="w-full" style={{ minHeight: 700 }} />}>
                    <BookingEmbed />
                  </Suspense>
                </div>
              </div>
              <div className="glass-card rounded-2xl p-8">
                <h3 className="text-lg font-bold text-ink mb-6">Or just reach out</h3>
                <ul className="space-y-5">
                  <li className="flex items-center gap-4 text-secondary">
                    <div className="w-10 h-10 rounded-lg bg-[var(--accent-bg)] border border-[var(--accent-border)] flex items-center justify-center text-accent shrink-0"><Phone className="w-5 h-5" aria-hidden="true" /></div>
                    <div><a href={PHONE_HREF} className="text-ink font-semibold text-sm hover:text-accent transition-colors">{PHONE_DISPLAY}</a><p className="text-faded text-xs">Mon through Fri, 8am to 6pm EST</p></div>
                  </li>
                  <li className="flex items-center gap-4 text-secondary">
                    <div className="w-10 h-10 rounded-lg bg-[var(--accent-bg)] border border-[var(--accent-border)] flex items-center justify-center text-accent shrink-0"><Mail className="w-5 h-5" aria-hidden="true" /></div>
                    <div><p className="text-ink font-semibold text-sm break-all">info@redrosetechnologies.com</p><p className="text-faded text-xs">Usually responds within a couple hours</p></div>
                  </li>
                  <li className="flex items-center gap-4 text-secondary">
                    <div className="w-10 h-10 rounded-lg bg-[var(--accent-bg)] border border-[var(--accent-border)] flex items-center justify-center text-accent shrink-0"><MapPin className="w-5 h-5" aria-hidden="true" /></div>
                    <div><p className="text-ink font-semibold text-sm">Lakewood Ranch, FL</p><p className="text-faded text-xs">Serving Manatee &amp; Sarasota Counties</p></div>
                  </li>
                </ul>
              </div>
            </div>
            <div>
              <div className="glass-card rounded-2xl p-8">
                <h2 className="text-2xl font-bold text-ink mb-2">{t("sendMessageTitle")}</h2>
                <p className="text-faded text-sm mb-8">{t("sendMessageBody")}</p>

                {status === "success" ? (
                  <div className="text-center py-12">
                    <CheckCircle className="w-14 h-14 text-green-500 mx-auto mb-4" />
                    <h3 className="text-xl font-bold text-ink mb-2">Message sent</h3>
                    <p className="text-faded text-sm mb-6">Check your inbox for a confirmation. A member from our team will reach out to you within one business day.</p>
                    <button
                      onClick={() => setStatus("idle")}
                      className="px-6 py-2.5 rounded-xl border border-line text-secondary font-medium hover:bg-raised/50 transition-colors text-sm"
                    >
                      Send another message
                    </button>
                  </div>
                ) : (
                  <form className="space-y-5" noValidate onSubmit={handleSubmit} onFocusCapture={() => void loadRecaptcha()} onInputCapture={() => void loadRecaptcha()}>
                    {/* Honeypot — hidden from real users, bots will fill it */}
                    <div className="absolute -left-[9999px]" aria-hidden="true">
                      <label htmlFor="website">Website</label>
                      <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
                    </div>
                    <div className="grid sm:grid-cols-2 gap-5">
                      <div>
                        <label htmlFor="firstName" className="block text-sm font-medium text-secondary mb-2">{t("firstName")} <span aria-hidden="true" className="text-accent">*</span></label>
                        <input id="firstName" name="firstName" type="text" required aria-required="true" placeholder="Jane" className="w-full px-4 py-3 bg-input-bg border border-input-border rounded-xl text-ink placeholder:text-faded/60 focus:outline-none focus:ring-2 focus:ring-brand-700/50 focus:border-brand-700 transition-all text-sm" />
                      </div>
                      <div>
                        <label htmlFor="lastName" className="block text-sm font-medium text-secondary mb-2">{t("lastName")} <span aria-hidden="true" className="text-accent">*</span></label>
                        <input id="lastName" name="lastName" type="text" required aria-required="true" placeholder="Smith" className="w-full px-4 py-3 bg-input-bg border border-input-border rounded-xl text-ink placeholder:text-faded/60 focus:outline-none focus:ring-2 focus:ring-brand-700/50 focus:border-brand-700 transition-all text-sm" />
                      </div>
                    </div>
                    <div>
                      <label htmlFor="email" className="block text-sm font-medium text-secondary mb-2">{t("email")} <span aria-hidden="true" className="text-accent">*</span></label>
                      <input id="email" name="email" type="email" required aria-required="true" placeholder="jane@example.com" className="w-full px-4 py-3 bg-input-bg border border-input-border rounded-xl text-ink placeholder:text-faded/60 focus:outline-none focus:ring-2 focus:ring-brand-700/50 focus:border-brand-700 transition-all text-sm" />
                    </div>
                    <div>
                      <label htmlFor="phone" className="block text-sm font-medium text-secondary mb-2">{t("phone")}</label>
                      <input id="phone" name="phone" type="tel" placeholder={PHONE_PLACEHOLDER} className="w-full px-4 py-3 bg-input-bg border border-input-border rounded-xl text-ink placeholder:text-faded/60 focus:outline-none focus:ring-2 focus:ring-brand-700/50 focus:border-brand-700 transition-all text-sm" />
                    </div>
                    <div>
                      <label htmlFor="businessType" className="block text-sm font-medium text-secondary mb-2">{t("businessType")}</label>
                      <select id="businessType" name="businessType" className="w-full px-4 py-3 bg-input-bg border border-input-border rounded-xl text-ink focus:outline-none focus:ring-2 focus:ring-brand-700/50 focus:border-brand-700 transition-all text-sm">
                        <option value="">{t("businessTypePlaceholder")}</option>
                        <option value="dental">Dental practice</option>
                        <option value="healthcare">Healthcare</option>
                        <option value="legal">Legal firm</option>
                        <option value="nonprofit">Nonprofit</option>
                        <option value="smb">Small/medium business</option>
                        <option value="other">Something else</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="message" className="block text-sm font-medium text-secondary mb-2">{t("message")}</label>
                      <textarea id="message" name="message" rows={4} placeholder="Tell us about your biggest IT headache, or what you'd like to automate..." className="w-full px-4 py-3 bg-input-bg border border-input-border rounded-xl text-ink placeholder:text-faded/60 focus:outline-none focus:ring-2 focus:ring-brand-700/50 focus:border-brand-700 transition-all text-sm resize-none" />
                    </div>

                    {/*
                      SMS consent. Unchecked by default and never pre-ticked:
                      the stored consent record is only meaningful if the
                      visitor actively opted in. The wording here must stay in
                      step with SMS_CONSENT_TEXT in lib/consent.ts, which is
                      what gets stored against the lead.
                    */}
                    <div className="flex items-start gap-3">
                      <input
                        id="smsConsent"
                        name="smsConsent"
                        type="checkbox"
                        defaultChecked={false}
                        className="mt-1 h-4 w-4 shrink-0 rounded border-input-border bg-input-bg text-brand-700 focus:ring-2 focus:ring-brand-700/50"
                      />
                      <label htmlFor="smsConsent" className="text-faded text-xs leading-relaxed">
                        I agree to receive text messages from Red Rose Technologies about my
                        request. Message and data rates may apply. Reply STOP to opt out.
                      </label>
                    </div>

                    {status === "error" && (
                      <div id="contact-form-error" className="flex items-center gap-2 text-red-500 text-sm" role="alert">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        {errorMsg}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={status === "sending"}
                      className="w-full px-8 py-4 bg-brand-700 hover:bg-brand-800 disabled:opacity-60 disabled:cursor-not-allowed text-white rounded-xl font-semibold transition-all shadow-lg shadow-brand-700/25 flex items-center justify-center gap-2 group"
                    >
                      {status === "sending" ? (
                        <>Sending... <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" /></>
                      ) : (
                        <>{t("submit")} <Send className="w-5 h-5 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" /></>
                      )}
                    </button>
                    <div aria-live="polite" className="sr-only">
                      {status === "sending" && "Sending your message..."}
                      {status === "error" && errorMsg}
                    </div>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section-padding bg-panel border-y border-line">
        <div className="container-site">
          <div className="text-center max-w-3xl mx-auto mb-10">
            <p className="text-accent font-semibold tracking-wide uppercase text-sm mb-3">Service Area</p>
            <h2 className="text-3xl md:text-4xl font-bold text-ink mb-4">{t("serviceAreaTitle")}</h2>
            <p className="text-faded">{t("serviceAreaBody")}</p>
          </div>
          <div className="w-full h-[350px] rounded-2xl overflow-hidden border border-line mb-10">
            {/* Google Maps loads only on request: the embed sends the visitor's IP to Google and sets its cookies. */}
            {showMap ? (
            <iframe
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d113892.04864709498!2d-82.4468917!3d27.2689905!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x88c3404e3065e2e3%3A0x9c76b8b4e68e7b04!2sLakewood%20Ranch%2C%20FL!5e0!3m2!1sen!2sus!4v1709924400000"
              width="100%"
              height="100%"
              style={{ border: 0 }}
              allowFullScreen
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              title="Red Rose Technologies service area: Lakewood Ranch, FL"
            />
            ) : (
              /* Static placeholder: nothing from Google loads until the visitor asks for the map. */
              <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-raised/40 px-4 text-center">
                <MapPin className="h-8 w-8 text-accent" aria-hidden="true" />
                <p className="text-lg font-semibold text-ink">Lakewood Ranch, FL and the surrounding area</p>
                <button
                  type="button"
                  onClick={() => setShowMap(true)}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-line bg-page px-5 py-2 text-sm font-semibold text-ink transition-colors hover:bg-raised active:scale-[.98]"
                >
                  Show map
                </button>
                <p className="text-xs text-secondary">Showing the map loads Google Maps, which receives your IP address and may set cookies.</p>
              </div>
            )}
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            {serviceAreas.map((city) => (
              <span key={city} className="px-5 py-2.5 glass-card rounded-full text-sm font-medium text-secondary hover:text-ink hover:bg-raised/80 transition-colors">{city}</span>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

/**
 * Read campaign parameters off the current URL.
 *
 * Attribution is recorded at submit time because the lead is created
 * server-side: by the time anyone looks at the CRM row, the URL that brought
 * the visitor in is long gone.
 */
function readUtmParams(): Record<string, string> | undefined {
  if (typeof window === "undefined") return undefined;
  const params = new URLSearchParams(window.location.search);
  const out: Record<string, string> = {};
  for (const key of ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "gclid"]) {
    const value = params.get(key);
    if (value) out[key] = value.slice(0, 200);
  }
  return Object.keys(out).length > 0 ? out : undefined;
}
