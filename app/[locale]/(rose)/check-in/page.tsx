import type { Metadata } from "next";
import { chromeAroundMain, withSiteKeys, withoutRoseDock } from "@/lib/rose-page";
import { CONTACT_EMAIL, PHONE_DISPLAY, PHONE_HREF } from "@/lib/site-config";
import { CHECK_IN_PRIVACY_TEXT, GOOGLE_REVIEW_URL, LOW_RATING_MAX } from "@/lib/check-in";
import credits from "@/content/rose/credits.html";
import "./check-in.css";

/**
 * /check-in: the private client check-in Red Rose texts or emails to clients
 * instead of a bare Google review link (Ron, 2026-12-14).
 *
 * Not in search and not in the sitemap: only clients with the link see it.
 * Every word is in the server HTML, the thank-you included; the script
 * (public/assets/site/check-in.js) only sends the form and swaps it for the
 * thank-you. The thank-you and its Google button are the same for every
 * rating. Never gate it: Google's review policy bans asking only happy
 * customers for reviews. A low rating only reveals one extra line.
 */

export const metadata: Metadata = {
  title: "Client check-in",
  description: "Tell Ron Rose privately how Red Rose Technologies is doing and what we should fix.",
  robots: { index: false, follow: false, nocache: true },
};

const RATINGS: [number, string][] = [
  [1, "Poor"],
  [2, "Fair"],
  [3, "Good"],
  [4, "Very good"],
  [5, "Excellent"],
];

export default function CheckInPage() {
  const { before, after } = chromeAroundMain(withSiteKeys(credits, ""));
  return (
    <>
      <div className="rr-page" dangerouslySetInnerHTML={{ __html: before }} />
      <main id="top" className="check-in">
        <section className="section" aria-labelledby="ci-h">
          <div className="wrap">
            <div className="check-in__panel">
              <p className="t-label">Client check-in</p>
              <h1 id="ci-h">How did we do?</h1>
              <p className="t-lead">
                Your honest answer helps us most. It goes straight to Ron Rose, privately, so we can fix anything that
                needs fixing.
              </p>

              <form
                className="form check-in__form"
                action="/api/check-in"
                method="post"
                noValidate
                data-check-in
                data-low-max={LOW_RATING_MAX}
                data-sending="Sending to Ron"
              >
                <fieldset className="field field--full rating">
                  <legend>Your rating, 1 to 5</legend>
                  <div className="rating__scale">
                    {RATINGS.map(([n, word]) => (
                      <label key={n} className="rating__option">
                        <input type="radio" name="rating" value={n} required aria-describedby="ci-rating-err" />
                        <span className="rating__face">
                          <span className="rating__num">{n}</span>{" "}
                          <span className="rating__word">{word}</span>
                        </span>
                      </label>
                    ))}
                  </div>
                  <p className="field__error" id="ci-rating-err" hidden>
                    Choose a rating from 1 to 5.
                  </p>
                </fieldset>

                <div className="field field--full">
                  <label htmlFor="ci-feedback">Anything we should fix or do better? (optional)</label>
                  <textarea id="ci-feedback" name="feedback" rows={5} maxLength={4000} autoComplete="off" />
                </div>

                <div className="field">
                  <label htmlFor="ci-name">Your name</label>
                  <input id="ci-name" name="name" type="text" autoComplete="name" required maxLength={100} aria-describedby="ci-name-err" />
                  <p className="field__error" id="ci-name-err" hidden>
                    Write your name.
                  </p>
                </div>

                <div className="field">
                  <label htmlFor="ci-email">Your email</label>
                  <input id="ci-email" name="email" type="email" autoComplete="email" inputMode="email" required maxLength={254} aria-describedby="ci-email-err" />
                  <p className="field__error" id="ci-email-err" hidden>
                    Write an email address with an @, like name@example.com.
                  </p>
                </div>

                <p className="sr-only" aria-hidden="true">
                  <label htmlFor="ci-website">Leave this empty</label>
                  <input id="ci-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
                </p>

                <p className="t-small muted check-in__privacy">{CHECK_IN_PRIVACY_TEXT}</p>
                <div className="btn-row">
                  <button className="btn btn--primary" type="submit">
                    Send to Ron
                  </button>
                </div>
                <p className="form__status" role="status" data-form-status />
              </form>

              <div className="check-in__thanks" data-check-in-thanks hidden>
                <h2 id="ci-thanks-h" tabIndex={-1}>
                  Thank you
                </h2>
                <p>Your answers are on their way to Ron.</p>
                <p className="check-in__personal" data-check-in-low hidden>
                  Ron will reach out to you personally to make this right.
                </p>
                <p>
                  If you have a minute, an honest review on Google helps other businesses decide whether we are right for
                  them. Whatever you thought, it is welcome there too.
                </p>
                <div className="btn-row">
                  <a className="btn btn--primary" href={GOOGLE_REVIEW_URL} target="_blank" rel="noopener noreferrer">
                    Also leave a Google review<span className="sr-only"> (opens in a new tab)</span>
                  </a>
                </div>
              </div>

              <noscript>
                <p className="check-in__noscript">
                  This form needs JavaScript to send. You can tell Ron directly instead:{" "}
                  <a className="link" href={PHONE_HREF}>
                    {PHONE_DISPLAY}
                  </a>{" "}
                  or{" "}
                  <a className="link" href={`mailto:${CONTACT_EMAIL}`}>
                    {CONTACT_EMAIL}
                  </a>
                  .
                </p>
              </noscript>
            </div>
          </div>
        </section>
      </main>
      <div className="rr-page" dangerouslySetInnerHTML={{ __html: withoutRoseDock(after) }} />
      {/* eslint-disable-next-line @next/next/no-sync-scripts -- a module script is deferred, like the layout's kit scripts */}
      <script type="module" src="/assets/site/check-in.js" />
    </>
  );
}
