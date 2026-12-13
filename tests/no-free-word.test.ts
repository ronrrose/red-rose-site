import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { extname, join } from "node:path";

/**
 * Ron, 2026-12-13: "We don't use free. Free is low cost. We're talking to
 * executives here." The word never appears on the site: offers say
 * "complimentary" and idioms are reworded ("consumer AI tools", "clear of
 * viruses"). The security check lives at /complimentary-security-check; the
 * old /free-security-check address only redirects there (next.config.mjs).
 *
 * Files under public/ are served as they are, comments included, so every line
 * counts. Source files are compiled, so their comment lines are skipped.
 */

const WORD = /\bfree\b/i;
const TEXT = new Set([".ts", ".tsx", ".js", ".mjs", ".json", ".html", ".txt", ".vtt", ".css", ".xml", ".svg", ".md"]);
// A licence must stay word for word, and applied database migrations must not change.
const SKIP = [/app[\\/]og-fonts[\\/]OFL\.txt$/, /lib[\\/]db[\\/]migrations[\\/]/];

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return walk(p);
    return TEXT.has(extname(p)) && !SKIP.some((rx) => rx.test(p)) ? [p] : [];
  });
}

const isComment = (line: string) => /^\s*(\/\/|\/\*|\*|--|#)/.test(line);

describe('the word "free" appears nowhere on the site (Ron, 2026-12-13)', () => {
  it("no served file under public/ says it, comments included", () => {
    const hits = walk("public").flatMap((f) =>
      readFileSync(f, "utf8").split("\n").flatMap((l, i) => (WORD.test(l) ? [`${f}:${i + 1}`] : [])),
    );
    expect(hits).toEqual([]);
  });

  it("no page, component, content, message or library string says it", () => {
    const hits = ["app", "components", "content", "lib", "messages", "i18n"].flatMap(walk).flatMap((f) =>
      readFileSync(f, "utf8").split("\n").flatMap((l, i) => (!isComment(l) && WORD.test(l) ? [`${f}:${i + 1}: ${l.trim().slice(0, 80)}`] : [])),
    );
    expect(hits).toEqual([]);
  });
});
