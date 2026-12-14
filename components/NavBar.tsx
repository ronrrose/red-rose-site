"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { Menu, X } from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";
import { PHONE_DISPLAY, PHONE_HREF } from "@/lib/site-config";

const navLinks = [
  { href: "/", key: "home" },
  { href: "/ai-clinics", key: "aiClinics" },
  { href: "/managed-it", key: "managedIt" },
  { href: "/security-reviews", key: "security" },
  { href: "/industries", key: "industries" },
  { href: "/about", key: "about" },
  { href: "/resources", key: "resources" },
  { href: "/contact", key: "contact" },
] as const;

export default function NavBar() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const t = useTranslations("Nav");

  const closeMenu = useCallback(() => setOpen(false), []);
  const toggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      // Escape closes the menu and puts focus back on its button (WCAG 2.4.3)
      if (e.key === "Escape") { closeMenu(); toggleRef.current?.focus(); }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, closeMenu]);

  return (
    <nav
      className="fixed top-0 w-full z-50 border-b border-line/50 nav-backdrop"
      aria-label="Main navigation"
    >
      <div className="container-site flex items-center justify-between gap-6 h-20">
        {/* Logo */}
        {/* Cropped mark plus a real-text wordmark: the old 48px square was
            mostly transparent padding, so the rose rendered about 30px tall
            and the grey "RED ROSE" lettering was unreadable on white. */}
        <Link href="/" className="flex shrink-0 items-center gap-3">
          {/* Pre-sized mark, the same files as the redesigned header: 52px
              tall with exact 2x and 3x versions, so the browser never shrinks
              a 384px image by seven times and "RED ROSE" stays sharp. */}
          {/* eslint-disable-next-line @next/next/no-img-element -- exact-size srcset; the optimizer would resample it */}
          <img
            src="/img/logo-mark-h52.png"
            srcSet="/img/logo-mark-h52.png 1x, /img/logo-mark-h104.png 2x, /img/logo-mark-h156.png 3x"
            alt=""
            width={46}
            height={52}
            className="h-[52px] w-auto"
          />
          {/* Screen-reader only between lg and xl (the menu needs the room), so
              the link keeps "Red Rose Technologies" as its name at every width. */}
          <span className="flex flex-col leading-none lg:sr-only xl:not-sr-only">
            <span className="text-lg font-extrabold tracking-tight text-ink sm:text-xl">Red Rose</span>{" "}
            <span className="mt-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-secondary">Technologies</span>
          </span>
        </Link>

        {/* Desktop Links */}
        {/* Seven links: the logo is the way home here, as in the redesigned
            header (the phone menu keeps Home). With "Book a complimentary IT
            checkup" (262px) and the phone number, eight links at gap-7 ran
            55px past the row at 1280 and up and "Contact" touched the number;
            seven at gap-5 leave the gap-6 between the groups. gap-4 (and the
            CTA's lg:px-4 below) keeps the header inside 1024, where the
            wordmark is screen-reader only. */}
        <div className="hidden lg:flex items-center gap-4 xl:gap-5">
          {navLinks.filter((l) => l.href !== "/").map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={pathname === l.href ? "page" : undefined}
              className={`whitespace-nowrap text-sm font-medium transition-colors ${
                pathname === l.href
                  ? "text-accent"
                  : "text-faded hover:text-ink"
              }`}
            >
              {t(l.key)}
            </Link>
          ))}
        </div>

        {/* Desktop CTA + Toggle */}
        <div className="hidden lg:flex items-center gap-3">
          <a
            href={PHONE_HREF}
            className="hidden xl:inline text-sm text-faded font-medium border-r border-line pr-3 whitespace-nowrap hover:text-accent transition-colors"
          >
            {PHONE_DISPLAY}
          </a>
          <ThemeToggle />
          <Link
            href="/contact"
            className="px-4 xl:px-5 py-2.5 rounded-lg bg-brand-700 hover:bg-brand-800 text-white text-sm font-semibold whitespace-nowrap transition-all shadow-lg shadow-brand-700/20"
          >
            {t("getAssessment")}
          </Link>
        </div>

        {/* Mobile toggle */}
        <div className="flex items-center gap-2 lg:hidden">
          <ThemeToggle />
          <button
            ref={toggleRef}
            onClick={() => setOpen(!open)}
            className="p-2 text-faded hover:text-ink"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-menu"
          >
            {open ? <X className="w-6 h-6" aria-hidden="true" /> : <Menu className="w-6 h-6" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {open && (
        <div
          id="mobile-menu"
          role="region"
          aria-label="Mobile navigation"
          className="lg:hidden border-t border-line pb-6 nav-backdrop"
        >
          <div className="container-site flex flex-col gap-1 pt-4">
            {navLinks.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={closeMenu}
                aria-current={pathname === l.href ? "page" : undefined}
                className={`px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                  pathname === l.href
                    ? "text-accent bg-[var(--accent-bg)]"
                    : "text-faded hover:text-ink hover:bg-raised/50"
                }`}
              >
                {t(l.key)}
              </Link>
            ))}
            <Link
              href="/contact"
              onClick={closeMenu}
              className="mt-4 px-5 py-3 rounded-lg bg-brand-700 text-center text-white text-sm font-semibold"
            >
              {t("getFreeAssessment")}
            </Link>
          </div>
        </div>
      )}
    </nav>
  );
}
