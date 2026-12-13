"use client";

import Hero from "@/components/Hero";
import CTABanner from "@/components/CTABanner";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { PRIMARY_CTA_LABEL } from "@/lib/site-config";

const articles = [
  {
    category: "AI & Automation",
    title: "5 AI automations every dental office should set up this week",
    excerpt: "Stop copy-pasting patient reminders, appointment confirmations, and intake forms. These five no-code automations take under an hour to set up.",
    tag: "Guide",
    href: "/resources/ai-automations-dental",
  },
  {
    category: "Cybersecurity",
    title: "The SMB cybersecurity checklist: 12 things to do before you get hacked",
    excerpt: "Most small businesses think they're too small to get targeted. They're not. Here's a plain-English checklist to lock things down.",
    tag: "Checklist",
    href: "/resources/smb-cybersecurity-checklist",
  },
  {
    category: "Compliance",
    title: "HIPAA in 2026: what changed and what you need to do now",
    excerpt: "New enforcement priorities, updated breach rules, and telehealth-specific requirements. Here's what your practice needs to act on.",
    tag: "Article",
    href: null,
  },
];

export default function ResourcesContent() {
  return (
    <>
      <Hero
        badge="Resources"
        title={<>Guides & articles for{" "}<span className="text-gradient bg-gradient-to-r from-brand-700 to-brand-500 dark:from-brand-400 dark:to-rose-300">real business owners</span></>}
        subtitle="Practical stuff on AI, cybersecurity, and compliance. Written for people who run businesses, not for engineers."
        primaryCta={{ label: PRIMARY_CTA_LABEL, href: "/contact" }}
      />

      <section className="section-padding border-t border-line">
        <div className="container-site">
          <ul className="mx-auto max-w-5xl border-t border-line">
            {articles.map((article) => (
              <li
                key={article.title}
                className={`relative grid gap-3 border-b border-line px-4 py-8 md:grid-cols-[11rem_minmax(0,1fr)_auto] md:gap-10 ${
                  article.href ? "group rounded-xl transition-colors hover:bg-raised/60 has-[a:focus-visible]:outline has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-accent" : ""
                }`}
              >
                <p className="text-xs font-bold uppercase tracking-wider text-accent md:pt-1.5">
                  {article.category}
                  <span className="mt-1 block font-semibold normal-case tracking-normal text-faded">{article.tag}</span>
                </p>
                <div>
                  <h2 className="text-xl font-bold leading-snug text-ink md:text-2xl [text-wrap:balance]">
                    {article.href ? (
                      <Link href={article.href} className="after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none">
                        {article.title}
                      </Link>
                    ) : (
                      article.title
                    )}
                  </h2>
                  <p className="mt-3 max-w-2xl text-base leading-relaxed text-secondary [text-wrap:pretty]">{article.excerpt}</p>
                </div>
                <p className="text-sm font-semibold md:pt-2 md:text-right">
                  {article.href ? (
                    <span className="inline-flex items-center gap-1.5 text-accent transition-all group-hover:gap-2.5" aria-hidden="true">
                      Read the {article.tag.toLowerCase()} <ArrowRight className="h-4 w-4" />
                    </span>
                  ) : (
                    <span className="text-faded">Coming soon</span>
                  )}
                </p>
              </li>
            ))}
          </ul>
          <div className="text-center mt-16">
            <p className="text-faded text-lg">More on the way. Want to know when they drop?{" "}<Link href="/contact" className="text-accent hover:text-brand-600 font-semibold transition-colors">Get on the list &rarr;</Link></p>
          </div>
        </div>
      </section>

      <CTABanner heading="Don't wait for a blog post" subtitle="Get real advice for your business right now. Let's hop on a call." primaryLabel={PRIMARY_CTA_LABEL} />
    </>
  );
}
