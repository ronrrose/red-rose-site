import type { LucideIcon } from "lucide-react";

export interface RuledItem {
  icon?: LucideIcon;
  title: string;
  text: string;
}

interface RuledListProps {
  items: readonly RuledItem[];
  /** Columns from md up. One column reads like an editorial list. */
  columns?: 1 | 2 | 3;
  /** Show 01, 02... in place of the icon, and render as an ordered list. */
  numbered?: boolean;
  /** Heading level for item titles, to keep the outline in order. */
  headingLevel?: "h3" | "h4";
  className?: string;
}

const COLS = { 1: "", 2: "md:grid-cols-2", 3: "md:grid-cols-2 lg:grid-cols-3" } as const;

/**
 * Hairline-ruled list: a line icon or a number beside each title, no tiles and
 * no boxed cards. Replaces the stock "icon in a pale square + title + blurb" grid.
 */
export default function RuledList({
  items,
  columns = 2,
  numbered = false,
  headingLevel = "h3",
  className = "",
}: RuledListProps) {
  const List = numbered ? "ol" : "ul";
  const Heading = headingLevel;
  return (
    <List className={`grid border-t border-line md:gap-x-12 ${COLS[columns]} ${className}`}>
      {items.map(({ icon: Icon, title, text }, i) => (
        <li key={title} className="flex gap-5 border-b border-line py-7">
          {numbered ? (
            <span className="w-8 shrink-0 pt-0.5 text-sm font-semibold tabular-nums text-accent" aria-hidden="true">
              {String(i + 1).padStart(2, "0")}
            </span>
          ) : Icon ? (
            <Icon className="mt-0.5 h-6 w-6 shrink-0 text-accent" strokeWidth={1.75} aria-hidden="true" />
          ) : null}
          <div>
            <Heading className="text-lg font-semibold text-ink [text-wrap:balance]">{title}</Heading>
            <p className="mt-2 text-base leading-relaxed text-secondary [text-wrap:pretty]">{text}</p>
          </div>
        </li>
      ))}
    </List>
  );
}
