"use client";

import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import type { CityData } from "@/lib/city-data";
import FAQSection from "@/components/FAQSection";
import CTABanner from "@/components/CTABanner";
import Reveal from "@/components/Reveal";
import { keepTogether } from "@/lib/keep-together";
import { PHONE_DISPLAY, PHONE_HREF, PRIMARY_CTA_LABEL } from "@/lib/site-config";

/* Tiers: what each includes. No published prices (Ava and the FAQ say the same).
   Each practice gets a price after its complimentary IT checkup. ────────────────────────────────────────── */
const tiers = [
  {
    name: "Core Shield",
    description:
      "Microsoft 365 Business Premium, 24/7 monitoring, helpdesk support, backup, HIPAA compliance",
    features: [
      "Microsoft 365 Business Premium",
      "24/7 network monitoring",
      "Helpdesk support",
      "Cloud backup & disaster recovery",
      "HIPAA compliance automation",
    ],
  },
  {
    name: "Advanced Guard",
    popular: true,
    description:
      "Everything in Core Shield + Microsoft Sentinel SIEM, advanced threat protection, quarterly security training",
    features: [
      "Everything in Core Shield",
      "Microsoft Sentinel SIEM",
      "Advanced threat protection",
      "Quarterly security training",
      "Priority helpdesk support",
    ],
  },
  {
    name: "Total Command",
    description:
      "Everything in Advanced Guard + AI workflow automation, strategic IT planning, priority support",
    features: [
      "Everything in Advanced Guard",
      "AI workflow automation",
      "Strategic IT planning (vCTO)",
      "Priority 24/7 support",
      "Custom integrations",
    ],
  },
];

/* ── Challenges list ──────────────────────────────────────── */
const challenges = [
  "Windows 10 end-of-life security risks",
  "HIPAA Security Risk Assessment (SRA) compliance",
  "Ransomware and phishing attacks targeting healthcare",
  "Practice management software downtime",
];

export default function CityLandingContent({ city }: { city: CityData }) {
  const servingLine = [city.name, ...city.nearbyCities].join(", ");
  const cityName = keepTogether(city.name);

  return (
    <>
      {/* ── Hero ─────────────────────────────────────────── */}
      <section className="relative pt-32 pb-20 md:pt-44 md:pb-32 overflow-hidden">
        <div className="absolute inset-0 pointer-events-none hero-glow" />
        <div className="container-site relative z-10 text-center">
          {/*
            Static markup on purpose, like components/Hero.tsx: framer-motion
            server-rendered this headline and lead at opacity:0, so on all nine
            city pages they stayed invisible until JavaScript hydrated.
          */}
          <div>
            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-line bg-panel text-accent text-sm font-semibold mb-8">
              <span className="w-2 h-2 rounded-full bg-accent animate-pulse-slow" />
              IT support in {city.name}
            </span>
          </div>

          <h1
            className="text-4xl md:text-6xl lg:text-7xl font-extrabold tracking-tight text-ink leading-[1.08] mb-8 text-balance"
          >
            IT support and managed IT services in{" "}
            <span className="text-gradient bg-gradient-to-r from-brand-700 to-brand-500 dark:from-brand-400 dark:to-rose-300">
              {`${city.name},\u00a0FL`}
            </span>
          </h1>

          <p
            className="max-w-2xl mx-auto text-lg md:text-xl text-secondary leading-relaxed mb-10"
          >
            Red Rose Technologies provides IT support and managed IT services
            for medical and dental practices, offices and small businesses in{" "}
            {city.name} and surrounding areas. Dental practices are our
            specialty: as a Microsoft Partner with expertise in HIPAA compliance
            and dental practice management software, we help {city.name}{" "}
            dentists secure patient data, prevent downtime, and streamline
            operations.
          </p>

          <div
            className="flex flex-col md:flex-row items-center justify-center gap-4 mb-12"
          >
            <Link
              href="/contact"
              className="w-full md:w-auto px-5 sm:px-8 py-4 bg-brand-700 hover:bg-brand-800 text-white rounded-xl font-semibold text-base sm:text-lg transition-all shadow-lg shadow-brand-700/20 flex items-center justify-center gap-2 group"
            >
              {PRIMARY_CTA_LABEL}
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Link>
            <a
              href={PHONE_HREF}
              className="w-full md:w-auto px-5 sm:px-8 py-4 bg-transparent hover:bg-raised text-ink rounded-xl font-semibold text-base sm:text-lg transition-all border border-line"
            >
              Call {PHONE_DISPLAY}
            </a>
          </div>

          <div
            className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-sm text-faded font-medium"
          >
            {["HIPAA-focused", "Microsoft Partner", "24/7 Monitoring", `Local to ${city.name}`].map(
              (item) => (
                <span key={item} className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-accent" />
                  {item}
                </span>
              )
            )}
          </div>
        </div>
      </section>

      {/* ── Why Choose Us ────────────────────────────────── */}
      {/* An editorial numbered list beside the heading, not a grid of equal
          icon cards (the stock pattern the house rules ban). */}
      <section className="section-padding bg-panel border-y border-line">
        <div className="container-site grid max-w-6xl gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <p className="text-accent font-semibold tracking-wide uppercase text-sm mb-3">
              Why Us
            </p>
            <h2 className="text-3xl md:text-4xl font-bold text-ink text-balance">
              Why {cityName} dental practices choose {keepTogether("Red Rose")} Technologies
            </h2>
          </div>
          <ol className="border-t border-line">
            {[
              {
                title: "HIPAA compliance automation",
                detail:
                  "Continuous monitoring, encryption, and documentation",
              },
              {
                title: "Microsoft Sentinel SIEM",
                detail: "Advanced threat detection and response",
              },
              {
                title: "Practice management integration",
                detail:
                  "Hands-on support for Dentrix, Eaglesoft and Open Dental",
              },
              {
                title: "Local support",
                detail: `On-site service in ${city.name}, ${city.nearbyCities.join(", ")}, and ${city.county} County`,
              },
            ].map((item, i) => (
              <li key={item.title} className="border-b border-line">
                <Reveal
                  delay={i * 100}
                  className="grid grid-cols-[3rem_minmax(0,1fr)] gap-x-4 py-6 md:grid-cols-[4.5rem_minmax(0,1fr)] md:py-8"
                >
                  <span aria-hidden="true" className="pt-1 text-sm font-semibold tabular-nums tracking-wider text-accent md:text-base">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <h3 className="text-lg font-bold text-ink md:text-xl">{item.title}</h3>
                    <p className="mt-1 text-secondary leading-relaxed">{item.detail}</p>
                  </div>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ── Pricing ──────────────────────────────────────── */}
      <section className="section-padding border-b border-line">
        <div className="container-site">
          <div className="text-center max-w-3xl mx-auto mb-14">
            <p className="text-accent font-semibold tracking-wide uppercase text-sm mb-3">
              Pricing
            </p>
            <h2 className="text-3xl md:text-5xl font-bold text-ink mb-4 text-balance">
              Services for {cityName} dental offices
            </h2>
            <p className="text-secondary text-lg">
              Flat-rate pricing. No hidden fees. HIPAA compliance included in
              every tier.
            </p>
          </div>
          {/* Three across from xl, in max-w-6xl: any narrower (lg included) and
              "Book a complimentary IT checkup" wraps to two lines in every card. */}
          <div className="grid xl:grid-cols-3 gap-8 max-w-xl xl:max-w-6xl mx-auto">
            {tiers.map((tier) => (
              <Reveal
                key={tier.name}
                className={`glass-card rounded-2xl p-8 flex flex-col ${
                  tier.popular ? "ring-2 ring-accent relative" : ""
                }`}
              >
                {tier.popular && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1 bg-accent text-white text-xs font-bold rounded-full">
                    Most popular
                  </span>
                )}
                <h3 className="text-xl font-bold text-ink mb-2">
                  {tier.name}
                </h3>
                <p className="mb-4 text-sm font-semibold text-accent">
                  Priced for your practice after a complimentary IT checkup
                </p>
                <p className="text-faded text-sm mb-6 leading-relaxed">
                  {tier.description}
                </p>
                <ul className="space-y-3 flex-1 mb-8">
                  {tier.features.map((f) => (
                    <li
                      key={f}
                      className="flex items-start gap-2 text-secondary text-sm"
                    >
                      <CheckCircle2 className="w-4 h-4 text-accent shrink-0 mt-0.5" />
                      {f}
                    </li>
                  ))}
                </ul>
                <Link
                  href="/contact"
                  className={`block text-center px-6 py-3 rounded-xl font-semibold transition-all text-sm ${
                    tier.popular
                      ? "bg-brand-700 hover:bg-brand-800 text-white shadow-lg shadow-brand-700/25"
                      : "border border-line text-ink hover:bg-raised/50"
                  }`}
                >
                  {PRIMARY_CTA_LABEL}
                </Link>
              </Reveal>
            ))}
          </div>
          <p className="text-center text-faded text-sm mt-8">
            Book a complimentary IT checkup and we will put together a plan built around how your practice runs.
          </p>
        </div>
      </section>

      {/* ── Common Challenges ────────────────────────────── */}
      <section className="section-padding bg-panel border-b border-line">
        <div className="container-site">
          <div className="text-center max-w-3xl mx-auto mb-14">
            <p className="text-accent font-semibold tracking-wide uppercase text-sm mb-3">
              Challenges
            </p>
            <h2 className="text-3xl md:text-5xl font-bold text-ink text-balance">
              Common IT challenges for {cityName} dental practices
            </h2>
          </div>
          {/* A ruled list: a second grid of icon tiles would repeat the stock card pattern. */}
          <ul className="mx-auto grid max-w-4xl border-t border-line md:grid-cols-2 md:gap-x-12">
            {challenges.map((c) => (
              <li key={c} className="flex items-start gap-4 border-b border-line py-5">
                <span aria-hidden="true" className="mt-[0.7em] h-0.5 w-5 shrink-0 bg-accent" />
                <span className="text-ink font-medium leading-relaxed">{c}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── Security reviews ─────────────────────────────── */}
      <section className="py-12 border-b border-line">
        <div className="container-site">
          <div className="glass-card mx-auto flex max-w-4xl flex-col items-start gap-4 rounded-2xl p-6 md:flex-row md:items-center md:justify-between md:p-8">
            <div>
              <h2 className="mb-1 text-xl font-bold text-ink">Need a security review for your practice?</h2>
              <p className="text-sm text-secondary">
                AI-assisted reviews of your website, code, Microsoft 365 and integrations, with every finding checked by a person.
              </p>
            </div>
            <Link
              href="/security-reviews"
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-xl border border-line px-6 py-3 text-sm font-semibold text-ink transition-colors hover:bg-raised/50"
            >
              See security reviews
            </Link>
          </div>
        </div>
      </section>

      {/* ── Serving Line ─────────────────────────────────── */}
      <section className="py-8 border-b border-line">
        <div className="container-site text-center">
          <p className="text-secondary text-sm">
            <strong className="text-ink">Serving:</strong> {servingLine}, and
            throughout {city.county} County
          </p>
        </div>
      </section>

      {/* ── FAQ ──────────────────────────────────────────── */}
      <FAQSection
        heading={`Dental IT FAQ for ${cityName}`}
        faqs={[
          {
            question: `What is HIPAA compliance for dental practices in ${city.name}?`,
            answer:
              "HIPAA compliance requires dental practices to protect patient health information through administrative, physical, and technical safeguards. Red Rose Technologies provides automated compliance monitoring, encryption, access controls, and security risk assessments tailored to dental workflows.",
          },
          {
            question: "Do I need a Business Associate Agreement (BAA)?",
            answer:
              "Yes. Any vendor with access to your electronic protected health information (ePHI) must sign a BAA. Red Rose Technologies provides HIPAA-compliant BAAs for all managed service clients.",
          },
          {
            question: "What happens if my practice management system goes down?",
            answer:
              "Our 24/7 monitoring detects outages immediately. Core Shield clients receive response within 4 hours, Advanced Guard within 2 hours, and Total Command clients within 1 hour with priority escalation.",
          },
          {
            question: "Can you help with Windows 10 end-of-life migration?",
            answer:
              "Yes. We provide Windows 11 migration planning, hardware compatibility assessments, and phased rollouts to minimize disruption to patient care.",
          },
          {
            question: "What dental practice management software do you support?",
            answer:
              "We specialize in Dentrix, Eaglesoft, Open Dental, Curve Dental, and other cloud-based and on-premise dental software platforms.",
          },
        ]}
      />

      {/* ── CTA ──────────────────────────────────────────── */}
      <CTABanner
        heading={`Ready to fix IT for your ${cityName} practice?`}
        subtitle="We'll run a complimentary checkup on your network, show you where the gaps are, and give you an honest plan. No pitch, no pressure."
        primaryLabel={PRIMARY_CTA_LABEL}
      />
    </>
  );
}
