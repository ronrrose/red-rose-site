import type { NextRequest } from "next/server";
import { z } from "zod";
import { waitUntil } from "@vercel/functions";
import { parseTarget, TARGET_REFUSAL_MESSAGES } from "@/lib/security-check/target";
import { getStore } from "@/lib/security-check/store";
import { signResult } from "@/lib/security-check/tokens";
import { clientIp, ipRateKey, json, readJson, sameOrigin, unavailableInProduction, userAgent } from "@/lib/security-check/http";
import { PHONE_DISPLAY } from "@/lib/site-config";
import { runWebsiteCheck } from "@/lib/website-check/scan";
import { sendWebsiteCheckRecord } from "@/lib/website-check/emails";
import {
  HOUR_MS,
  SITE_BUCKETS,
  SITE_CHECKS_PER_DOMAIN_PER_DAY,
  SITE_CHECKS_PER_IP_PER_HOUR,
  SITE_DOMAIN_WINDOW_MS,
  waitPhrase,
} from "@/lib/website-check/limits";
import { SITE_AUTHORIZATION_TEXT, SITE_AUTHORIZATION_VERSION, type WebsiteCheckResponse } from "@/lib/website-check/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
/** Site requests stop at 20 s; PageSpeed Insights runs alongside, up to 40 s; plus storage. */
export const maxDuration = 60;

const bodySchema = z.object({
  domain: z.string().max(300),
  /** The authorization checkbox. Must be exactly true. */
  authorized: z.literal(true),
  /** Honeypot: a real browser leaves it empty. */
  website: z.string().max(200).optional(),
});

function fail(error: string, status: number, headers: Record<string, string> = {}) {
  const body: WebsiteCheckResponse = { ok: false, error };
  return json(body, status, headers);
}

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return fail("Refused.", 403);

  const raw = await readJson(req, 4_000);
  const authorizedFlag = raw && typeof raw === "object" ? (raw as Record<string, unknown>).authorized : undefined;
  if (authorizedFlag !== true) {
    return fail("Tick the box to confirm you own or manage this website and ask us to check it.", 400);
  }
  const parsed = bodySchema.safeParse(raw);
  if (!parsed.success) return fail("Enter your practice's website address, for example smiledental.com.", 400);
  if (parsed.data.website) return fail("Something went wrong. Please try again.", 400);

  const target = parseTarget(parsed.data.domain);
  if (!target.ok) return fail(TARGET_REFUSAL_MESSAGES[target.reason], 400);

  const ip = clientIp(req);
  const store = await getStore();
  if (unavailableInProduction(store)) {
    // Same gate as the Security Check; the body follows this feature's contract.
    return json(
      {
        ok: false,
        unavailable: true,
        error: `The complimentary website check is temporarily unavailable. Call us at ${PHONE_DISPLAY} and we will run it with you.`,
      },
      503
    );
  }

  try {
    const slot = await store.takeSlot(SITE_BUCKETS.scanIp, ipRateKey(ip), SITE_CHECKS_PER_IP_PER_HOUR, HOUR_MS);
    if (!slot.allowed) {
      return fail(
        `You can run ${SITE_CHECKS_PER_IP_PER_HOUR} website checks an hour. Try again in ${waitPhrase(slot.retryAfterSeconds)}.`,
        429,
        { "Retry-After": String(slot.retryAfterSeconds) }
      );
    }

    // A few checks per website per day: enough to check again after a fix,
    // never enough to use this page to hammer someone else's site.
    const perSite = await store.takeSlot(SITE_BUCKETS.scanDomain, target.limitKey, SITE_CHECKS_PER_DOMAIN_PER_DAY, SITE_DOMAIN_WINDOW_MS);
    if (!perSite.allowed) {
      return fail(
        `This website has been checked ${SITE_CHECKS_PER_DOMAIN_PER_DAY} times in the last 24 hours, which is the daily limit. Try again in ${waitPhrase(perSite.retryAfterSeconds)}, or call us at ${PHONE_DISPLAY} and we will go through it with you.`,
        429,
        { "Retry-After": String(perSite.retryAfterSeconds) }
      );
    }

    const authorizedAt = new Date();
    const outcome = await runWebsiteCheck(target.host);
    if (!outcome.ok) return fail(outcome.message, outcome.reason === "refused" ? 422 : 400);

    {
      // There is no website check table, so the authorization record (who
      // ticked the box, when, for which site) is emailed to the alert inbox
      // for every check, with or without the database. The page promises we
      // keep it.
      waitUntil(
        sendWebsiteCheckRecord(
          {
            host: target.host,
            domain: target.limitKey,
            ip,
            userAgent: userAgent(req),
            authorizedAt: authorizedAt.toISOString(),
            authorizationText: SITE_AUTHORIZATION_TEXT,
            authorizationVersion: SITE_AUTHORIZATION_VERSION,
          },
          outcome.result
        ).catch(() => undefined)
      );
    }

    const body: WebsiteCheckResponse = {
      ok: true,
      result: outcome.result,
      signature: signResult(JSON.stringify(outcome.result)),
    };
    return json(body);
  } catch (err) {
    console.error("website-check scan failed:", err instanceof Error ? err.message : "unknown");
    return fail("The check could not run just now. Please try again in a few minutes.", 503);
  }
}
