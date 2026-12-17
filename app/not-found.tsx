/* eslint-disable @next/next/no-html-link-for-pages --
   This 404 page has its own <html>, outside the site's layouts, so its links stay plain:
   moving between root layouts needs a full page load. */
import type { Metadata } from "next";
import SpotTheHackEmbed from "@/components/SpotTheHackEmbed";
import { PRIMARY_CTA_LABEL } from "@/lib/site-config";

/**
 * 404 for requests the locale middleware never sees (paths with a file
 * extension, for example /old-page.php). The root layout renders no <html>,
 * so this page renders its own.
 *
 * Next 14 renders the root not-found into the payload of every page, so it
 * stays a plain server component with no client components and no route-group
 * layout. It used to wrap the classic layout, which made every redesigned page
 * download the classic nav, footer and chat scripts and carry the classic 404
 * markup, and that cost the redesign its Lighthouse speed score.
 * In-locale 404s still use app/[locale]/(classic)/not-found.tsx.
 *
 * Both 404s carry the "Can you spot the hack?" game (components/SpotTheHackEmbed.tsx),
 * framed and lazy, so the game's code never ships with other pages.
 */
export const metadata: Metadata = {
  title: "Page not found",
  description: "This page does not exist on the Red Rose Technologies site.",
};

const CSS = `
  .nf { margin: 0; padding: 48px 24px 64px;
        font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; color: #1b1b1f; background: #fbfaf8; }
  .nf main { max-width: 1180px; margin: 0 auto; text-align: center; }
  .nf .nf-intro { max-width: 36rem; margin: 0 auto; padding-top: 8vh; }
  .nf .nf-mark { display: inline-flex; align-items: center; gap: 10px; color: inherit; text-decoration: none; font-weight: 600; margin-bottom: 40px; }
  .nf .nf-code { margin: 0 0 12px; font-size: 14px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: #8b1a1a; }
  .nf h1 { margin: 0 0 16px; font-size: clamp(30px, 5vw, 36px); line-height: 1.15; text-wrap: balance; }
  .nf p.nf-lede { margin: 0 0 40px; font-size: 18px; line-height: 1.55; color: #4a4a52; text-wrap: pretty; }
  .nf .nf-row { display: flex; flex-wrap: wrap; justify-content: center; gap: 16px; }
  .nf .nf-btn { display: inline-flex; align-items: center; min-height: 48px; padding: 12px 28px; border-radius: 12px; font-size: 18px; font-weight: 600; text-decoration: none; transition: background-color .2s, transform .2s; }
  .nf .nf-btn:active { transform: scale(.98); }
  .nf .nf-primary { background: #8b1a1a; color: #fff; }
  .nf .nf-primary:hover { background: #6f1414; }
  .nf .nf-secondary { border: 1px solid #d9d6d0; color: inherit; }
  .nf .nf-secondary:hover { background: #f1efeb; }
  .nf a:focus-visible { outline: 3px solid #8b1a1a; outline-offset: 3px; }
`;

export default function RootNotFound() {
  return (
    <html lang="en">
      <body className="nf">
        <style dangerouslySetInnerHTML={{ __html: CSS }} />
        <main id="main">
          <div className="nf-intro">
            <a className="nf-mark" href="/">
              {/* eslint-disable-next-line @next/next/no-img-element -- a plain server-rendered 404 */}
              <img src="/img/logo-72.png" alt="" width={36} height={36} />
              Red Rose Technologies
            </a>
            <p className="nf-code">404</p>
            <h1>We could not find that page</h1>
            <p className="nf-lede">The link may be out of date, or the address may have a typo.</p>
            <div className="nf-row">
              <a className="nf-btn nf-primary" href="/contact">
                {PRIMARY_CTA_LABEL}
              </a>
              <a className="nf-btn nf-secondary" href="/">
                Go to the homepage
              </a>
            </div>
          </div>
          <SpotTheHackEmbed />
        </main>
      </body>
    </html>
  );
}
