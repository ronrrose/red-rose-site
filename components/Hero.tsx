import { ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { ArrowRight } from "lucide-react";
import DotPattern from "@/components/magicui/dot-pattern";
import { cn } from "@/lib/utils";

interface HeroProps {
  badge?: string;
  title: ReactNode;
  subtitle: string;
  primaryCta?: { label: string; href: string };
  secondaryCta?: { label: string; href: string };
  trustItems?: string[];
}

/**
 * The hero has no entry animation, deliberately.
 *
 * It was animated twice before and failed both ways in production. With
 * framer-motion the opening state (opacity 0) was server-rendered and only
 * cleared once React hydrated, so a hydration failure left the headline
 * invisible. With a CSS keyframe the headline still sat at the 0% frame on
 * the live site: something on the page keeps restarting the animation, and
 * the root cause is not yet identified (this site also throws React #418 and
 * #422 on the live domain while being clean in dev).
 *
 * Until that is understood, the headline is plain static markup. It cannot be
 * hidden by animation state, hydration, or JavaScript failing to run. The
 * decorative dot field stays because it is inert.
 */
export default function Hero({
  badge,
  title,
  subtitle,
  primaryCta,
  secondaryCta,
  trustItems,
}: HeroProps) {
  return (
    <section className="relative pt-32 pb-20 md:pt-44 md:pb-32 overflow-hidden">
      {/* Static dot field under the brand glow. Both are inert. */}
      <DotPattern
        className={cn(
          "fill-ink/[0.05]",
          "[mask-image:radial-gradient(ellipse_70%_60%_at_50%_40%,white,transparent)]"
        )}
      />
      <div className="absolute inset-0 pointer-events-none hero-glow" />

      <div className="container-site relative z-10 text-center">
        {badge && (
          <div>
            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-line bg-panel text-accent text-sm font-semibold mb-8">
              <span className="w-2 h-2 rounded-full bg-accent animate-pulse-slow" />
              {badge}
            </span>
          </div>
        )}

        <h1
          className="text-4xl md:text-6xl lg:text-7xl font-extrabold tracking-tight text-ink leading-[1.08] mb-8"
        >
          {title}
        </h1>

        <p
          className="max-w-2xl mx-auto text-lg md:text-xl text-secondary leading-relaxed mb-10"
        >
          {subtitle}
        </p>

        {(primaryCta || secondaryCta) && (
          <div
            className="flex flex-col lg:flex-row items-center justify-center gap-4 mb-12"
          >
            {primaryCta && (
              <Link
                href={primaryCta.href}
                className="w-full sm:w-auto px-5 sm:px-8 py-4 bg-brand-700 hover:bg-brand-800 text-white rounded-xl font-semibold text-base sm:text-lg transition-all shadow-lg shadow-brand-700/20 flex items-center justify-center gap-2 group"
              >
                {primaryCta.label}
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Link>
            )}
            {secondaryCta && (
              <Link
                href={secondaryCta.href}
                className="w-full sm:w-auto px-5 sm:px-8 py-4 bg-transparent hover:bg-raised text-ink rounded-xl font-semibold text-base sm:text-lg transition-all border border-line"
              >
                {secondaryCta.label}
              </Link>
            )}
          </div>
        )}

        {trustItems && trustItems.length > 0 && (
          <div
            className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-sm text-faded font-medium"
          >
            {trustItems.map((item) => (
              // The dot sits on the first line, and a long item wraps under its own text,
              // so on a phone the dot never floats beside a centered two-line item.
              <span key={item} className="flex items-start gap-2 text-left">
                <span aria-hidden="true" className="mt-[0.5em] w-1.5 h-1.5 shrink-0 rounded-full bg-accent" />
                <span>{item}</span>
              </span>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
