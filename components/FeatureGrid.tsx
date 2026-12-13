import { type LucideIcon } from "lucide-react";
import RuledList from "@/components/RuledList";

interface Feature {
  icon: LucideIcon;
  title: string;
  description: string;
}

interface FeatureGridProps {
  label: string;
  heading: string;
  subtitle?: string;
  items: Feature[];
  columns?: 2 | 3;
}

/**
 * Section heading on the left, a ruled list of line-icon items on the right.
 * Kept under its old name so existing pages need no change.
 */
export default function FeatureGrid({ label, heading, subtitle, items, columns = 3 }: FeatureGridProps) {
  return (
    <section className="section-padding border-t border-line">
      <div className="container-site grid gap-10 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] lg:gap-16">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <p className="mb-3 text-sm font-semibold uppercase tracking-wide text-accent">{label}</p>
          <h2 className="text-3xl font-bold text-ink md:text-4xl [text-wrap:balance]">{heading}</h2>
          {subtitle && <p className="mt-5 text-lg text-secondary [text-wrap:pretty]">{subtitle}</p>}
        </div>
        <RuledList
          items={items.map(({ icon, title, description }) => ({ icon, title, text: description }))}
          columns={columns === 3 ? 2 : 1}
        />
      </div>
    </section>
  );
}
