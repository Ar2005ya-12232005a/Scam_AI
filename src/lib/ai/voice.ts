import { createHmac, timingSafeEqual } from "node:crypto";
import type { Voice } from "@/lib/audio";
import type { Lang } from "@/lib/types";
import { createRateLimiter } from "./limits";

const VOICE_IDS: Record<Voice, string> = {
  sagar: "6303e5fb-a0a7-48f9-bb1a-dd42c216dc5d",
  rohan: "4877b818-c7fe-4c89-b1cf-eadf8e23da72",
  sanjay: "55e2a153-c61e-4784-85c8-e954cb22fe29",
};
/** A woman, so nobody mistakes her for a caller. */
const HELPER_ID = "6b02ffe5-e3cb-48c0-a023-c72f85953375";
const PASS_MS = 10 * 60_000;
const TIMEOUT_MS = 5000;
const limiter = createRateLimiter();

const apiKey = () => process.env.CARTESIA_API_KEY?.trim();

/** How long to believe the voice service when it refuses us, such as when no credits are left. */
const REFUSED_MS = 10 * 60_000;
let refusedUntil = 0;
export function forgetRefusal() { refusedUntil = 0; }

/** Whether callers may try to speak live. The first line, made while the phone rings, shows if they really can. */
export const canSpeak = () => Boolean(apiKey()) && Date.now() >= refusedUntil;

const sign = (key: string, lang: Lang, line: string, expires: string) =>
  createHmac("sha256", key).update(`${expires}\n${lang}\n${line}`).digest("hex");

/** Proof that our server wrote this line, so nobody can use our voices for their own words. */
export function passFor(line: string, lang: Lang, now = Date.now()): string | undefined {
  const key = apiKey();
  if (!key) return undefined;
  const expires = String(now + PASS_MS);
  return `${expires}.${sign(key, lang, line, expires)}`;
}

export function isValidPass(pass: string, line: string, lang: Lang, now = Date.now()): boolean {
  const key = apiKey();
  const [expires = "", given = ""] = pass.split(".");
  if (!key || !(Number(expires) > now)) return false;
  const expected = Buffer.from(sign(key, lang, line, expires));
  const actual = Buffer.from(given);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

async function cartesia(line: string, lang: Lang, voice: Voice | "helper"): Promise<Response> {
  const response = await fetch("https://api.cartesia.ai/tts/bytes", {
    method: "POST",
    headers: { authorization: `Bearer ${apiKey()}`, "cartesia-version": "2026-08-14", "content-type": "application/json" },
    body: JSON.stringify({
      model_id: "sonic-3.6",
      voice: voice === "helper" ? HELPER_ID : VOICE_IDS[voice],
      locale: lang === "hi" ? "hi-IN" : "en-IN",
      transcript: line,
      output_format: { container: "mp3", sample_rate: 24000, bit_rate: 64000 },
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (response.ok) refusedUntil = 0;
  // Refused: a wrong key, or no credits left. Trying again will not help.
  else if ([401, 402, 403].includes(response.status)) refusedUntil = Date.now() + REFUSED_MS;
  return response;
}

/** Says a caller's line with Cartesia. Returns null, and never throws, when it cannot. */
export async function speakLine(line: string, lang: Lang, voice: Voice | "helper", visitorId: string): Promise<ArrayBuffer | null> {
  if (!apiKey() || !limiter.allow(visitorId)) return null;
  try {
    let response = await cartesia(line, lang, voice);
    if (response.status === 429) {
      // Only a few requests may run at once, and each is short.
      await new Promise((resolve) => setTimeout(resolve, 400));
      response = await cartesia(line, lang, voice);
    }
    if (response.ok) return await response.arrayBuffer();
    console.warn("Live voice skipped:", response.status);
  } catch (error) {
    console.warn("Live voice skipped:", error instanceof Error ? error.name : "unknown");
  }
  return null;
}
