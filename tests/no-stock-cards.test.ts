import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

/**
 * Guard against the stock "AI card": an icon inside a pale rounded square,
 * a bold title, a gray blurb and "Learn more". Designers read it as
 * template-made. Use RuledList, numbered steps or index rows instead.
 */
function tsxFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return tsxFiles(path);
    return path.endsWith(".tsx") ? [path] : [];
  });
}

const files = [...tsxFiles("app"), ...tsxFiles("components")];

// A fixed-size box (w-10 to w-16) filled with the pale accent tint: the icon tile.
const ICON_TILE = /className="[^"]*\b(?:w|h)-1[0-6]\b[^"]*bg-\[var\(--accent-bg\)\]|className="[^"]*bg-\[var\(--accent-bg\)\][^"]*\b(?:w|h)-1[0-6]\b/;
// The same tile in a Tailwind tint (bg-accent/10, bg-amber-500/10): the city pages'
// "Why choose" and "Common IT challenges" grids used this until 2026-12-14.
const TINT_TILE = /className="[^"]*\b(?:w|h)-1[0-6]\b[^"]*\bbg-[a-z]+(?:-\d+)?\/1[05]\b|className="[^"]*\bbg-[a-z]+(?:-\d+)?\/1[05]\b[^"]*\b(?:w|h)-1[0-6]\b/;

describe("no stock AI card patterns", () => {
  it("has no icon-in-a-tile blocks", () => {
    const hits = files.filter((f) => {
      const src = readFileSync(f, "utf8");
      return ICON_TILE.test(src) || TINT_TILE.test(src);
    });
    expect(hits).toEqual([]);
  });

  it("has no Learn more links or thick colored card borders", () => {
    const hits = files.filter((f) => {
      const src = readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, "");
      return />\s*Learn more\b|"Learn more\b|\bborder-[tl]-4\b/.test(src);
    });
    expect(hits).toEqual([]);
  });
});
