export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Text to speech for Rose, so she answers in her own voice instead of the
 * visitor's browser voice.
 *
 * This endpoint spends money on every call, billed per character, and it is
 * public. That makes it a more attractive target than /api/chat: there is no
 * model to refuse anything, just a meter. So the limits below are deliberately
 * tighter than the chat route's, and the character cap matters as much as the
 * request cap. A reply from Rose is two to four sentences by instruction, so
 * 900 characters is generous for honest traffic and a hard ceiling for the
 * rest.
 *
 * As with /api/chat this counter is per-instance and resets on cold start, so
 * it is a speed bump rather than a wall. The durable fix is a rate-limit rule
 * at the Vercel firewall, in front of the function.
 */
const MAX_CHARS = 900;
const BURST_WINDOW_MS = 5 * 60 * 1000;
const BURST_MAX = 20;
const HOUR_WINDOW_MS = 60 * 60 * 1000;
const HOUR_MAX = 80;

const hitsByIp = new Map<string, number[]>();

function withinRateLimit(ip: string): boolean {
  const now = Date.now();
  const hits = (hitsByIp.get(ip) || []).filter((t) => t > now - HOUR_WINDOW_MS);
  hits.push(now);
  hitsByIp.set(ip, hits);

  if (hitsByIp.size > 5000) {
    hitsByIp.forEach((times: number[], key: string) => {
      if (times.every((t: number) => t <= now - HOUR_WINDOW_MS)) {
        hitsByIp.delete(key);
      }
    });
  }

  const burst = hits.filter((t) => t > now - BURST_WINDOW_MS).length;
  return burst <= BURST_MAX && hits.length <= HOUR_MAX;
}

function clientIp(req: Request): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip")?.trim() ||
    "unknown"
  );
}

/**
 * Resolve which voice to speak with, once per instance.
 *
 * ELEVENLABS_VOICE_ID wins when set. Otherwise the account's own voice list is
 * searched for a voice named Rose.
 *
 * There is deliberately no "any female voice" or "first voice" fallback any
 * more. The account may still hold Ava's voice (Lauren Parker), and Rose
 * answering in Ava's voice would be a different woman's voice under Rose's
 * face. With no Rose voice the route reports no_voice and the page answers in
 * text only, which is the honest failure.
 */
const ROSE_VOICE_NAME = "rose";
let cachedVoiceId: string | null = null;

async function resolveVoiceId(apiKey: string): Promise<string | null> {
  if (process.env.ELEVENLABS_VOICE_ID) return process.env.ELEVENLABS_VOICE_ID;
  if (cachedVoiceId) return cachedVoiceId;

  try {
    const res = await fetch("https://api.elevenlabs.io/v1/voices", {
      headers: { "xi-api-key": apiKey },
      cache: "no-store",
    });
    if (!res.ok) return null;

    const data = (await res.json()) as {
      voices?: { voice_id: string; name?: string; labels?: Record<string, string> }[];
    };
    const voices = data.voices || [];
    if (voices.length === 0) return null;

    const rose =
      voices.find((v) => (v.name || "").trim().toLowerCase() === ROSE_VOICE_NAME) ||
      voices.find((v) => /\brose\b/i.test(v.name || ""));
    if (!rose) return null;

    cachedVoiceId = rose.voice_id;
    return cachedVoiceId;
  } catch {
    return null;
  }
}

/**
 * Accept the spellings this key actually gets saved under.
 *
 * The canonical name is ELEVENLABS_API_KEY. The others are the variants that
 * ElevenLabs' own docs and dashboards use, and the one Vercel suggests. A key
 * saved under any of them works rather than silently doing nothing, which is
 * indistinguishable from the key being absent.
 */
const KEY_NAMES = [
  "ELEVENLABS_API_KEY",
  "ELEVEN_LABS_API_KEY",
  "ELEVENLABS_KEY",
  "ELEVEN_API_KEY",
  "XI_API_KEY",
] as const;

function readApiKey(): string | undefined {
  for (const name of KEY_NAMES) {
    const v = process.env[name];
    if (v && v.trim()) return v.trim();
  }
  return undefined;
}

/**
 * GET reports which speech-related variable NAMES the runtime can see, and
 * never any value or any part of one. It exists because a 503 saying the key
 * is missing is impossible to act on when the key has demonstrably been set:
 * the useful question is what it got named, and that cannot be read from
 * outside the function.
 *
 * Names only, matched against a narrow pattern, so nothing unrelated is
 * listed. Remove this once the key is resolved.
 */
export async function GET() {
  const seen = Object.keys(process.env).filter((k) =>
    /eleven|xi_api|tts|speech|voice/i.test(k)
  );
  return Response.json({
    looksFor: KEY_NAMES,
    present: seen,
    resolved: !!readApiKey(),
  });
}

export async function POST(req: Request) {
  if (!withinRateLimit(clientIp(req))) {
    return Response.json({ error: "rate_limited" }, { status: 429 });
  }

  const apiKey = readApiKey();
  // No key is not an error the visitor should see: the client falls back to
  // the browser voice and the conversation carries on.
  if (!apiKey) return Response.json({ error: "no_key" }, { status: 503 });

  let text = "";
  try {
    const body = (await req.json()) as { text?: unknown };
    if (typeof body.text === "string") text = body.text.trim();
  } catch {
    return Response.json({ error: "bad_request" }, { status: 400 });
  }
  if (!text) return Response.json({ error: "bad_request" }, { status: 400 });
  text = text.slice(0, MAX_CHARS);

  const voiceId = await resolveVoiceId(apiKey);
  if (!voiceId) return Response.json({ error: "no_voice" }, { status: 503 });

  try {
    const res = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}/stream?output_format=mp3_44100_128`,
      {
        method: "POST",
        headers: {
          "xi-api-key": apiKey,
          "Content-Type": "application/json",
          Accept: "audio/mpeg",
        },
        body: JSON.stringify({
          text,
          model_id: "eleven_turbo_v2_5",
          voice_settings: { stability: 0.5, similarity_boost: 0.75 },
        }),
      }
    );

    if (!res.ok || !res.body) {
      return Response.json(
        { error: "tts_failed", upstream: res.status },
        { status: 503 }
      );
    }

    return new Response(res.body, {
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return Response.json({ error: "unavailable" }, { status: 503 });
  }
}
