import { existsSync, readFileSync } from "fs";
import { describe, expect, it } from "vitest";
import { isRoseName } from "@/lib/liveavatar";
import { buildSystemPrompt } from "@/lib/red-rose-knowledge";

/*
 * Rose replaced Ava as the site's AI host on 2026-12-04. These pin the switch
 * so Ava's name, face or voice cannot drift back into what visitors see, and
 * so Rose stays labelled as AI-generated wherever she appears.
 */

const VISIBLE = [
  "components/ChatWidget.tsx",
  "components/RoseStream.tsx",
  "components/RoseLive.tsx",
  "components/VoiceConsentGate.tsx",
  "app/[locale]/rose/page.tsx",
  "app/[locale]/privacy/page.tsx",
];

describe("Rose is the site's AI host", () => {
  it("the assistant introduces itself as Rose, an AI, never Ava", () => {
    const prompt = buildSystemPrompt();
    expect(prompt).toContain("You are Rose, the AI assistant for Red Rose Technologies LLC.");
    expect(prompt).toMatch(/AI-generated and not a real person/);
    expect(prompt).not.toMatch(/\bAva\b/);
    const voice = readFileSync("lib/liveavatar-llm.ts", "utf8");
    expect(voice).toContain("You are Rose, Red Rose's AI assistant");
    expect(voice).not.toMatch(/\bAva\b/);
  });

  it("the chat shows Rose's face and labels her AI-generated", () => {
    const chat = readFileSync("components/ChatWidget.tsx", "utf8");
    expect(chat).not.toContain("ava-face");
    expect(chat.match(/\/rose\/rose-face\.jpg/g)?.length).toBe(2);
    expect(existsSync("public/rose/rose-face.jpg")).toBe(true);
    expect(chat).toContain("I'm Rose, Red Rose's AI assistant.");
    expect(chat).toContain("Rose is our AI-generated assistant, not a real person.");
  });

  it("no visible copy names Ava, and every Rose surface says AI", () => {
    for (const f of VISIBLE) {
      const text = readFileSync(f, "utf8");
      // Code comments may record the history; rendered strings may not.
      const code = text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\{\s*\/\*[\s\S]*?\*\/\s*\}/g, "").replace(/^\s*\/\/.*$/gm, "");
      expect({ f, ava: /\bAva\b/.test(code) }).toEqual({ f, ava: false });
      expect({ f, ai: /AI-generated|AI assistant/.test(code) }).toEqual({ f, ai: true });
      expect({ f, emDash: text.includes("—") }).toEqual({ f, emDash: false });
    }
  });

  it("the live page moved to /rose and /ava redirects there", () => {
    expect(existsSync("app/[locale]/ava")).toBe(false);
    const config = readFileSync("next.config.mjs", "utf8");
    expect(config).toContain('{ source: "/ava", destination: "/rose", permanent: true }');
    expect(readFileSync("app/[locale]/rose/page.tsx", "utf8")).toContain("canonical: `${SITE_URL}/rose`");
    for (const asset of ["public/rose/rose-loop.mp4", "public/rose/rose-loop-poster.jpg"]) {
      expect(existsSync(asset)).toBe(true);
    }
  });

  it("only an avatar or voice named Rose is ever picked", () => {
    expect(isRoseName("Rose")).toBe(true);
    expect(isRoseName("Rose v2 (image)")).toBe(true);
    expect(isRoseName("Red Rose Rose")).toBe(true);
    expect(isRoseName("Ava")).toBe(false);
    expect(isRoseName("Red Rose Ava")).toBe(false);
    expect(isRoseName("Red Rose")).toBe(false);
    expect(isRoseName("Roseanne")).toBe(false);
    expect(isRoseName(undefined)).toBe(false);
  });

  it("the spoken fallback never borrows Ava's voice", () => {
    const speak = readFileSync("app/api/speak/route.ts", "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    expect(speak).not.toMatch(/lauren/i);
    expect(speak).not.toMatch(/voices\[0\]/);
  });
});
