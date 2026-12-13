export { type Locale, locales, defaultLocale } from "@/i18n/config";
import type { Locale } from "@/i18n/config";

// Keyed by string, not Locale: the site is English-only for now and these
// entries are kept for when a translated locale returns.
export const localeNames: Record<string, string> = {
  en: "English",
  es: "Espa\u00f1ol",
  pt: "Portugu\u00eas",
  fr: "Fran\u00e7ais",
};

export const translations: Record<string, Record<string, string>> = {
  en: {
    "nav.home": "Home",
    "nav.aiClinics": "AI Clinics",
    "nav.managedIt": "Managed IT",
    "nav.industries": "Industries",
    "nav.about": "About",
    "nav.resources": "Resources",
    "nav.contact": "Contact",
    "nav.getAssessment": "Get Assessment",
    "nav.getFreeAssessment": "Get Complimentary Assessment",
  },
  es: {
    "nav.home": "Inicio",
    "nav.aiClinics": "Cl\u00ednicas de IA",
    "nav.managedIt": "TI Gestionada",
    "nav.industries": "Industrias",
    "nav.about": "Nosotros",
    "nav.resources": "Recursos",
    "nav.contact": "Contacto",
    "nav.getAssessment": "Evaluaci\u00f3n",
    "nav.getFreeAssessment": "Evaluaci\u00f3n de Cortes\u00eda",
  },
  pt: {
    "nav.home": "In\u00edcio",
    "nav.aiClinics": "Cl\u00ednicas de IA",
    "nav.managedIt": "TI Gerenciada",
    "nav.industries": "Ind\u00fastrias",
    "nav.about": "Sobre N\u00f3s",
    "nav.resources": "Recursos",
    "nav.contact": "Contato",
    "nav.getAssessment": "Avalia\u00e7\u00e3o",
    "nav.getFreeAssessment": "Avalia\u00e7\u00e3o de Cortesia",
  },
  fr: {
    "nav.home": "Accueil",
    "nav.aiClinics": "Cliniques IA",
    "nav.managedIt": "TI G\u00e9r\u00e9e",
    "nav.industries": "Industries",
    "nav.about": "\u00c0 Propos",
    "nav.resources": "Ressources",
    "nav.contact": "Contact",
    "nav.getAssessment": "\u00c9valuation",
    "nav.getFreeAssessment": "\u00c9valuation Offerte",
  },
};
