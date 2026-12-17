import type { Metadata } from "next";
import { localeAlternates, pageOpenGraph } from "@/lib/metadata";
import { CONTACT_EMAIL, PHONE_DISPLAY } from "@/lib/site-config";
import type { Locale } from "@/i18n/config";

export async function generateMetadata({
  params: paramsPromise,
}: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const params = await paramsPromise;
  return {
    title: "Privacy Policy",
    description:
      "Red Rose Technologies privacy policy. Learn how we collect, use, and protect your personal information.",
    openGraph: pageOpenGraph({
      title: "Privacy Policy: Red Rose Technologies",
    }),
    alternates: localeAlternates("/privacy", params.locale),
  };
}

export default function PrivacyPage() {
  return (
    <section className="section-padding">
      <div className="container-site max-w-3xl">
        <h1 className="text-3xl md:text-4xl font-bold text-ink mb-8">Privacy policy</h1>
        <div className="prose prose-sm text-secondary leading-relaxed space-y-6">
          <p className="text-faded text-sm">Last updated: December 14, 2026</p>
          <h2 className="text-xl font-bold text-ink mt-8">1. Information we collect</h2>
          <p>When you use our contact form, we collect your name, email address, phone number, business type, your message, and whether you agreed to receive text messages. Our host keeps standard server logs, such as IP address, browser type, and pages requested. We do not use analytics or advertising trackers, and we do not record your screen or replay your visits.</p>
          <p>When you run our complimentary website check, we read the public pages of the address you enter, the way a visitor&apos;s browser does, and we send that address to Google PageSpeed Insights to measure its speed and accessibility. We keep your name and contact details only if you ask us to email you the report.</p>
          <h2 className="text-xl font-bold text-ink mt-8">2. How we use your information</h2>
          <p>We use your information to respond to inquiries, provide IT services, send service-related communications, and improve our website. We do not sell, rent, or share your personal information with third parties for marketing purposes.</p>
          <h2 className="text-xl font-bold text-ink mt-8">3. Email and text messages</h2>
          <p>When you submit our contact form, you receive a confirmation email, sent through Resend. Your email address is used to answer your inquiry and is not added to any marketing list without your explicit consent. We text you only if you tick the text-message box on the form, which is never pre-ticked. Reply STOP at any time and we stop texting you.</p>
          <h2 className="text-xl font-bold text-ink mt-8">4. Rose, our AI host</h2>
          <p>Rose, who introduces Red Rose on our pages, is AI-generated, not a real person. Her introduction is a recorded video served from this site, and it plays only when you choose to watch it. Rose does not chat, listen or record, and she collects no information about you. To reach our team, use the contact form, book a call, or call or text us. Please do not include patient or other health information in the contact form; call us instead.</p>
          <h2 className="text-xl font-bold text-ink mt-8">5. Cookies</h2>
          <p>Reading this site sets no analytics, advertising or tracking cookies, so there is no cookie banner. We set one cookie of our own, NEXT_LOCALE, which remembers the language the site is shown in. Your theme and accessibility settings are kept in your browser&apos;s local storage on your device and are never sent to us.</p>
          <p>Two Google services can set their own cookies, and neither loads until you use it. reCAPTCHA, which protects the contact form from spam, loads the first time you click into or type in the form. Google Maps loads only if you press Show map on the contact page. A visitor who only reads the site loads nothing from Google.</p>
          <h2 className="text-xl font-bold text-ink mt-8">6. Third-party services</h2>
          <p>We use these service providers to run the site: Vercel (hosting), Neon (the database that stores inquiries), Resend (email delivery), Quo (our business phone and text messages), Roam (our booking calendar, which loads when you choose to book a call), and Google (reCAPTCHA and Maps, and PageSpeed Insights for the website check, as described above). Each has its own privacy policy governing its use of data.</p>
          <h2 className="text-xl font-bold text-ink mt-8">7. Children</h2>
          <p>This website is for businesses and adults. We do not knowingly collect information from children under 13. If we learn we have, we delete it.</p>
          <h2 className="text-xl font-bold text-ink mt-8">8. Your rights</h2>
          <p>You may request access to, correction of, or deletion of your personal information at any time by contacting us at {CONTACT_EMAIL} or {PHONE_DISPLAY}.</p>

          <h2 className="text-xl font-bold text-ink mt-8">9. Changes to this policy</h2>
          <p>We may update this privacy policy from time to time. Changes will be posted on this page with an updated revision date.</p>

          <h2 className="text-xl font-bold text-ink mt-8">10. Contact</h2>
          <p>If you have questions about this privacy policy, contact us at:</p>
          <p>
            Red Rose Technologies<br />
            Lakewood Ranch, FL<br />
            {CONTACT_EMAIL}<br />
            {PHONE_DISPLAY}
          </p>
        </div>
      </div>
    </section>
  );
}
