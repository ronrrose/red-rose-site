import type { Metadata } from "next";
import Link from "next/link";
import { localeAlternates, pageOpenGraph } from "@/lib/metadata";
import type { Locale } from "@/i18n/config";
import FaqList from "@/components/FaqList";
import RuledList from "@/components/RuledList";
import { WebsiteCheckProvider } from "@/components/website-check/WebsiteCheckState";
import CheckForm from "@/components/website-check/CheckForm";
import ResultsSection, { TalkLink } from "@/components/website-check/ResultsSection";
import { SITE_CHECK_LABELS, SITE_RESULT_DISCLAIMER } from "@/lib/website-check/types";

export async function generateMetadata({ params: paramsPromise }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const params = await paramsPromise;
  return {
    title: { absolute: "Complimentary Website Check for Practices | Red Rose" },
    description:
      "Grade your practice website on accessibility, phone speed, patient privacy, search and security. Complimentary, public pages only, about a minute.",
    openGraph: pageOpenGraph({
      title: "Complimentary Website Check for Medical and Dental Practices",
      description:
        "See how your practice website scores on accessibility, speed on phones, patient privacy, search and AI answers, and security basics.",
    }),
    alternates: localeAlternates("/website-check", params.locale),
  };
}

/** The five areas, in plain words. Same order as the results (SITE_CHECK_ORDER). */
const AREAS = [
  {
    title: SITE_CHECK_LABELS.accessibility,
    text: "Whether patients who use a screen reader, a keyboard or zoom can use your site: page language, image descriptions, form labels, named links and buttons, headings, and Google's accessibility score.",
  },
  {
    title: SITE_CHECK_LABELS.speed,
    text: "How quickly your site loads on a phone in Google PageSpeed Insights, how much the page jumps while it loads, and real-visitor numbers when Google has them.",
  },
  {
    title: SITE_CHECK_LABELS.privacy,
    text: "Which tracking tools load on your pages, such as advertising pixels, session recording and tag managers. Patient portals and booking pages are where tracking tools create the most privacy risk, so the check reads those pages too.",
  },
  {
    title: SITE_CHECK_LABELS.findability,
    text: "Whether search engines and AI assistants can read and quote your practice: page titles and descriptions, schema markup with your name, address and phone, a sitemap, and robots.txt rules that let them in.",
  },
  {
    title: SITE_CHECK_LABELS.security,
    text: "Whether your site loads over HTTPS, sends visitors on plain HTTP to the secure address, and sets the browser security headers we look for.",
  },
];

const FAQS = [
  {
    question: "Is this check safe to run on my website?",
    answer:
      "Yes. It loads a few public pages the way a visitor's browser does: your homepage, up to three booking, portal, forms or contact pages, robots.txt and your sitemap. It does not log in, fill in forms, try passwords or crawl the rest of your site.",
  },
  {
    question: "Why do booking and portal pages matter for privacy?",
    answer:
      "A tracking tool on a booking or patient portal page can tell an advertising or analytics company that someone is booking or seeing a doctor. That is where tracking creates the most privacy risk for a practice, so the check reads those pages as well as your homepage.",
  },
  {
    question: "What if our booking or portal runs on another company's site?",
    answer:
      "We list that site's address in your results and do not check it, because it is not yours to authorize. Ask that company how it handles tracking on its pages.",
  },
  {
    question: "Does a good grade mean my website is accessible or HIPAA compliant?",
    answer: `No. ${SITE_RESULT_DISCLAIMER} A full review looks at every page, your forms and your vendors, which a public check cannot see.`,
  },
  {
    question: "Why do I have to tick the authorization box?",
    answer:
      "Because we only check websites for the people who own or manage them. We record that you ticked it, with the time and the website address.",
  },
];

const READS = [
  "Your homepage, loaded the way a visitor's browser loads it.",
  "Up to three of your booking, patient portal, forms or contact pages.",
  "Your robots.txt file and your sitemap.",
  "Google PageSpeed Insights, which tests your site on a phone.",
];

const NEVER = [
  "Logs in, fills in forms or books appointments.",
  "Tries passwords or looks for hidden files.",
  "Crawls the rest of your site.",
  "Checks booking or portal pages that another company runs. We list their address instead.",
];

export default function WebsiteCheckPage() {
  return (
    <WebsiteCheckProvider>
      <section className="relative overflow-hidden pb-16 pt-32 md:pb-24 md:pt-44" aria-labelledby="check-title">
        <div className="container-site relative z-10 grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,34rem)] lg:items-start lg:gap-16">
          <div>
            <p className="mb-6 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-accent">
              <span className="h-2 w-2 shrink-0 rounded-full bg-accent" aria-hidden="true" />
              Complimentary practice website check
            </p>
            <h1 id="check-title" className="text-4xl font-extrabold leading-tight tracking-tight text-ink md:text-6xl [text-wrap:balance]">
              See how your practice website scores
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-secondary md:text-xl [text-wrap:pretty]">
              A complimentary check from Red Rose Studio that grades your website on accessibility, speed on phones,
              patient privacy, search and AI answers, and security basics.
            </p>
            <dl className="mt-10 max-w-xl border-t border-line">
              <div className="grid gap-1 border-b border-line py-4 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-6">
                <dt className="text-sm font-semibold text-ink">What it reads</dt>
                <dd className="text-sm leading-relaxed text-secondary [text-wrap:pretty]">
                  Public pages only: your homepage, up to three booking, portal, forms or contact pages, robots.txt and
                  your sitemap, plus a Google PageSpeed Insights test on a phone.
                </dd>
              </div>
              <div className="grid gap-1 border-b border-line py-4 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-6">
                <dt className="text-sm font-semibold text-ink">How long</dt>
                <dd className="text-sm leading-relaxed text-secondary">Up to about a minute.</dd>
              </div>
              <div className="grid gap-1 border-b border-line py-4 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-6">
                <dt className="text-sm font-semibold text-ink">What you get</dt>
                <dd className="text-sm leading-relaxed text-secondary [text-wrap:pretty]">
                  A grade, a result for each of the five areas and the fixes that matter most, with a PDF report by email
                  if you want one.
                </dd>
              </div>
            </dl>
          </div>
          <CheckForm />
        </div>
      </section>

      <ResultsSection />

      <section className="section-padding border-t border-line" aria-labelledby="areas-heading">
        <div className="container-site grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <p className="mb-3 text-sm font-semibold uppercase tracking-wide text-accent">What the check grades</p>
            <h2 id="areas-heading" className="text-3xl font-bold text-ink md:text-5xl [text-wrap:balance]">
              Five areas, in plain words
            </h2>
            <p className="mt-5 text-lg text-secondary [text-wrap:pretty]">
              Each area is marked pass, needs attention, at risk or not measured. Together they make a score out of 100
              and a letter grade.
            </p>
          </div>
          <RuledList numbered columns={1} items={AREAS} />
        </div>
      </section>

      <section className="section-padding border-t border-line bg-panel" aria-labelledby="reads-heading">
        <div className="container-site max-w-5xl">
          <h2 id="reads-heading" className="max-w-3xl text-3xl font-bold text-ink md:text-4xl [text-wrap:balance]">
            What the check reads, and what it never does
          </h2>
          <div className="mt-10 grid gap-10 md:grid-cols-2 md:gap-14">
            <div>
              <h3 className="text-lg font-semibold text-ink">It reads</h3>
              <ul className="mt-4 list-disc space-y-2 pl-5 text-base text-secondary [text-wrap:pretty]">
                {READS.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-ink">It never</h3>
              <ul className="mt-4 list-disc space-y-2 pl-5 text-base text-secondary [text-wrap:pretty]">
                {NEVER.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </div>
          </div>
          <p className="mt-10 max-w-3xl border-t border-line pt-6 text-sm leading-relaxed text-secondary [text-wrap:pretty]">
            We never ask for patient information. We record the website address, the time and the authorization you
            ticked, and we keep your name and contact details only if you ask for the report. Our{" "}
            <Link href="/privacy" className="font-semibold text-accent underline underline-offset-4 hover:no-underline">
              privacy policy
            </Link>{" "}
            has the details.
          </p>
        </div>
      </section>

      <FaqList heading="Common questions" faqs={FAQS} />

      <section className="section-padding border-t border-line" aria-labelledby="studio-heading">
        <div className="container-site flex max-w-5xl flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <h2 id="studio-heading" className="text-2xl font-bold text-ink md:text-4xl [text-wrap:balance]">
              Talk to Red Rose Studio
            </h2>
            <p className="mt-4 text-base text-secondary md:text-lg [text-wrap:pretty]">
              We design, build and look after websites for medical and dental practices, and check every page for
              accessibility, speed and security before it goes live.
            </p>
            <p className="mt-4 text-sm text-secondary">
              Also see the{" "}
              <Link
                href="/complimentary-security-check"
                className="font-semibold text-accent underline underline-offset-4 hover:no-underline"
              >
                complimentary security check
              </Link>{" "}
              for your website and email settings.
            </p>
          </div>
          <TalkLink className="w-full shrink-0 md:w-auto" />
        </div>
      </section>
    </WebsiteCheckProvider>
  );
}
