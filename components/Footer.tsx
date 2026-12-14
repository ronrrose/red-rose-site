import Link from "next/link";
import Image from "next/image";
import { Mail, MapPin, Phone } from "lucide-react";
import { ADDRESS_LOCALITY, ADDRESS_REGION, PHONE_DISPLAY, PHONE_HREF, POSTAL_CODE, STREET_ADDRESS } from "@/lib/site-config";
import { POSITIONING } from "@/lib/positioning";
import TrustStrip from "@/components/TrustStrip";

const serviceLinks = [
  { label: "AI & Automation Clinics", href: "/ai-clinics" },
  { label: "Managed IT & security",   href: "/managed-it" },
  { label: "Dental IT support",       href: "/dental" },
  { label: "Complimentary security check",     href: "/complimentary-security-check" },
  { label: "Complimentary website check",      href: "/website-check" },
  { label: "HIPAA compliance",        href: "/hipaa-compliance" },
  { label: "Cybersecurity",           href: "/security-reviews" },
  { label: "Penetration testing",     href: "/penetration-testing" },
  { label: "Cloud setup & migration", href: "/managed-it" },
];
const companyLinks = [
  { label: "About",      href: "/about" },
  { label: "Industries", href: "/industries" },
  { label: "Resources",  href: "/resources" },
  { label: "Referrals",  href: "/referrals" },
  { label: "Contact",    href: "/contact" },
];

export default function Footer() {
  return (
    // pb-44 under 1280: room for Rose (bottom right) under the last links.
    <footer className="bg-panel pt-16 pb-44 xl:pb-8 border-t border-line">
      <div className="container-site">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-16">
          {/* Brand + Microdata */}
          <div className="lg:col-span-1" itemScope itemType="https://schema.org/LocalBusiness">
            <Link href="/" className="flex items-center gap-2 mb-5">
              <Image src="/logo-mark.png" alt="Red Rose Technologies LLC - Managed IT Services for Dental Practices" width={334} height={384} className="h-12 w-auto" itemProp="image" />
              <span className="text-xl md:text-2xl font-bold text-ink" itemProp="name">Red Rose <span className="text-accent">Technologies</span> LLC</span>
            </Link>
            <p className="text-ink text-sm font-semibold leading-relaxed mb-2" itemProp="slogan">
              {POSITIONING.tagline}
            </p>
            <p className="text-faded text-sm leading-relaxed mb-6">{POSITIONING.industries}</p>
            <div className="flex items-start gap-3 text-faded text-sm" itemProp="address" itemScope itemType="https://schema.org/PostalAddress">
              <MapPin className="w-4 h-4 text-accent shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                {STREET_ADDRESS && (
                  <>
                    <span itemProp="streetAddress">{STREET_ADDRESS}</span>
                    <br />
                  </>
                )}
                <span itemProp="addressLocality">{ADDRESS_LOCALITY}</span>,{" "}
                <span itemProp="addressRegion">{ADDRESS_REGION}</span>
                {POSTAL_CODE && (
                  <>
                    {" "}
                    <span itemProp="postalCode">{POSTAL_CODE}</span>
                  </>
                )}
                <br />
                Serving clients nationwide
              </span>
            </div>
          </div>

          {/* Services */}
          <div>
            <p className="text-ink font-semibold mb-6 uppercase text-xs tracking-widest">Services</p>
            <ul className="space-y-3">
              {serviceLinks.map((s) => (
                <li key={s.label}>
                  <Link href={s.href} className="text-faded text-sm hover:text-accent transition-colors">
                    {s.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Company */}
          <div>
            <p className="text-ink font-semibold mb-6 uppercase text-xs tracking-widest">Company</p>
            <ul className="space-y-3">
              {companyLinks.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="text-faded text-sm hover:text-accent transition-colors">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <p className="text-ink font-semibold mb-6 uppercase text-xs tracking-widest">Contact</p>
            <ul className="space-y-3 mb-6">
              <li>
                <a href={PHONE_HREF} className="flex items-center gap-3 text-faded text-sm hover:text-accent transition-colors">
                  <Phone className="w-4 h-4 shrink-0" /> <span itemProp="telephone">{PHONE_DISPLAY}</span>
                </a>
              </li>
              <li>
                <a href="mailto:info@redrosetechnologies.com" className="flex min-w-0 items-center gap-3 text-faded text-sm hover:text-accent transition-colors">
                  {/* The address is one unbreakable word; let it wrap rather than push
                      the page sideways when its column is narrow (1024px on Linux fonts). */}
                  <Mail className="w-4 h-4 shrink-0" /> <span itemProp="email" className="min-w-0 [overflow-wrap:anywhere]">info@redrosetechnologies.com</span>
                </a>
              </li>
            </ul>
            <div className="p-4 rounded-xl border border-line bg-raised/50">
              <p className="text-ink font-semibold text-sm mb-1">24/7 Emergency Line</p>
              <p className="text-faded text-xs mb-2">Current clients receive a dedicated priority number during onboarding.</p>
              <Link href="/contact" className="text-accent text-xs font-semibold hover:text-brand-600 transition-colors">
                Become a client &rarr;
              </Link>
            </div>
            <Link
              href="/contact?ref=dark-web-scan"
              className="block mt-4 p-4 rounded-xl border border-accent/20 bg-[var(--accent-bg)] hover:bg-accent/10 transition-colors"
            >
              <p className="text-accent font-semibold text-sm">Complimentary dark web scan</p>
              <p className="text-faded text-xs mt-1">Check if your business data has been exposed.</p>
            </Link>
          </div>
        </div>

        <TrustStrip compact className="pt-8 pb-8 border-t border-line" />

        <div className="pt-8 border-t border-line flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-faded text-sm">
            © {new Date().getFullYear()} Red Rose Technologies LLC. All rights reserved.
          </p>
          <div className="flex items-center gap-6">
            <Link href="/privacy" className="text-faded hover:text-secondary text-sm transition-colors">Privacy</Link>
            <Link href="/terms" className="text-faded hover:text-secondary text-sm transition-colors">Terms</Link>
            <Link href="/accessibility" className="text-faded hover:text-secondary text-sm transition-colors">Accessibility</Link>
            <Link href="/brand" className="text-faded hover:text-secondary text-sm transition-colors">Brand guide</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
