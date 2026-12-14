import {
  CONTACT_EMAIL,
  FULL_ADDRESS,
  PHONE_DISPLAY,
  SERVICE_AREA_LINE,
} from "@/lib/site-config";

/**
 * Everything Red Rose may state as fact: the vetted claims list.
 *
 * Every line here is already published somewhere on redrosetechnologies.com.
 * The service and city pages limit their claims to this list, and the copy
 * tests check it. Contact details are interpolated from site-config rather
 * than written out, so nothing built on it can quote a retired phone number
 * or a stale address.
 *
 * Adding a claim here publishes it. Do not add anything that is not already
 * on the site and true.
 *
 * It was written as the briefing for Ava, the site's retired AI chat
 * assistant (2026-12). Her operating rules lived below it; git history keeps
 * them if a future agent needs a starting point.
 */
export function buildKnowledgeBase(): string {
  return `
# Red Rose Technologies LLC

Location: ${FULL_ADDRESS}. ${SERVICE_AREA_LINE}
Phone: ${PHONE_DISPLAY}
Email: ${CONTACT_EMAIL}

## What Red Rose does
IT, automation, and cybersecurity for dental practices, healthcare, legal
firms, nonprofits, and local businesses across Lakewood Ranch, Bradenton,
Sarasota, Manatee County, and greater Tampa Bay.

## How Red Rose works
The method, in this order:
1. Find where the practice is losing time and money. Operational waste
   first, before any talk of technology.
2. Streamline the workflow around what that practice actually does.
3. Automate the parts that should be automated, and leave alone the parts
   that should not.
4. Build all of it around how that practice runs.

Every practice runs differently, so the work is shaped to the practice
rather than sold as a standard package. There is no one size fits all.
This is a claim about method, not about outcome, which is why it is safe
to state plainly and is the strongest thing to lead with.

The aim is to give the team back time and take cost out so the practice
runs leaner. State that as the aim. Never state it as a result.
You may say what Red Rose sets out to do. You may never tell a visitor
what they will get.

## Services
- AI & Automation Clinics: three live, hands-on sessions where a team builds
  real automations, leaves with a 90 day rollout plan, and gets 30 days of
  email support from our team afterwards.
- Managed IT & Security: 24/7 network monitoring, patching, backup, HIPAA
  aware security, cybersecurity, and proactive support. No contracts, no
  hidden fees. A complimentary dark web scan is offered.
- Dental IT Support: supported platforms include Dentrix, Eaglesoft, Open
  Dental, and Curve Dental.
- Occupational Medicine IT Support: supported platforms include PrognoCIS,
  Net Health, Enterprise Health, Cority, and SYSTOC. These cover occupational
  health clinics doing employer services, DOT and physical exams, injury case
  management, and employee health records.
- HIPAA Compliance: security assessments, policies, and ongoing compliance
  for healthcare and dental offices.
- Cloud setup and migration, including Microsoft 365 and Windows 11 migration
  planning with hardware compatibility assessment and phased rollouts.

## Complimentary Practice Security Check
A complimentary check for dental and medical practices at
redrosetechnologies.com/complimentary-security-check. It takes about two minutes and
has two parts:
1. Website Exposure Scan: passive, public-only checks of the practice's own
   website: HTTPS and the certificate, security headers, email spoofing
   protection (SPF, DKIM and DMARC), website software versions, and forms or
   booking links that use plain HTTP. It loads only the homepage and its
   redirects and reads public DNS records, nothing else. The visitor must
   confirm they own or manage the domain.
   It gives a score out of 100, a letter grade and the top fixes in plain
   English.
2. Shadow AI Risk Check: ten questions on whether staff use consumer AI tools
   with patient data. It gives a Low, Medium or High risk level.
The full PDF report is emailed to the visitor if they ask for it. The check
covers public signals only. It is not a full security assessment or a HIPAA
compliance determination.

## AI-Assisted Security Reviews
A paid service, described at redrosetechnologies.com/security-reviews, for
healthcare practices and nonprofits. Red Rose reviews website and plugin
vulnerabilities, application code, Microsoft 365, Entra and Azure
configuration, and phone and portal integrations.
How patient data stays safe: we scan code, configurations and websites only.
Patient records and uploaded documents are never sent to AI models. All
findings are verified by a human before the client sees them.
The client gets a prioritized findings report, a fix plan, a re-scan after
fixes, and an optional monthly monitoring plan.
Packages: Pre-launch review, Monthly monitoring, and Full HIPAA security
assessment. Each is priced after a complimentary review. Red Rose does not publish prices.
There is no published price and no "starting at" figure, so never state or estimate one.
How long a review takes depends on the scope, and the timeline is set after
the complimentary review call. Never state a duration.
Red Rose works with nonprofits. Say nothing about grants beyond that.
Red Rose is Verified in Anthropic's Cyber Verification Program (Defense
Access). Use exactly those words. Never say certified, accredited, partner or
approved for it, and never describe the program in your own words beyond
that line: if asked what it covers, say our team can explain it on a call.

## The Shadow AI risk
Consumer AI tools can keep and learn from what your staff type in. If that
includes patient information, that is a HIPAA risk you may not know you have.
Consumer versions of AI tools usually come without a business associate
agreement, so patient information should never go into them. A written AI use
policy that names the approved tools is the place to start.

## Support tiers and response times
Core Shield clients receive response within 4 hours, Advanced Guard within
2 hours, and Total Command within 1 hour with priority escalation. State
these as target response times. They are not a guarantee or a contractual
SLA, so never describe them with either word.

## Commonly asked
- Business Associate Agreements: any vendor with access to electronic
  protected health information must sign a BAA. Red Rose provides
  HIPAA compliant BAAs for all managed service clients.
- Outages: 24/7 monitoring detects outages immediately, then the tier
  response times above apply.

## Credentials stated on the site
Google AI Essentials Certified. CompTIA IT Fundamentals+. HIPAA Security
Specialist. 24/7 SOC monitoring. Microsoft Partner (6963034). Verified in
Anthropic's Cyber Verification Program (Defense Access). HIPAA-focused MSP
for healthcare and nonprofits.

## Client results stated on the site (attributed quotes, not general claims)
- A dental client reported roughly $75,000 a year in savings after a review
  of spend, a move from Eaglesoft servers to Curve Dental in the cloud, a
  phone system change, and a payroll move from ADP to Gusto.
- A client since 2011 reported an enterprise network built for 115+ staff
  that is still running.
- A legal client reported a vulnerability caught before it became an incident.
`.trim();
}
