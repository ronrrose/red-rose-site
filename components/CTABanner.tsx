"use client";

import Reveal from "@/components/Reveal";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { PRIMARY_CTA_LABEL } from "@/lib/site-config";
import { keepTogether } from "@/lib/keep-together";

interface CTABannerProps {
  heading?: string;
  subtitle?: string;
  primaryLabel?: string;
  primaryHref?: string;
  secondaryLabel?: string;
  secondaryHref?: string;
  bullets?: string[];
}

export default function CTABanner({
  heading = "Let's fix your IT",
  subtitle = "We'll take a look at your setup, tell you what's working and what's not, and give you an honest plan. Complimentary. No strings.",
  primaryLabel = PRIMARY_CTA_LABEL,
  primaryHref = "/contact",
  secondaryLabel = "Call us",
  secondaryHref = "/contact",
  bullets = [
    "No Contracts",
    "No Hidden Fees",
    "Complimentary Dark Web Scan",
  ],
}: CTABannerProps) {
  return (
    <section className="section-padding relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none cta-glow" />

      <div className="container-site relative z-10">
        <Reveal
          className="max-w-5xl mx-auto rounded-3xl px-5 py-10 sm:p-10 md:p-16 text-center glass-card"
        >
          <h2 className="text-3xl md:text-5xl font-bold text-ink mb-6 text-balance">
            {keepTogether(heading)}
          </h2>
          <p className="text-lg text-secondary mb-10 max-w-2xl mx-auto leading-relaxed">
            {subtitle}
          </p>

          {/* Stacked, full width, until md: beside "Call us" on a phone, "Book a
              complimentary IT checkup" wrapped to three lines. From md a label
              never wraps; a button that does not fit moves to its own row. */}
          <div className="flex flex-col md:flex-row md:flex-wrap items-center justify-center gap-4 mb-10">
            <Link
              href={primaryHref}
              className="w-full md:w-auto md:whitespace-nowrap text-balance px-4 sm:px-8 py-4 bg-brand-700 hover:bg-brand-800 text-white rounded-xl font-bold text-base sm:text-lg transition-all shadow-xl shadow-brand-700/20 flex items-center justify-center gap-2 group"
            >
              {primaryLabel}
              <ArrowRight aria-hidden="true" className="hidden sm:block w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Link>
            <Link
              href={secondaryHref}
              className="w-full md:w-auto md:whitespace-nowrap text-balance px-4 sm:px-8 py-4 bg-transparent hover:bg-raised text-ink rounded-xl font-bold text-base sm:text-lg transition-all border border-line"
            >
              {secondaryLabel}
            </Link>
          </div>

          {bullets.length > 0 && (
            <div className="flex flex-col md:flex-row justify-center items-center gap-4 md:gap-6 text-sm text-faded font-medium">
              {bullets.map((b, i) => (
                <span key={i} className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-accent shrink-0" />
                  {b}
                </span>
              ))}
            </div>
          )}
        </Reveal>
      </div>
    </section>
  );
}
