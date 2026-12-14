import type { Faq } from "@/lib/faq-data";

/**
 * Keyword landing pages, added 2026-12-12.
 *
 * Each page answers one search people in Lakewood Ranch, Bradenton, Sarasota
 * and Tampa Bay actually type. The target phrases come from Google Trends
 * (Florida and the Tampa-St. Petersburg (Sarasota) DMA, Dec 2025 to Dec 2026)
 * and Google autocomplete, pulled 2026-12-12.
 *
 * Claims are limited to lib/red-rose-knowledge.ts, the published
 * /industries, /penetration-testing and /security-reviews pages, and services
 * Ron confirmed on 2026-12-12 (forensic audits after an email scam, with an
 * FBI IC3 filing and a police report, computer repair, and business process
 * audits). No prices, durations, statistics or promised outcomes. Offers are
 * "complimentary"; the word "free" is never used (Ron, 2026-12-13).
 */

export interface KeywordLink {
  href: string;
  label: string;
  description: string;
}

export interface KeywordList {
  heading: string;
  intro?: string;
  items: string[];
  ordered?: boolean;
}

export interface KeywordPage {
  /** Route, also the key in KEYWORD_PAGES. */
  path: string;
  /** Short label for breadcrumbs and llms.txt. */
  label: string;
  /** Under 36 characters, so "| Red Rose Technologies" still fits in 60. */
  title: string;
  /** Under 155 characters. */
  description: string;
  /** The search phrases the page is written for, for the record. */
  keywords: string[];
  kicker: string;
  h1: string;
  /** The answer-first paragraph. It must stand on its own when quoted. */
  intro: string;
  lists: KeywordList[];
  /** Optional story or note panel. */
  story?: { heading: string; paragraphs: string[]; note?: string };
  /** Optional attributed client quote, reused word for word. */
  quote?: { text: string; cite: string; note: string };
  /** Learn or compare exit. */
  related: KeywordLink[];
  /** Small print under the lists, such as "not legal advice". */
  disclaimer?: string;
  faqHeading: string;
  faqs: Faq[];
  ctaHeading: string;
  ctaSubtitle: string;
  schema: { name: string; serviceType: string; description: string };
}

const AREA = "Lakewood Ranch, Bradenton, Sarasota and Tampa Bay";

/** Dr. Gangi's words exactly as published (see tests/testimonials.test.ts). */
const GANGI_QUOTE =
  "Ron looked at what we were spending and found $75,000 a year in savings. He moved us from Eaglesoft servers to Curve Dental in the cloud, switched our phones from Adit to Mango Voice, and got us off ADP onto Gusto for payroll.";

const PRICING_ANSWER =
  "Pricing depends on the size and setup of your business. Every engagement is priced after a complimentary review call, and there is no published price.";

export const itRiskAssessment: KeywordPage = {
  path: "/it-risk-assessment",
  label: "IT risk assessment",
  title: "IT risk assessment, security audit",
  description:
    "IT risk assessments and cybersecurity audits for practices and small businesses in Lakewood Ranch, Sarasota, Bradenton and Tampa Bay.",
  keywords: [
    "it risk assessment",
    "cybersecurity risk assessment",
    "hipaa risk assessment",
    "security audit",
    "cybersecurity audit",
  ],
  kicker: "IT risk assessment",
  h1: "IT risk assessment and cybersecurity audit in Lakewood Ranch and Sarasota",
  intro: `Red Rose Technologies runs IT risk assessments and cybersecurity audits for medical and dental practices, law firms, financial offices, nonprofits and small businesses in ${AREA}. We look at where your sensitive data lives, how it is protected and what could go wrong, then give you a prioritized findings report and a fix plan in plain English. Healthcare practices can add a full HIPAA security assessment.`,
  lists: [
    {
      heading: "What we look at",
      items: [
        "Microsoft 365, Entra and Azure configuration",
        "Who has access to what, and whether multi-factor authentication is on",
        "Website and plugin vulnerabilities",
        "Email spoofing protection: SPF, DKIM and DMARC",
        "Patching and endpoint protection on your computers",
        "Backups, and whether they can actually be restored",
        "Phone and patient or client portal integrations",
        "Staff use of AI tools with sensitive data",
      ],
    },
    {
      heading: "What you get",
      items: [
        "A prioritized findings report, verified by a person",
        "A fix plan in order of risk",
        "A re-scan after the fixes",
        "An optional monthly monitoring plan",
      ],
    },
    {
      heading: "How it works",
      ordered: true,
      items: [
        "A complimentary review call about your business and what worries you",
        "A written scope, so you know exactly what is covered",
        "The assessment itself",
        "Your findings report and fix plan, walked through with you",
        "A re-scan once the fixes are in",
      ],
    },
  ],
  related: [
    {
      href: "/hipaa-compliance",
      label: "HIPAA compliance",
      description: "The full HIPAA security risk assessment for medical and dental practices.",
    },
    {
      href: "/penetration-testing",
      label: "Penetration testing",
      description: "When you need proof of what an attacker could actually reach.",
    },
    {
      href: "/security-reviews",
      label: "AI-assisted security reviews",
      description: "Website, code and Microsoft 365 reviews, with every finding verified by a person.",
    },
    {
      href: "/ftc-safeguards-rule-wisp",
      label: "WISP and FTC Safeguards Rule",
      description: "Risk assessment and written security plan for tax and financial offices.",
    },
    {
      href: "/cybersecurity-small-business",
      label: "Cybersecurity for small business",
      description: "The ongoing protection that keeps the findings fixed.",
    },
  ],
  faqHeading: "IT risk assessments: common questions",
  faqs: [
    {
      question: "What is an IT risk assessment?",
      answer:
        "It is a structured look at where your business could be hurt: which systems hold sensitive data, what could go wrong with them, how likely that is, and what to fix first. A cybersecurity audit checks your actual settings against good practice. We do both together and give you one prioritized list.",
    },
    {
      question: "How is this different from a vulnerability scan or a penetration test?",
      answer:
        "A vulnerability scan is an automated check for known weaknesses. A penetration test has a person safely try to use those weaknesses the way an attacker would. A risk assessment is wider: it covers people, process and vendors as well as technology, and tells you which risks matter most to your business.",
    },
    {
      question: "Does my medical or dental practice need a HIPAA risk assessment?",
      answer:
        "The HIPAA Security Rule requires a risk analysis of how electronic patient information is protected. We run the full HIPAA security assessment and document it. We do not give legal advice, so your compliance counsel signs off on the legal side.",
    },
    {
      question: "How much does an assessment cost, and how long does it take?",
      answer: `${PRICING_ANSWER} How long it takes depends on the scope, which is set on that call.`,
    },
    {
      question: "Do you send our patient or client data to AI?",
      answer:
        "No. We scan code, configurations and websites only. Patient records and uploaded documents are never sent to AI models, and every finding is verified by a person before you see it.",
    },
  ],
  ctaHeading: "Find out where you stand",
  ctaSubtitle:
    "Start with a complimentary review call. We will tell you what an assessment would cover for your business and give you an honest plan.",
  schema: {
    name: "IT risk assessment and cybersecurity audit",
    serviceType: "IT risk assessment, cybersecurity audit and HIPAA security assessment",
    description:
      "IT risk assessments and cybersecurity audits for medical and dental practices, law firms, financial offices, nonprofits and small businesses, with a prioritized findings report, a fix plan and a re-scan after fixes.",
  },
};

export const cybersecuritySmallBusiness: KeywordPage = {
  path: "/cybersecurity-small-business",
  label: "Cybersecurity for small business",
  title: "Cybersecurity for small business",
  description:
    "Cybersecurity services for small businesses and practices in Sarasota, Bradenton, Lakewood Ranch and Tampa. Monitoring, backup, MFA and training.",
  keywords: [
    "cybersecurity for small business",
    "cybersecurity services",
    "cyber security sarasota",
    "cyber security companies tampa",
    "msp cyber security",
  ],
  kicker: "Cybersecurity",
  h1: "Cybersecurity for small businesses in Sarasota, Bradenton and Tampa Bay",
  intro: `Red Rose Technologies provides cybersecurity services for small businesses and practices in ${AREA}: 24/7 network monitoring, patching, antivirus and endpoint protection, tested backups, multi-factor authentication, encrypted email and staff training on phishing and wire fraud. When you need proof, we add security assessments and penetration testing. No contracts and no hidden fees.`,
  lists: [
    {
      heading: "Where small businesses get hurt",
      items: [
        "Phishing emails and fake invoices that look like a vendor you already pay",
        "Ransomware that locks every file in the office",
        "Reused or stolen passwords on accounts with no multi-factor authentication",
        "Computers that missed their updates",
        "Staff pasting client or patient details into consumer AI tools",
      ],
    },
    {
      heading: "What our cybersecurity service includes",
      items: [
        "24/7 network monitoring",
        "Patching",
        "Antivirus and endpoint protection",
        "Encrypted, tested backups",
        "Multi-factor authentication and encrypted email",
        "Staff training on phishing, wire fraud and business email compromise",
        "HIPAA aware security for healthcare and dental offices",
        "A complimentary dark web scan",
      ],
    },
  ],
  related: [
    {
      href: "/it-risk-assessment",
      label: "IT risk assessment",
      description: "Not sure where you stand? Start with a prioritized list of what to fix.",
    },
    {
      href: "/penetration-testing",
      label: "Penetration testing",
      description: "Authorized testing under a signed scope, with a complimentary retest.",
    },
    {
      href: "/email-hacked-forensic-audit",
      label: "Email hacked?",
      description: "What to do in the first hour, and how our forensic audit works.",
    },
    {
      href: "/managed-it",
      label: "Managed IT and security",
      description: "Help desk, monitoring and security in one plan.",
    },
    {
      href: "/managed-it/sarasota",
      label: "IT support in Sarasota",
      description: "Managed IT for Sarasota offices and practices.",
    },
    {
      href: "/managed-it/tampa",
      label: "IT support in Tampa",
      description: "Managed IT for Tampa offices and practices.",
    },
  ],
  faqHeading: "Small business cybersecurity: common questions",
  faqs: [
    {
      question: "Is my business too small to be a target?",
      answer:
        "No. Most attacks are automated: phishing emails and password guessing go out to thousands of businesses at once and do not check how big you are. Small offices are often easier to get into because nobody is watching.",
    },
    {
      question: "What should a small business do first?",
      answer:
        "Turn on multi-factor authentication for email, make sure backups run and can be restored, keep computers patched, and teach staff to confirm any change to payment details by phone. Our complimentary practice security check is an easy first look at your website and email settings.",
    },
    {
      question: "Do you require a long-term contract?",
      answer: "No. Our managed IT and security plans have no contracts and no hidden fees.",
    },
    {
      question: "How much does cybersecurity cost?",
      answer: PRICING_ANSWER,
    },
    {
      question: "Which areas do you serve?",
      answer:
        "We are based in Lakewood Ranch and work with businesses in Bradenton, Sarasota, Palmetto, Parrish, North Port, Tampa, Clearwater and St. Petersburg, across Manatee County, Sarasota County and greater Tampa Bay.",
    },
  ],
  ctaHeading: "Start with a complimentary IT checkup",
  ctaSubtitle:
    "We look at your setup, tell you what is working and what is not, and give you an honest plan.",
  schema: {
    name: "Cybersecurity for small business",
    serviceType: "Small business cybersecurity services",
    description:
      "Cybersecurity services for small businesses and practices: 24/7 network monitoring, patching, endpoint protection, tested backups, multi-factor authentication, encrypted email and staff training.",
  },
};

export const emailHackedForensicAudit: KeywordPage = {
  path: "/email-hacked-forensic-audit",
  label: "Email hacked and forensic audit",
  title: "Email hacked? Forensic audit help",
  description:
    "Business email hacked or a payment sent to a scammer? What to do in the first hour, and how our forensic audit traces how the attacker got in.",
  keywords: [
    "email hacked what to do",
    "business email compromise",
    "wire fraud",
    "business forensic audit",
    "digital forensics",
  ],
  kicker: "Incident response",
  h1: "Email hacked or paid a fake invoice? Here is what to do",
  intro:
    "If your business email was hacked or a payment went to a scammer, call your bank first and ask them to try to stop or recall the transfer. Then report it to the FBI at ic3.gov, change your email password from a clean device and turn on multi-factor authentication. Do not delete anything, because those emails are evidence. Red Rose Technologies then runs a forensic audit of the account to find how the attacker got in, closes the gaps and helps you with the reports.",
  lists: [
    {
      heading: "The first hour",
      ordered: true,
      items: [
        "Call your bank and ask them to stop or recall any payment that went out",
        "Report it to the FBI's Internet Crime Complaint Center at ic3.gov",
        "From a different, clean device, change the email password and turn on multi-factor authentication",
        "Do not delete the suspicious emails, rules or files. They are evidence",
        "If a computer is acting strangely or files are locked, unplug it from the network but do not wipe it",
        "Call us at the number on this page",
      ],
    },
    {
      heading: "What our forensic audit covers",
      items: [
        "Sign-in history: when, where and from what device the attacker got in",
        "Forwarding and inbox rules the attacker set up to hide their tracks",
        "Which messages they read, sent or changed",
        "How they got in, such as a phishing link, a reused password or missing multi-factor authentication",
        "Other accounts and people who may be at risk",
        "A written summary you can share with your bank, your insurer and the police",
      ],
    },
    {
      heading: "Warning signs of business email compromise",
      items: [
        "A vendor suddenly changes their bank or wire details",
        "Urgent pressure to pay today, or to keep it quiet",
        "A reply-to address that is one letter off",
        "Replies from customers to emails you never sent",
      ],
    },
  ],
  story: {
    heading: "A real case from this year",
    paragraphs: [
      "One of our clients paid what looked like a normal invoice from a vendor they already worked with. The payment went to an attacker instead.",
      "We ran a forensic audit of the email account to trace how the attacker got in and what they did, closed the gaps they used, and helped our client file reports with the FBI's Internet Crime Complaint Center (IC3) and the local police.",
    ],
    note: "Details are kept private to protect our client.",
  },
  related: [
    {
      href: "/cybersecurity-small-business",
      label: "Cybersecurity for small business",
      description: "Monitoring, multi-factor authentication and staff training so it does not happen again.",
    },
    {
      href: "/it-risk-assessment",
      label: "IT risk assessment",
      description: "Find the other gaps before an attacker does.",
    },
    {
      href: "/penetration-testing",
      label: "Penetration testing",
      description: "Test your defenses under a signed scope.",
    },
  ],
  disclaimer:
    "We are not a law firm and do not give legal advice. If client or patient records were exposed, talk to your attorney about any notice you may have to give.",
  faqHeading: "Hacked email and wire fraud: common questions",
  faqs: [
    {
      question: "What is business email compromise?",
      answer:
        "Business email compromise, or BEC, is when a scammer gets into or imitates a business email account and uses it to redirect payments, usually by sending new bank details for a real invoice.",
    },
    {
      question: "Should I call the bank or the police first?",
      answer:
        "The bank. The sooner they know, the better the chance they can stop or recall the transfer. Then file a report at ic3.gov and with your local police.",
    },
    {
      question: "Can the money be recovered?",
      answer:
        "Sometimes, if the bank acts quickly. Nobody can promise it, which is why the call to your bank comes before anything else.",
    },
    {
      question: "What is a business forensic audit?",
      answer:
        "It is a careful review of the hacked account and the devices involved to work out exactly what happened: how the attacker got in, what they saw and changed, and what else is at risk. It is the basis for closing the gaps and for the reports you file.",
    },
    {
      question: "How do we stop it from happening again?",
      answer:
        "Turn on multi-factor authentication everywhere, confirm any change to payment details by phone using a number you already have on file, and train staff to spot the warning signs. We set all of that up as part of our cybersecurity service.",
    },
  ],
  ctaHeading: "Something feels off right now?",
  ctaSubtitle:
    "Call us. We will tell you what to do next and start tracing what happened.",
  schema: {
    name: "Business email compromise response and forensic audit",
    serviceType: "Digital forensic audit and incident response",
    description:
      "Help for businesses whose email was hacked or who paid a fake invoice: a forensic audit of the account, closing the gaps the attacker used, and help filing reports with the FBI's IC3 and the police.",
  },
};

export const businessProcessAudit: KeywordPage = {
  path: "/business-process-audit",
  label: "Business process audit",
  title: "Business process audit, automation",
  description:
    "Business process audits for practices and small businesses near Sarasota: software and subscription costs, wasted steps, and workflow automation.",
  keywords: [
    "business process audit",
    "ai automation for small businesses",
    "small business automation consultant",
    "workflow automation",
    "business efficiency consultant",
    "cost reduction",
  ],
  kicker: "Business process audit",
  h1: "Business process audit: find where time and money leak out",
  intro: `Red Rose Technologies runs business process audits for practices and small businesses in ${AREA}. We find where your team is losing time and money first, before any talk of technology. Then we streamline the workflow around what you actually do, automate the parts that should be automated and leave alone the parts that should not. The aim is to give your team back time and take cost out so the business runs leaner.`,
  lists: [
    {
      heading: "What we look at",
      items: [
        "Software and subscriptions you pay for every month, and who still uses them",
        "The same information typed into two or three systems",
        "Manual steps that automation could handle",
        "Phone, payroll and practice software that fights your team",
        "Old hardware slowing everyone down",
      ],
    },
    {
      heading: "How we work",
      ordered: true,
      items: [
        "Find where the business is losing time and money: operational waste first",
        "Streamline the workflow around what your team actually does",
        "Automate the parts that should be automated, and leave alone the parts that should not",
        "Build all of it around how your business runs",
      ],
    },
    {
      heading: "Lean and agile, in plain words",
      items: [
        "Lean means cutting the steps that add nothing for your patients or clients",
        "Agile means changing one piece at a time and checking it works before the next, instead of one big switch",
        "There is no one size fits all. The work is shaped to your business, not sold as a standard package",
      ],
    },
  ],
  quote: {
    text: GANGI_QUOTE,
    cite: "Dr. Yudancy Gangi, DMD",
    note: "This is what one dental client reported after that work. It is not a figure Red Rose Technologies promises to any other business.",
  },
  related: [
    {
      href: "/ai-clinics",
      label: "AI and Automation Clinics",
      description: "Three live sessions where your team builds real automations.",
    },
    {
      href: "/ai-consultant/lakewood-ranch",
      label: "AI consultant in Lakewood Ranch",
      description: "Where AI fits in a practice, and where it does not.",
    },
    {
      href: "/resources/ai-automations-dental",
      label: "AI automations for dental offices",
      description: "Ideas you can read before you talk to anyone.",
    },
  ],
  faqHeading: "Business process audits: common questions",
  faqs: [
    {
      question: "What is a business process audit?",
      answer:
        "It is a review of how work actually gets done in your business: the steps, the software, the subscriptions and the handoffs. The goal is to find where time and money are being lost, then fix the process before adding any technology.",
    },
    {
      question: "Will this save us money?",
      answer:
        "That is the aim, and we cannot promise a number. We do not know your figures until we look. One dental client reported their own savings after this kind of work, and it is quoted on this page with their name on it.",
    },
    {
      question: "Do we have to buy new software?",
      answer:
        "Not necessarily. We start with how your business runs and what you already pay for. Sometimes the answer is to cancel or combine tools, and sometimes it is to automate what you have.",
    },
    {
      question: "What is AI automation for a small business?",
      answer:
        "It means letting software handle repetitive work such as reminders, intake forms, follow-ups and data entry, so your team spends that time on clients or patients. Patient information should never go into consumer AI tools, so we set it up with tools that fit your rules.",
    },
    {
      question: "Do you only work with dental practices?",
      answer:
        "No. We work with dental practices, healthcare, law firms, nonprofits and local businesses.",
    },
  ],
  ctaHeading: "Find out where the time goes",
  ctaSubtitle:
    "Start with a complimentary review call about how your business runs today.",
  schema: {
    name: "Business process audit and workflow automation",
    serviceType: "Business process audit, operational waste review and workflow automation",
    description:
      "Business process audits for practices and small businesses: software and subscription review, operational waste, lean process improvement and workflow automation.",
  },
};

export const computerRepair: KeywordPage = {
  path: "/computer-repair",
  label: "Computer repair",
  title: "Computer repair Sarasota, Bradenton",
  description:
    "Computer repair for businesses and practices in Sarasota, Bradenton and Lakewood Ranch: laptop and desktop repair, virus removal and upgrades.",
  keywords: [
    "computer repair sarasota",
    "computer repair bradenton",
    "computer repair lakewood ranch",
    "computer repair near me",
    "laptop repair near me",
    "virus removal",
    "laptop repair",
  ],
  kicker: "Computer repair",
  h1: "Computer repair for businesses in Bradenton, Lakewood Ranch and Sarasota",
  intro: `Red Rose Technologies repairs computers for practices, offices and small businesses in ${AREA}: slow or crashing PCs, laptop and desktop repair, virus and malware removal, hardware upgrades and replacement, and Windows 11 upgrades with a hardware compatibility check. We fix the problem and look for why it happened, so it does not come back next week.`,
  lists: [
    {
      heading: "What we fix",
      items: [
        "Slow, freezing or crashing computers",
        "Laptop and desktop repair",
        "Virus and malware removal",
        "Hardware upgrades and replacement",
        "Windows 11 upgrades with a hardware compatibility check",
        "Printers, Wi-Fi and network problems that stop the office",
      ],
    },
    {
      heading: "Why a business repair is different",
      items: [
        "We check that your backups are current before we touch a machine",
        "After a virus, we check how it got in and whether passwords or email were exposed",
        "We tell you honestly when a repair is not worth it and replacing makes more sense",
      ],
    },
  ],
  related: [
    {
      href: "/managed-it",
      label: "Managed IT and security",
      description: "Stop paying for the same fix twice. Monitoring and patching catch problems early.",
    },
    {
      href: "/managed-it/bradenton",
      label: "IT support in Bradenton",
      description: "Managed IT for Bradenton offices and practices.",
    },
    {
      href: "/managed-it/lakewood-ranch",
      label: "IT support in Lakewood Ranch",
      description: "Managed IT for Lakewood Ranch offices and practices.",
    },
    {
      href: "/email-hacked-forensic-audit",
      label: "Hacked, not just broken?",
      description: "What to do in the first hour if email or payments were involved.",
    },
  ],
  faqHeading: "Computer repair: common questions",
  faqs: [
    {
      question: "Should I repair this computer or replace it?",
      answer:
        "It depends on its age, what is wrong and whether it can run Windows 11. We check that first and tell you honestly which one makes sense.",
    },
    {
      question: "Can you remove a virus?",
      answer:
        "Yes. We remove viruses and malware, then check how it got in and whether any passwords or email accounts were exposed, so the cleanup actually holds.",
    },
    {
      question: "Will I lose my files?",
      answer:
        "We check your backups before any repair. If you do not have a working backup, we tell you before we start so you can decide what to do.",
    },
    {
      question: "How much does a repair cost?",
      answer:
        "It depends on the machine and the problem. Call us and we will talk it through before any work starts.",
    },
    {
      question: "Do you offer ongoing support too?",
      answer:
        "Yes. Our managed IT plans include 24/7 network monitoring, patching and backup, with no contracts and no hidden fees.",
    },
  ],
  ctaHeading: "Computer acting up?",
  ctaSubtitle: "Call us and tell us what is going on. We will tell you honestly what it needs.",
  schema: {
    name: "Computer repair",
    serviceType: "Computer repair, virus removal and hardware upgrades",
    description:
      "Computer repair for businesses and practices: laptop and desktop repair, virus and malware removal, hardware upgrades and replacement, and Windows 11 upgrades.",
  },
};

/*
 * Sources for the facts on /ftc-safeguards-rule-wisp:
 * - IRS IR-2026-92 (Aug 18, 2026): federal law requires tax and accounting
 *   professionals to create and maintain a Written Information Security Plan.
 *   https://www.irs.gov/newsroom/irs-security-summit-remind-tax-pros-they-need-a-written-information-security-plan-to-protect-client-data
 * - IRS Publication 5708 (Rev. 8-2024): tax and accounting professionals are
 *   financial institutions under the GLBA and the Safeguards Rule, regardless
 *   of size; lists the qualified individual, risk assessment, MFA, service
 *   provider oversight and 30-day FTC notice. https://www.irs.gov/pub/irs-pdf/p5708.pdf
 * - 16 CFR 314.4(j): notify the FTC no later than 30 days after discovery of a
 *   notification event involving at least 500 consumers. In effect since
 *   May 2024 (FTC, May 14, 2024). It is not a new deadline.
 *   https://www.ecfr.gov/current/title-16/chapter-I/subchapter-C/part-314
 * - 16 CFR 314.6: firms holding information on fewer than 5,000 consumers are
 *   exempt from some, not all, of the requirements.
 */
export const ftcSafeguardsWisp: KeywordPage = {
  path: "/ftc-safeguards-rule-wisp",
  label: "WISP and FTC Safeguards Rule",
  title: "WISP and FTC Safeguards Rule help",
  description:
    "Written Information Security Plan (WISP) and FTC Safeguards Rule help for tax preparers, CPAs and financial offices in Sarasota and Tampa Bay.",
  keywords: [
    "wisp for tax preparers",
    "ftc safeguards rule for tax preparers",
    "written information security plan irs",
  ],
  kicker: "Tax and financial offices",
  h1: "WISP and FTC Safeguards Rule help for tax preparers and financial offices",
  intro: `The IRS says federal law requires tax and accounting professionals to create and maintain a Written Information Security Plan, or WISP. The FTC Safeguards Rule sets what that security program must include. Red Rose Technologies builds the WISP with you on IRS Publication 5708, runs a Safeguards Rule gap assessment with a documented fix list, and puts the security controls behind the plan in place for firms in ${AREA}.`,
  lists: [
    {
      heading: "What the Safeguards Rule asks for",
      items: [
        "A qualified individual in charge of your security program",
        "A risk assessment of where client information could be exposed",
        "Safeguards such as multi-factor authentication and encryption",
        "Security training for your staff",
        "Oversight of service providers that handle client information",
        "A written incident response plan",
        "Notice to the FTC within 30 days of discovering a breach involving 500 or more consumers, a requirement in effect since May 2024",
      ],
    },
    {
      heading: "What we do",
      items: [
        "Write your WISP with you, built on IRS Publication 5708",
        "FTC Safeguards Rule gap assessment with a documented fix list",
        "Phishing-resistant multi-factor authentication, encrypted email and secure client file exchange",
        "24/7 endpoint monitoring and tested, encrypted backups",
        "Staff training on wire fraud and business email compromise",
        "Keep the plan and the controls current as your office changes",
      ],
    },
  ],
  related: [
    {
      href: "/it-risk-assessment",
      label: "IT risk assessment",
      description: "The risk assessment your WISP is built on.",
    },
    {
      href: "/email-hacked-forensic-audit",
      label: "Wire fraud and hacked email",
      description: "What to do if a payment or client email was compromised.",
    },
    {
      href: "/industries",
      label: "Financial services",
      description: "How we work with tax, accounting and financial offices.",
    },
  ],
  disclaimer:
    "This page is a plain-language summary, not legal advice. Your attorney or compliance counsel signs off on the legal side.",
  faqHeading: "WISP and the Safeguards Rule: common questions",
  faqs: [
    {
      question: "Does a small tax office really need a WISP?",
      answer:
        "Yes. Under the Gramm-Leach-Bliley Act and the FTC Safeguards Rule, tax and accounting professionals are treated as financial institutions regardless of size, and the IRS says federal law requires them to keep a Written Information Security Plan.",
    },
    {
      question: "What goes into a WISP?",
      answer:
        "Who is in charge of security, what client information you hold and where, the risks to it, the safeguards you use such as multi-factor authentication and encryption, staff training, how you oversee vendors, and what you do if something goes wrong.",
    },
    {
      question: "When do we have to tell the FTC about a breach?",
      answer:
        "If a breach involves the unencrypted information of 500 or more consumers, the Safeguards Rule requires notice to the FTC as soon as possible and no later than 30 days after discovery. That rule has been in effect since May 2024.",
    },
    {
      question: "Are very small firms exempt?",
      answer:
        "Firms that hold information on fewer than 5,000 consumers are exempt from a few of the requirements, but not from having a written security program.",
    },
    {
      question: "Can we just use a template?",
      answer:
        "The IRS guide, Publication 5708, is a good start. The plan still has to match how your office actually works, and the security controls it describes have to be in place.",
    },
  ],
  ctaHeading: "Get your WISP ready before the busy season",
  ctaSubtitle:
    "Start with a complimentary review call. We will tell you where your office stands and what to do first.",
  schema: {
    name: "WISP and FTC Safeguards Rule compliance",
    serviceType: "Written Information Security Plan and FTC Safeguards Rule compliance",
    description:
      "Written Information Security Plans built on IRS Publication 5708, FTC Safeguards Rule gap assessments and the security controls behind them for tax preparers, CPAs and financial offices.",
  },
};

/*
 * Sources for the facts on /hipaa-compliance (checked 2026-12-13):
 * - 45 CFR 164.308(a)(1)(ii)(A) and (B): risk analysis ("an accurate and
 *   thorough assessment of the potential risks and vulnerabilities" to
 *   electronic protected health information) and risk management are required
 *   implementation specifications for covered entities and business associates.
 *   https://www.ecfr.gov/current/title-45/subtitle-A/subchapter-C/part-164/subpart-C/section-164.308
 * - 164.308(a)(5): security awareness and training for the workforce.
 * - 164.308(a)(7): contingency plan, including a data backup plan and a
 *   disaster recovery plan.
 * - 164.312: technical safeguards (access control, audit controls, integrity,
 *   person or entity authentication, transmission security).
 * - 164.308(b) and 164.502(e): business associate agreements.
 * - 164.316(b): written policies and documentation, kept for six years and
 *   reviewed periodically. 164.306(e): security measures reviewed and modified
 *   as needed.
 * - HHS Office for Civil Rights: risk analysis failures are a stated focus of
 *   its enforcement (Risk Analysis Initiative, announced 2024).
 *   https://www.hhs.gov/hipaa/for-professionals/compliance-enforcement/index.html
 * - HHS Security Risk Assessment Tool (ONC and OCR), built for small and
 *   medium-sized practices. https://www.healthit.gov/topic/privacy-security-and-hipaa/security-risk-assessment-tool
 * Red Rose claims are limited to lib/red-rose-knowledge.ts: HIPAA compliance
 * service (security assessments, policies, ongoing compliance), the Full HIPAA
 * security assessment package priced after a complimentary review, a BAA with
 * every managed service client, the HIPAA Security Specialist credential,
 * human-verified findings, and the AI use policy. Never promise an outcome.
 */
export const hipaaCompliance: KeywordPage = {
  path: "/hipaa-compliance",
  label: "HIPAA compliance",
  title: "HIPAA compliance, risk assessment",
  description:
    "HIPAA security risk assessments, written policies and ongoing compliance support for medical and dental practices in Sarasota, Bradenton and Tampa Bay.",
  keywords: [
    "hipaa compliance",
    "hipaa risk assessment",
    "hipaa compliance consultant",
    "hipaa it compliance",
    "hipaa security risk assessment",
  ],
  kicker: "HIPAA compliance",
  h1: "HIPAA compliance and security risk assessments for medical and dental practices",
  intro: `The HIPAA Security Rule requires every practice that handles electronic patient information, and every business associate that touches it, to run an accurate and thorough risk analysis and then manage the risks it finds. Red Rose Technologies runs that HIPAA security risk assessment for medical, dental and occupational health practices in ${AREA}, writes the policies with you and keeps the safeguards current. Our founder holds the HIPAA Security Specialist credential.`,
  lists: [
    {
      heading: "What the HIPAA Security Rule asks for",
      items: [
        "A risk analysis of where electronic patient information lives and what could expose it",
        "A risk management plan that brings those risks down to a reasonable level",
        "Technical safeguards such as access controls, audit logs and secure transmission",
        "Security awareness training for your staff",
        "A contingency plan with data backup and disaster recovery",
        "A business associate agreement with every vendor that handles patient information",
        "Written policies and records of your security work, kept for six years and reviewed periodically",
      ],
    },
    {
      heading: "What we do",
      items: [
        "A full HIPAA security risk assessment, with every finding verified by a person",
        "A prioritized findings report and a fix plan in plain English",
        "Security policies and procedures written with you, to match how your practice actually works",
        "A business associate agreement with every managed service client",
        "24/7 monitoring, patching and backup behind the policies",
        "A written AI use policy, so patient information stays out of consumer AI tools",
        "A re-scan after the fixes, then ongoing compliance support as your practice changes",
      ],
    },
    {
      heading: "How it works",
      ordered: true,
      items: [
        "A complimentary review call about your practice and what worries you",
        "A written scope, so you know exactly what is covered",
        "The assessment: your systems, devices, vendors and practice software",
        "Your findings report, fix plan and policies, walked through with you",
        "A re-scan once the fixes are in, then ongoing support",
      ],
    },
  ],
  related: [
    {
      href: "/dental",
      label: "Dental practices",
      description: "IT and security built around Dentrix, Eaglesoft, Open Dental and Curve Dental.",
    },
    {
      href: "/it-risk-assessment",
      label: "IT risk assessment",
      description: "The same kind of assessment for offices outside healthcare.",
    },
    {
      href: "/complimentary-security-check",
      label: "Complimentary Practice Security Check",
      description: "A first look at your website, email spoofing protection and staff use of AI.",
    },
  ],
  disclaimer:
    "This page is a plain-language summary, not legal advice. No vendor can certify a practice as HIPAA compliant; your attorney or compliance counsel signs off on the legal side.",
  faqHeading: "HIPAA compliance: common questions",
  faqs: [
    {
      question: "Is a HIPAA risk assessment required?",
      answer:
        "Yes. The HIPAA Security Rule lists risk analysis and risk management as required for every covered practice and business associate, and the HHS Office for Civil Rights has made missing risk analyses a focus of its enforcement.",
    },
    {
      question: "How often should we do one?",
      answer:
        "HIPAA does not set a fixed schedule. The Security Rule says to review your safeguards as needed and your written policies periodically, so a yearly assessment, plus one after a big change such as new practice software, a new office or a move to the cloud, is a sensible rhythm.",
    },
    {
      question: "Can we use the HHS Security Risk Assessment Tool ourselves?",
      answer:
        "Yes, and it is a good place for a small practice to start. The tool asks the right questions; the work is in answering them accurately for your own systems and then fixing what it turns up.",
    },
    {
      question: "Will you sign a business associate agreement?",
      answer:
        "Yes. Any vendor with access to electronic patient information must sign one, and we sign a business associate agreement with every managed service client.",
    },
    {
      question: "Do you need to see patient records?",
      answer:
        "No. We review systems, settings, devices and vendors, not patient charts. Patient records are never sent to AI models, and every finding is verified by a person.",
    },
    {
      question: "Can you make us HIPAA compliant?",
      answer:
        "No vendor can certify that. HIPAA compliance is an ongoing program your practice runs. We do the assessment, write the policies with you, put the safeguards in place and keep them current, so you can show the work if anyone asks.",
    },
    {
      question: "How much does a HIPAA risk assessment cost?",
      answer: PRICING_ANSWER,
    },
  ],
  ctaHeading: "Know where your practice stands on HIPAA",
  ctaSubtitle:
    "Start with a complimentary review call. We will tell you where your practice stands and what to do first.",
  schema: {
    name: "HIPAA compliance and security risk assessment",
    serviceType: "HIPAA security risk assessment and compliance",
    description:
      "HIPAA security risk assessments, fix plans, written security policies and ongoing compliance support for medical, dental and occupational health practices.",
  },
};

export const KEYWORD_PAGES: KeywordPage[] = [
  itRiskAssessment,
  cybersecuritySmallBusiness,
  emailHackedForensicAudit,
  businessProcessAudit,
  computerRepair,
  ftcSafeguardsWisp,
  hipaaCompliance,
];
