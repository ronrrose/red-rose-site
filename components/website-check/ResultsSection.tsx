"use client";

import { ArrowRight } from "lucide-react";
import CheckResults from "@/components/website-check/CheckResults";
import ReportForm from "@/components/website-check/ReportForm";
import { useWebsiteCheck } from "@/components/website-check/WebsiteCheckState";

/** The Studio page's contact form. /studio is a redesigned page, so this loads as a full page. */
export const STUDIO_TALK_HREF = "/studio#talk";

export function TalkLink({ className = "" }: { className?: string }) {
  return (
    <a
      href={STUDIO_TALK_HREF}
      className={`inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-ink/30 px-6 py-3 text-base font-semibold text-ink transition-colors hover:bg-panel focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${className}`}
    >
      Talk about your website
      <ArrowRight className="h-5 w-5 shrink-0" aria-hidden="true" />
    </a>
  );
}

export default function ResultsSection() {
  const { check } = useWebsiteCheck();
  if (!check) return null;

  return (
    <section aria-labelledby="results-heading" className="section-padding border-t border-line" id="results">
      <div className="container-site max-w-5xl space-y-16">
        <CheckResults result={check.result} note={check.note} />
        <ReportForm key={`${check.result.host}-${check.result.scannedAt}`} check={check} />
        <div className="flex flex-col gap-6 border-t border-line pt-12 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <h3 className="text-xl font-semibold text-ink">Want help with these?</h3>
            <p className="mt-2 text-base text-secondary [text-wrap:pretty]">
              Red Rose Studio designs, builds and looks after websites for medical and dental practices. Tell us about
              your site and a member from our team will reach out.
            </p>
          </div>
          <TalkLink className="w-full shrink-0 md:w-auto" />
        </div>
      </div>
    </section>
  );
}
