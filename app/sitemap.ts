import type { MetadataRoute } from "next";
import { cities } from "@/lib/city-data";
import { SITE_URL } from "@/lib/site-config";
import { KEYWORD_PAGES } from "@/lib/keyword-pages";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = SITE_URL;

  const staticPages: MetadataRoute.Sitemap = [
    { url: base, lastModified: new Date(), changeFrequency: "weekly", priority: 1 },
    { url: `${base}/ai-clinics`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/managed-it`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/studio`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.8 },
    { url: `${base}/penetration-testing`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.8 },
    { url: `${base}/complimentary-security-check`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.9 },
    { url: `${base}/website-check`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.9 },
    { url: `${base}/security-reviews`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.9 },
    { url: `${base}/dental`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.9 },
    { url: `${base}/ai-consultant/lakewood-ranch`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.9 },
    { url: `${base}/dental-it/lakewood-ranch`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.9 },
    { url: `${base}/industries`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.8 },
    { url: `${base}/work`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/about`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/contact`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.8 },
    { url: `${base}/resources`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/resources/ai-automations-dental`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/resources/smb-cybersecurity-checklist`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/privacy`, lastModified: new Date(), changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/terms`, lastModified: new Date(), changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/accessibility`, lastModified: new Date(), changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/referrals`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/brand`, lastModified: new Date(), changeFrequency: "yearly", priority: 0.3 },
  ];

  const cityPages: MetadataRoute.Sitemap = cities.map((city) => ({
    url: `${base}/managed-it/${city.slug}`,
    lastModified: new Date(),
    changeFrequency: "monthly",
    priority: 0.8,
  }));

  const keywordPages: MetadataRoute.Sitemap = KEYWORD_PAGES.map((page) => ({
    url: `${base}${page.path}`,
    lastModified: new Date(),
    changeFrequency: "monthly",
    priority: 0.8,
  }));

  return [...staticPages, ...cityPages, ...keywordPages];
}

