/* eslint-disable @next/next/no-html-link-for-pages --
   The contact links go from the redesigned (rose) layout to a classic page, a different
   root layout, so they stay plain: moving between root layouts needs a full page load. */
/* eslint-disable @next/next/no-img-element --
   The screenshots are WebP files encoded and decode-checked ahead of time
   (content/work/sites.ts), served as they are with srcset, like the rest of
   the redesign's markup. */
import type { Metadata } from "next";
import { defaultLocale, type Locale } from "@/i18n/config";
import { localeAlternates, localeUrl, pageOpenGraph } from "@/lib/metadata";
import { SITE_URL } from "@/lib/site-config";
import { chromeAroundMain, withSiteKeys } from "@/lib/rose-page";
import credits from "@/content/rose/credits.html";
import { BEFORE_AFTER, WORK_SITES, shot, type WorkSite } from "@/content/work/sites";
import "./work.css";

const TITLE = "Websites we build and look after";
const DESCRIPTION =
  "Live websites Red Rose Studio built or looks after each month, for clients and our own brands, with desktop and phone screenshots and links.";

export async function generateMetadata({ params: paramsPromise }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const params = await paramsPromise;
  return {
    title: TITLE,
    description: DESCRIPTION,
    openGraph: pageOpenGraph({ title: `${TITLE}: Red Rose Studio`, description: DESCRIPTION }),
    alternates: localeAlternates("/work", params.locale),
  };
}

const WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const count = (n: number) => WORDS[n] ?? String(n);

const clients = WORK_SITES.filter((s) => s.kind === "client");
const own = WORK_SITES.filter((s) => s.kind === "own");

function SiteTile({ site, span }: { site: WorkSite; span: string }) {
  const id = `w-${site.slug}`;
  return (
    <article className={`tile work-tile ${span}`} aria-labelledby={id}>
      <div className="tile__media work-shots">
        <img
          className="work-shots__desk"
          src={shot(site.slug, "desktop", 720)}
          srcSet={`${shot(site.slug, "desktop", 720)} 720w, ${shot(site.slug, "desktop", 1440)} 1440w`}
          sizes={span === "span-4" ? "(min-width: 1024px) 34vw, (min-width: 640px) 50vw, 100vw" : "(min-width: 640px) 50vw, 100vw"}
          width={1440}
          height={900}
          alt={`The ${site.host} home page at desktop width`}
          loading="lazy"
          decoding="async"
        />
        <img
          className="work-shots__phone"
          src={shot(site.slug, "phone", 390)}
          srcSet={`${shot(site.slug, "phone", 390)} 390w, ${shot(site.slug, "phone", 780)} 780w`}
          sizes="(min-width: 1024px) 140px, 22vw"
          width={390}
          height={844}
          alt={`The ${site.host} home page on a phone`}
          loading="lazy"
          decoding="async"
        />
      </div>
      <div className="tile__head">
        <h3 id={id}>{site.name}</h3>
      </div>
      <p className="tile__facts">{site.facts.join(" · ")}</p>
      <p>{site.summary}</p>
      {site.aiNote && <p className="work-ai">{site.aiNote}</p>}
      <p className="work-links">
        <a className="link" href={site.url}>
          Visit {site.host}
        </a>
        {site.more?.map((m) => (
          <a key={m.url} className="link" href={m.url}>
            {m.label}
          </a>
        ))}
        {site.slug === "red-rose-technologies" && (
          <a className="link" href="#before-after">
            Watch the before and after
          </a>
        )}
      </p>
    </article>
  );
}

function schema() {
  const url = localeUrl(defaultLocale, "/work");
  const org = { "@id": `${SITE_URL}/#organization` };
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${url}#page`,
        url,
        name: TITLE,
        description: DESCRIPTION,
        publisher: org,
        mainEntity: {
          "@type": "ItemList",
          itemListElement: WORK_SITES.map((s, i) => ({
            "@type": "ListItem",
            position: i + 1,
            // creator only where we built the site; a site we look after names no maker
            item: { "@type": "WebSite", name: s.name, url: s.url, ...(s.role === "built" ? { creator: org } : {}) },
          })),
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
          { "@type": "ListItem", position: 2, name: "Our work", item: url },
        ],
      },
    ],
  };
}

export default function WorkPage() {
  // The shared header, footer and Rose dock come from the ported credits page.
  const { before, after } = chromeAroundMain(withSiteKeys(credits, process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY || ""));
  return (
    <>
      <div className="rr-page" dangerouslySetInnerHTML={{ __html: before }} />
      <main id="top" className="work">
        <section className="work-intro" aria-labelledby="work-h">
          <div className="wrap grid">
            <div className="work-intro__copy span-5">
              <p className="t-label">Red Rose Studio</p>
              <h1 id="work-h">{TITLE}</h1>
              <p className="t-lead">
                {count(WORK_SITES.length).replace(/^./, (c) => c.toUpperCase())} live sites: {count(clients.length)} for
                clients and {count(own.length)} for brands Ron Rose founded. Each one says whether we built it, look
                after it each month, or both, and every link opens the real site.
              </p>
              <div className="btn-row">
                <a className="btn btn--primary" href="/contact">
                  Ask about a website
                </a>
                <a className="btn btn--secondary" href="#clients">
                  See the sites
                </a>
              </div>
            </div>
            <figure className="work-film span-7" id="before-after">
              <video
                controls
                playsInline
                preload="none"
                poster={BEFORE_AFTER.poster}
                width={BEFORE_AFTER.width}
                height={BEFORE_AFTER.height}
                aria-label="Before and after video of the Red Rose Technologies homepage"
                aria-describedby="before-after-cap"
              >
                <source src={BEFORE_AFTER.src} type="video/mp4" />
              </video>
              <figcaption id="before-after-cap">
                Our own homepage, before and after the redesign that went live on December 7, 2026. Silent,{" "}
                {BEFORE_AFTER.seconds} seconds: the old page, the new page, then both side by side. Rose, the host in
                the new design, is AI-generated.
              </figcaption>
            </figure>
          </div>
        </section>

        <section id="clients" aria-labelledby="clients-h">
          <div className="wrap">
            <div className="section-head">
              <h2 id="clients-h">Client sites</h2>
              <p>For small businesses, medical practices and health planning councils. Each one is live today.</p>
            </div>
            <div className="grid work-grid">
              {clients.map((site) => (
                <SiteTile key={site.slug} site={site} span="span-6" />
              ))}
            </div>
          </div>
        </section>

        <section id="own" aria-labelledby="own-h">
          <div className="wrap">
            <div className="section-head">
              <h2 id="own-h">Our own brands</h2>
              <p>We build and run the sites for the companies and programs Ron Rose founded.</p>
            </div>
            <div className="grid work-grid">
              {own.map((site) => (
                <SiteTile key={site.slug} site={site} span="span-4" />
              ))}
            </div>
          </div>
        </section>

        <section className="work-close" aria-labelledby="work-close-h">
          <div className="wrap">
            <div className="work-close__box">
              <div className="work-close__copy">
                <h2 id="work-close-h">Want a site like these?</h2>
                <p>Tell us about your business and what the site needs to do.</p>
              </div>
              <a className="btn btn--primary" href="/contact">
                Ask about a website
              </a>
            </div>
          </div>
        </section>
      </main>
      <div className="rr-page" dangerouslySetInnerHTML={{ __html: after }} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema()).replace(/</g, "\\u003c") }}
      />
    </>
  );
}
