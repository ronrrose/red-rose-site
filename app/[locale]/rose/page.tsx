import type { Metadata } from "next";
import RoseStream from "@/components/RoseStream";
import { SITE_URL } from "@/lib/site-config";

/**
 * Rose, answering out loud.
 *
 * This page used to live at /ava. next.config.mjs sends /ava here with a
 * permanent redirect, so old links and QR codes keep working.
 *
 * Deliberately its own route rather than a change to /contact. The contact
 * page is where the printed business-card QR code lands and it has broken
 * before, so a demo that is still finding its feet does not belong on it.
 *
 * noindex: this is a working demo, not a page that should turn up in search
 * next to the real service pages.
 */
export const metadata: Metadata = {
  title: "Talk to Rose",
  description:
    "Ask Rose, Red Rose's AI-generated assistant, about IT, automation and security for your practice.",
  robots: { index: false, follow: false },
  // Its own URL. Without this it inherited the root canonical, the homepage.
  alternates: { canonical: `${SITE_URL}/rose` },
};

export default function RosePage() {
  return (
    <section className="section-padding">
      <div className="container-site">
        <div className="mx-auto mb-10 max-w-2xl text-center">
          <h1 className="mb-3 text-3xl font-bold text-ink sm:text-4xl">
            Talk to Rose
          </h1>
          <p className="text-secondary">
            Talk to her, or type. She is the same assistant that answers in the
            chat window, with a face and a voice. Rose is AI-generated, not a
            real person.
          </p>
        </div>
        <RoseStream />
      </div>
    </section>
  );
}
