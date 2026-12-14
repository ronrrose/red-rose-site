import { describe, it, expect } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

/**
 * Rose replaced Ava as the site's host (2026-12). Ava's chat, voice and live
 * video ran on public endpoints that spent paid AI credit on every call, so
 * once she was retired they had to go with her, not sit unlinked and open.
 */
describe("Ava is retired", () => {
  it("leaves no public endpoint that calls a paid AI, voice or video service", () => {
    for (const route of [
      "app/api/chat/route.ts",
      "app/api/speak/route.ts",
      "app/api/liveavatar/token/route.ts",
      "app/api/liveavatar/llm/chat/completions/route.ts",
      "app/api/liveavatar/llm/v1/chat/completions/route.ts",
    ]) {
      expect({ route, exists: existsSync(route) }).toEqual({ route, exists: false });
    }
  });

  it("has no page, component or client code left that reaches for them", () => {
    expect(existsSync("app/[locale]/(classic)/ava/page.tsx")).toBe(false);
    let hits = "";
    try {
      hits = execFileSync(
        "git",
        ["grep", "-l", "-E", "/api/(chat|speak|liveavatar)|AvaStream|AvaLive|ChatWidget|FloatingAiAssistant|liveavatar-web-sdk", "--", "app", "components", "lib"],
        { encoding: "utf8" },
      ).trim();
    } catch (e) {
      // git grep exits 1 when nothing matches, which is the result we want.
      if ((e as { status?: number }).status !== 1) throw e;
    }
    expect(hits).toBe("");
  });

  it("drops the live video library from the dependencies", () => {
    const pkg = JSON.parse(readFileSync("package.json", "utf8"));
    expect(pkg.dependencies?.["@heygen/liveavatar-web-sdk"]).toBeUndefined();
  });

  it("sends the old /ava address to the contact page", () => {
    expect(readFileSync("next.config.mjs", "utf8")).toContain('{ source: "/ava", destination: "/contact", permanent: true }');
  });
});
