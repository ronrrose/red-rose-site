import type { KeywordPage } from "@/lib/keyword-pages";

/**
 * Referral program, approved by Ron on 2026-12-12 (option D).
 *
 * - A referrer who is a current managed IT client earns one month of service
 *   credit.
 * - A referrer who is not a client earns a $250 gift card or a $250 donation
 *   to a local cause they choose.
 * - The referred business gets a complimentary IT and security checkup plus
 *   10% off its first month of managed IT.
 * - A reward is earned only when the referred business becomes a paying
 *   managed IT client (first invoice paid). One reward per referred business.
 *   Rewards go to the referrer or the referring business, never to staff of
 *   the referred practice.
 * - Reviews are never rewarded and are not part of this program (Google does
 *   not allow incentives for reviews).
 *
 * Offers are "complimentary"; the word "free" is never used. No em dashes.
 */
export const REFERRAL_BOOKING_URL = "https://ro.am/ronrose/meeting";

export const referralPage: KeywordPage = {
  path: "/referrals",
  label: "Referral program",
  title: "Referral program",
  description:
    "Refer a practice or small business to Red Rose Technologies. You earn a reward when they become a managed IT client, and they get a complimentary checkup.",
  keywords: ["it referral program", "msp referral program", "refer a business"],
  kicker: "Referral program",
  h1: "Know a practice or business that needs better IT? Introduce us.",
  intro:
    "When a business you refer becomes a Red Rose Technologies managed IT client, you earn a reward. Current clients earn one month of service credit. Everyone else earns a $250 gift card or a $250 donation to a local cause of their choice. The business you refer gets a complimentary IT and security checkup and 10% off their first month of managed IT.",
  lists: [
    {
      heading: "How it works",
      ordered: true,
      items: [
        "Tell the business about us, or introduce us by email.",
        "They call (941) 206-4709 or book a call online and mention who referred them.",
        "We run their complimentary IT and security checkup and give them a plain-English list of what to fix first.",
        "If they become a managed IT client, you earn your reward once their first invoice is paid.",
      ],
    },
    {
      heading: "Your reward",
      items: [
        "Current managed IT clients: one month of service credit",
        "Not a client yet: a $250 gift card, or a $250 donation to a local cause you choose",
        "The business you refer: a complimentary IT and security checkup and 10% off their first month of managed IT",
      ],
    },
    {
      heading: "The fine print",
      items: [
        "One reward per referred business",
        "The reward is earned when the referred business becomes a paying managed IT client and their first invoice is paid",
        "Rewards go to the referrer or the referring business, not to staff at the business being referred",
        "Reviews are separate: we never reward reviews, and a review is never required",
        "Terms may change. Rewards earned before a change are honored",
      ],
    },
  ],
  related: [
    {
      href: "/managed-it",
      label: "Managed IT and security",
      description: "What the business you refer gets as a managed IT client.",
    },
    {
      href: "/industries",
      label: "Industries we serve",
      description: "Medical and dental practices, law firms, financial offices and more.",
    },
    {
      href: "/about",
      label: "About Red Rose Technologies",
      description: "Who you are introducing them to.",
    },
  ],
  faqHeading: "Referral program: common questions",
  faqs: [
    {
      question: "Who can refer a business?",
      answer:
        "Anyone. Current managed IT clients earn one month of service credit. If you are not a client, you earn a $250 gift card or a $250 donation to a local cause you choose.",
    },
    {
      question: "When is the reward paid?",
      answer:
        "Once the business you referred becomes a paying managed IT client and their first invoice is paid.",
    },
    {
      question: "How do I refer someone?",
      answer:
        "Have them call (941) 206-4709 or book a call at ro.am/ronrose/meeting and mention your name. You can also introduce us by email.",
    },
    {
      question: "Is there a limit?",
      answer:
        "One reward per referred business. There is no limit on how many different businesses you can refer.",
    },
    {
      question: "Do I have to leave a review to take part?",
      answer:
        "No. Reviews are completely separate from the referral program, and we never reward reviews.",
    },
  ],
  ctaHeading: "Ready to introduce someone?",
  ctaSubtitle:
    "Call (941) 206-4709 or book a call, and tell us who you are referring. They get a complimentary IT and security checkup.",
  schema: {
    name: "Referral program",
    serviceType: "Customer referral program for managed IT services",
    description:
      "Referral rewards for introducing a practice or small business that becomes a Red Rose Technologies managed IT client.",
  },
};
