import { ArrowRight, CheckCircle2, MapPin, Phone, ShieldCheck } from "lucide-react";
import { Link } from "@/i18n/navigation";
import FAQSection from "@/components/FAQSection";
import CTABanner from "@/components/CTABanner";
import type { KeywordPage } from "@/lib/keyword-pages";
import { keepTogether } from "@/lib/keep-together";
import {
  HOME_CITY,
  ADDRESS_REGION,
  PHONE_DISPLAY,
  PHONE_HREF,
  PRIMARY_CTA_LABEL,
  SITE_URL,
} from "@/lib/site-config";

/**
 * One template for the keyword landing pages in lib/keyword-pages.ts.
 *
 * Same building blocks as /dental-it/lakewood-ranch: an answer-first hero,
 * plain lists, FAQSection (which emits the page's one FAQPage) and CTABanner,
 * plus a Service JSON-LD block. Every page has the three exits: act now (phone
 * and the complimentary checkup), learn or compare (related pages) and not
 * ready yet (the complimentary practice security check and the checklist).
 */
export default function KeywordLandingPage({ page }: { page: KeywordPage }) {
  const serviceSchema = {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": `${SITE_URL}${page.path}#service`,
    name: page.schema.name,
    serviceType: page.schema.serviceType,
    provider: { "@id": `${SITE_URL}/#organization` },
    areaServed: [
      { "@type": "City", name: "Lakewood Ranch" },
      { "@type": "City", name: "Bradenton" },
      { "@type": "City", name: "Sarasota" },
      { "@type": "City", name: "Tampa" },
      { "@type": "AdministrativeArea", name: "Manatee County" },
      { "@type": "AdministrativeArea", name: "Sarasota County" },
    ],
    description: page.schema.description,
    url: `${SITE_URL}${page.path}`,
  };

  return (
    <>
      {/* ── Answer-first hero ─────────────────────────────────────────── */}
      <section className="relative pt-32 pb-16 md:pt-40 md:pb-24 overflow-hidden">
        <div className="absolute inset-0 pointer-events-none hero-glow" />
        <div className="container-site relative z-10">
          <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-line bg-panel text-accent text-sm font-semibold mb-8">
            <MapPin className="w-4 h-4" aria-hidden="true" />
            {/* One text run, so it wraps as a sentence; only the place stays together (no lone "FL"). */}
            <span>
              {page.kicker} · <span className="whitespace-nowrap">{HOME_CITY}, {ADDRESS_REGION}</span>
            </span>
          </span>

          <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight text-ink leading-[1.08] mb-8 max-w-4xl text-pretty">
            {keepTogether(page.h1)}
          </h1>

          <p className="text-lg md:text-xl text-secondary leading-relaxed max-w-3xl mb-8">
            {page.intro}
          </p>

          <div className="flex flex-col md:flex-row gap-4">
            <a
              href={PHONE_HREF}
              className="inline-flex items-center justify-center gap-2 px-5 sm:px-8 py-4 bg-brand-700 hover:bg-brand-800 text-white rounded-xl font-bold transition-all shadow-xl shadow-brand-700/20"
            >
              <Phone className="w-5 h-5" aria-hidden="true" />
              {PHONE_DISPLAY}
            </a>
            <Link
              href="/contact"
              className="inline-flex items-center justify-center gap-2 px-5 sm:px-8 py-4 bg-transparent hover:bg-raised text-ink rounded-xl font-bold transition-all border border-line"
            >
              {PRIMARY_CTA_LABEL}
              <ArrowRight className="w-5 h-5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* ── Lists ─────────────────────────────────────────────────────── */}
      <section className="section-padding border-t border-line">
        {/* Side by side, each list's heading, intro and items share rows
            (subgrid), so the two lists start on the same line even when one
            heading wraps to two. */}
        <div className="container-site grid lg:grid-cols-2 gap-x-14 gap-y-14 lg:gap-y-0">
          {page.lists.map((list) => {
            const ListTag = list.ordered ? "ol" : "ul";
            return (
              <div key={list.heading} className="lg:row-span-3 lg:grid lg:grid-rows-subgrid">
                <h2 className="text-3xl md:text-4xl font-bold text-ink mb-8 text-balance">
                  {list.heading}
                </h2>
                {list.intro ? (
                  <p className="text-secondary leading-relaxed mb-6">{list.intro}</p>
                ) : (
                  <span aria-hidden="true" className="hidden lg:block" />
                )}
                <ListTag className="space-y-4">
                  {list.items.map((item, i) => (
                    <li key={item} className="flex gap-3 text-secondary leading-relaxed">
                      {list.ordered ? (
                        <span className="w-7 h-7 rounded-full bg-panel border border-line text-accent text-sm font-bold flex items-center justify-center shrink-0">
                          {i + 1}
                        </span>
                      ) : (
                        <CheckCircle2
                          className="w-5 h-5 text-accent shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                      )}
                      <span>{item}</span>
                    </li>
                  ))}
                </ListTag>
              </div>
            );
          })}
        </div>
        {page.disclaimer && (
          <div className="container-site">
            <p className="text-faded text-xs mt-12 max-w-3xl leading-relaxed">
              {page.disclaimer}
            </p>
          </div>
        )}
      </section>

      {/* ── Story ─────────────────────────────────────────────────────── */}
      {page.story && (
        <section className="section-padding border-t border-line">
          <div className="container-site">
            <div className="glass-card rounded-2xl p-8 md:p-12 max-w-3xl">
              <h2 className="text-2xl md:text-3xl font-bold text-ink mb-6">
                {page.story.heading}
              </h2>
              {page.story.paragraphs.map((p) => (
                <p key={p} className="text-secondary leading-relaxed mb-4 last:mb-0">
                  {p}
                </p>
              ))}
            </div>
            {page.story.note && (
              <p className="text-faded text-xs mt-5 max-w-3xl leading-relaxed">
                {page.story.note}
              </p>
            )}
          </div>
        </section>
      )}

      {/* ── Client-reported result ────────────────────────────────────── */}
      {page.quote && (
        <section className="section-padding border-t border-line">
          <div className="container-site">
            <figure className="glass-card rounded-2xl p-8 md:p-12 max-w-3xl">
              <blockquote className="text-lg md:text-xl text-ink leading-relaxed mb-6">
                &ldquo;{page.quote.text}&rdquo;
              </blockquote>
              <figcaption className="text-secondary text-sm font-semibold">
                {page.quote.cite}
              </figcaption>
            </figure>
            <p className="text-faded text-xs mt-5 max-w-3xl leading-relaxed">
              {page.quote.note}
            </p>
          </div>
        </section>
      )}

      {/* ── Learn or compare ──────────────────────────────────────────── */}
      <section className="section-padding border-t border-line">
        <div className="container-site">
          <h2 className="text-2xl md:text-3xl font-bold text-ink mb-8">
            Related services
          </h2>
          {/* A ruled list of links, not a row of cards; three across only when
              there are three or six, so no slot sits empty. */}
          <ul
            className={`grid border-t border-line sm:grid-cols-2 sm:gap-x-10 ${
              page.related.length % 3 === 0 ? "lg:grid-cols-3" : ""
            }`}
          >
            {page.related.map((r) => (
              <li key={r.href} className="border-b border-line">
                <Link href={r.href} className="group flex h-full flex-col gap-1 py-5">
                  <span className="text-ink font-semibold inline-flex items-center gap-2 group-hover:text-accent transition-colors">
                    {r.label}
                    <ArrowRight className="w-4 h-4 text-accent transition-transform group-hover:translate-x-1" aria-hidden="true" />
                  </span>
                  <span className="text-secondary text-sm leading-relaxed">
                    {r.description}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── Not ready yet ─────────────────────────────────────────────── */}
      <section className="section-padding border-t border-line">
        <div className="container-site">
          <div className="glass-card rounded-2xl p-6 md:p-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between lg:gap-12">
            <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 text-accent font-semibold uppercase tracking-wide text-sm mb-4">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              Not ready to talk yet?
            </span>
            <p className="text-secondary leading-relaxed">
              Run our complimentary practice security check. It takes about two
              minutes, looks only at public signals such as your website and
              email settings, and gives you the top fixes in plain English. Or
              work through the small business cybersecurity checklist on your
              own.
            </p>
            </div>
            <div className="flex flex-col sm:flex-row lg:flex-col gap-4 shrink-0">
              <Link
                href="/complimentary-security-check"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-transparent hover:bg-raised text-ink rounded-xl font-bold transition-all border border-line"
              >
                Complimentary security check
              </Link>
              <Link
                href="/resources/smb-cybersecurity-checklist"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-transparent hover:bg-raised text-ink rounded-xl font-bold transition-all border border-line"
              >
                Cybersecurity checklist
              </Link>
            </div>
          </div>
        </div>
      </section>

      <FAQSection heading={page.faqHeading} faqs={page.faqs} />

      <CTABanner heading={page.ctaHeading} subtitle={page.ctaSubtitle} />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceSchema) }}
      />
    </>
  );
}
