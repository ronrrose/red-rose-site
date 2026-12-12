import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import SpotTheHackEmbed, { GAME_SRC } from "@/components/SpotTheHackEmbed";

/**
 * "Can you spot the hack?" on the 404 page (Ron, 2026-12-12). Anything that
 * reads as hacked, compromised, scammed or identity theft offers the matching
 * service our team takes care of. The game is a static page framed on both
 * 404s, so it has to live within the site's CSP and copy rules.
 */

// vitest compiles JSX with the classic runtime, which expects a global React.
(globalThis as { React?: typeof React }).React = React;

const GAME = "public/games/spot-the-hack.html";
const game = readFileSync(GAME, "utf8");
const gameScript = Array.from(game.matchAll(/<script>([\s\S]*?)<\/script>/g))[0][1];

/** Runs the game's data block in a sandbox to read SERVICES, SVC and MODES. */
function gameData() {
  const data = gameScript.slice(gameScript.indexOf("const SERVICES"), gameScript.indexOf("const $="));
  const box: Record<string, unknown> = {};
  vm.runInNewContext(`${data}; box.SERVICES = SERVICES; box.SVC = SVC; box.MODES = MODES;`, { box });
  return box as {
    SERVICES: Record<string, { name: string; line: string }>;
    SVC: Record<string, (string | null)[]>;
    MODES: Record<string, { items: { a: string }[] }>;
  };
}

describe("the game page", () => {
  it("loads nothing from other sites, so the site CSP allows it", () => {
    expect(game).not.toMatch(/fonts\.googleapis|fonts\.gstatic|<script[^>]+src=|<link[^>]+stylesheet/);
    expect(game).not.toMatch(/font-family:\s*Archivo/); // no font without a fallback
  });

  it("gives every scam a matching service and every safe message none", () => {
    const { SERVICES, SVC, MODES } = gameData();
    for (const [mode, m] of Object.entries(MODES)) {
      expect({ mode, n: SVC[mode].length }).toEqual({ mode, n: m.items.length });
      m.items.forEach((item, i) => {
        const key = SVC[mode][i];
        if (item.a === "scam") expect({ mode, i, known: !!key && key in SERVICES }).toEqual({ mode, i, known: true });
        else expect({ mode, i, key }).toEqual({ mode, i, key: null });
      });
    }
  });

  it("covers hacked accounts, compromised devices, scams and identity theft", () => {
    const names = Object.values(gameData().SERVICES).map((s) => s.name).join(" | ");
    for (const n of ["Hacked account recovery", "Compromised computer or phone", "Scam response", "Identity theft help"]) {
      expect(names).toContain(n);
    }
  });

  it('says "complimentary" for offers; "free" appears only inside the fake Discord scam', () => {
    expect(game).toContain("Book my complimentary check");
    const hits = (game.match(/\bfree \w+/gi) ?? []).map((h) => h.toLowerCase());
    expect(hits).toEqual(["free nitro", "free premium"]); // the scam's bait and its explanation
  });

  it("has no em dashes, no prototype label and no unregistered domain", () => {
    expect(game).not.toMatch(/—|&mdash;/);
    expect(game).not.toMatch(/Prototype|gothackedwefix\.com/i);
  });

  it("calls and texts our real number only", () => {
    const numbers = new Set(Array.from(game.matchAll(/(?:tel|sms):(\+?\d+)/g), (m) => m[1]));
    expect(Array.from(numbers)).toEqual(["+19412064709"]);
  });

  it("matches the light 404 and reports its height when framed", () => {
    expect(game).toContain("document.documentElement.dataset.theme = 'light'");
    expect(game).toContain("type: 'spot-the-hack:height'");
  });
});

describe("the 404 embed", () => {
  const html = renderToStaticMarkup(React.createElement(SpotTheHackEmbed));

  it("frames the game lazily with a title and a plain link out", () => {
    expect(GAME_SRC).toBe("/games/spot-the-hack.html");
    expect(html).toMatch(/<iframe[^>]*src="\/games\/spot-the-hack.html"[^>]*title="Can you spot the hack\? A scam-spotting game"[^>]*loading="lazy"/);
    expect(html).toContain('<a href="/games/spot-the-hack.html">Open the game on its own page</a>');
  });

  it("only listens to height messages from this site", () => {
    expect(html).toContain("e.origin!==location.origin");
  });

  it("is on both 404 pages, which keep their way home and to the team", () => {
    for (const f of ["app/not-found.tsx", "app/[locale]/(classic)/not-found.tsx"]) {
      const src = readFileSync(f, "utf8");
      expect(src).toContain("<SpotTheHackEmbed />");
      expect(src).toContain('href="/contact"');
      expect(src).toContain('href="/"');
      expect(src).not.toContain('"use client"');
    }
  });

  it("is allowed to frame this site by the CSP", () => {
    const v = JSON.parse(readFileSync("vercel.json", "utf8")) as { headers: { headers: { key: string; value: string }[] }[] };
    const csp = v.headers.flatMap((h) => h.headers).find((h) => h.key === "Content-Security-Policy")!.value;
    expect(csp).toMatch(/frame-src 'self' /);
    expect(csp).toContain("frame-ancestors 'self'");
  });
});
