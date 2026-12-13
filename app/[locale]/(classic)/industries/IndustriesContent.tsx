"use client";

import Hero from "@/components/Hero";
import FAQSection from "@/components/FAQSection";
import CTABanner from "@/components/CTABanner";
import { CheckCircle2, Stethoscope, Heart, Scale, Landmark, Building2, Briefcase } from "lucide-react";
import { PRIMARY_CTA_LABEL } from "@/lib/site-config";

const industries = [
  {
    id: "dental",
    icon: Stethoscope,
    name: "Dental practices",
    headline: "HIPAA IT that knows dentistry inside and out",
    painPoints: [
      "Dentrix or Eaglesoft running slow, freezing, or crashing during patients",
      "Imaging server that hasn't been backed up properly in months",
      "Staff spending hours on phone reminders and manual patient comms",
      "Worried about what happens during a HIPAA audit",
      "IT vendor who doesn't know the difference between Dentrix and Dexis",
    ],
    services: [
      "Practice management software support and speed tuning",
      "HIPAA risk assessments with full documentation",
      "Encrypted backups with tested disaster recovery",
      "Automated patient communication workflows",
      "Digital imaging server setup and ongoing management",
      "Staff cybersecurity training (yes, the phishing kind)",
    ],
  },
  {
    id: "healthcare",
    icon: Heart,
    name: "Healthcare providers",
    headline: "Secure IT for people who take care of people",
    painPoints: [
      "EHR/EMR systems that are slow or constantly need workarounds",
      "HIPAA paperwork eating up admin hours every month",
      "Telehealth platform that drops calls or isn't actually secure",
      "Growing ransomware threats targeting healthcare",
      "Nobody watching your systems at 2 AM on a Saturday",
    ],
    services: [
      "EHR/EMR integration and performance tuning",
      "HIPAA compliance management and audit documentation",
      "Telehealth infrastructure that's secure and reliable",
      "24/7 endpoint monitoring and threat detection",
      "Cloud migrations done carefully (Azure, AWS, Google Cloud)",
      "Medical device network segmentation and security",
    ],
  },
  {
    id: "legal",
    icon: Scale,
    name: "Legal firms",
    headline: "Keep client data safe. Get work done faster.",
    painPoints: [
      "Nervous about client confidentiality with cloud storage",
      "eDiscovery processes that take forever",
      "Attorneys working remotely without proper security",
      "Bar association data protection rules that keep changing",
      "Document management systems that don't sync right",
    ],
    services: [
      "Clio, MyCase, and practice management optimization",
      "Encrypted file sharing and client portal setup",
      "eDiscovery readiness and litigation support infrastructure",
      "Multi-factor authentication and zero-trust access",
      "Secure remote access for distributed legal teams",
      "Compliance documentation and audit prep",
    ],
  },
  {
    id: "financial",
    icon: Landmark,
    name: "Financial services",
    headline: "Protect client financial data. Meet the rules that require it.",
    painPoints: [
      "Holding Social Security numbers and bank details with no written security plan",
      "Not sure whether your firm meets the FTC Safeguards Rule or IRS Publication 4557",
      "SEC Regulation S-P now requires a written incident response program and 30-day customer notice",
      "Vendor contracts that don't require them to tell you about a breach within 72 hours",
      "Staff falling for invoice and wire fraud emails during the busiest season",
    ],
    services: [
      "Written Information Security Plan (WISP) built on IRS Publication 5708",
      "FTC Safeguards Rule gap assessment with a documented fix list",
      "Regulation S-P incident response program and vendor oversight support",
      "Phishing-resistant MFA, encrypted email, and secure client file exchange",
      "24/7 endpoint monitoring and tested, encrypted backups",
      "Staff training on wire fraud and business email compromise",
    ],
  },
  {
    id: "nonprofits",
    icon: Building2,
    name: "Nonprofits",
    headline: "Do more good with less budget",
    painPoints: [
      "Small IT budget but growing tech needs",
      "Donor and beneficiary data that isn't properly locked down",
      "Staff using personal phones and laptops with no security policies",
      "Outdated systems slowing down program delivery",
      "No tech strategy that lines up with grant requirements",
    ],
    services: [
      "Microsoft 365 Nonprofit licensing and full setup",
      "Grant-eligible technology planning and procurement",
      "Donor database security and CRM integration",
      "Cloud-first infrastructure on a nonprofit-sized budget",
      "Cybersecurity training for staff and volunteers",
      "Board-ready IT reporting and compliance docs",
    ],
  },
  {
    id: "smb",
    icon: Briefcase,
    name: "Small & medium businesses",
    headline: "Big-company IT. Small-company price.",
    painPoints: [
      "Outgrowing your break-fix IT guy but not ready for a full IT team",
      "Cybersecurity threats you hear about but don't know how to stop",
      "No disaster recovery plan. One crash and everything's gone.",
      "Making tech decisions without a plan",
      "Paying for IT services you don't actually use",
    ],
    services: [
      "Flat-rate managed IT with no hidden fees",
      "QuickBooks, POS, and business app support",
      "VoIP phone systems and unified communications",
      "Cloud setup: Microsoft 365, Google Workspace, done right",
      "Network design, Wi-Fi tuning, and cabling",
      "Virtual CTO consulting and technology roadmapping",
    ],
  },
];

export default function IndustriesContent() {
  return (
    <>
      <Hero
        badge="Industry expertise"
        title={
          <>
            We know your industry.{" "}
            <span className="text-gradient bg-gradient-to-r from-brand-700 to-brand-500 dark:from-brand-400 dark:to-rose-300">
              That&apos;s the point.
            </span>
          </>
        }
        subtitle="We don't do generic IT. We specialize in industries where compliance, security, and uptime aren't nice-to-haves. They're the whole job."
        primaryCta={{ label: "Talk to us about your industry", href: "/contact" }}
        trustItems={["Dental", "Healthcare", "Legal", "Financial", "Nonprofits", "SMBs"]}
      />

      {/* ── Industry Sections ── */}
      {industries.map((ind, idx) => (
        <section
          key={ind.id}
          id={ind.id}
          className={`section-padding ${idx % 2 === 0 ? "" : "bg-panel"} border-t border-line`}
        >
          <div className="container-site">
            <div className="flex items-center gap-4 mb-8">
              <div className="w-14 h-14 rounded-xl bg-[var(--accent-bg)] border border-[var(--accent-border)] flex items-center justify-center text-accent">
                <ind.icon className="w-7 h-7" aria-hidden="true" />
              </div>
              <div>
                <p className="text-accent font-semibold text-sm">{ind.name}</p>
                <h2 className="text-2xl md:text-3xl font-bold text-ink">{ind.headline}</h2>
              </div>
            </div>

            <div className="grid lg:grid-cols-2 gap-10">
              <div>
                <h3 className="text-lg font-bold text-ink mb-4 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-brand-500" />
                  Sound familiar?
                </h3>
                <ul className="space-y-3">
                  {ind.painPoints.map((p, i) => (
                    <li key={i} className="flex items-start gap-3 text-secondary text-sm">
                      <span className="w-1.5 h-1.5 rounded-full bg-brand-400 shrink-0 mt-2" />
                      {p}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="text-lg font-bold text-ink mb-4 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-accent" />
                  Here&apos;s what we do about it
                </h3>
                <ul className="space-y-3">
                  {ind.services.map((s, i) => (
                    <li key={i} className="flex items-start gap-3 text-secondary text-sm">
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                      {s}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>
      ))}

      <FAQSection
        heading="Industry-specific questions"
        faqs={[
          { question: "Do you work with my specific dental software?", answer: "Yes. We have hands-on experience with Dentrix, Eaglesoft, Open Dental, Curve Dental, and Dexis imaging. If you use it in a dental practice, we've probably set it up, migrated it, or fixed it." },
          { question: "What makes your healthcare IT different from other MSPs?", answer: "We start with HIPAA. Most MSPs add compliance as an afterthought. We build security controls, documentation, and risk assessments into every engagement from day one. We also understand EHR/EMR workflows so we don't slow your staff down." },
          { question: "Can you help a law firm with eDiscovery and data retention?", answer: "Yes. We set up secure document management, eDiscovery-ready infrastructure, and data retention policies that align with bar association requirements. We work with Clio, MyCase, and custom document workflows." },
          { question: "Do tax preparers and accounting firms really need a written security plan?", answer: "Yes. The FTC Safeguards Rule treats tax preparers and many accounting firms as financial institutions, and federal law requires them to keep a Written Information Security Plan. The IRS reminds preparers of this every year, and the PTIN renewal asks you to confirm you have one. We build the plan with you, put the security controls behind it in place, and keep both current." },
          { question: "Can you help an investment adviser with Regulation S-P?", answer: "Yes. We help smaller advisers put the technical side of the amended Regulation S-P in place: a written incident response program, the logging and monitoring that supports it, and the vendor oversight that includes 72-hour breach notice from service providers. Your compliance counsel signs off on the legal side." },
          { question: "Do you offer discounted pricing for nonprofits?", answer: "We help nonprofits access Microsoft 365 Nonprofit licensing (donated or deeply discounted) and plan grant-eligible tech upgrades. Our pricing is already competitive, and we work within real-world nonprofit budgets." },
          { question: "What size businesses do you work with?", answer: "Typically 5 to 200 employees. We're a great fit for businesses that have outgrown their break-fix IT guy but aren't ready (or don't want) to hire a full internal IT team." },
        ]}
      />

      <CTABanner
        heading="Let's talk about your industry"
        subtitle="Every business has its own headaches. Tell us yours and we'll show you exactly how we'd handle it."
        primaryLabel={PRIMARY_CTA_LABEL}
      />
    </>
  );
}
