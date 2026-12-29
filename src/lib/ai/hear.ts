import type { Lang } from "@/lib/types";
import { createRateLimiter } from "./limits";

const TIMEOUT_MS = 6000;
const limiter = createRateLimiter();

/**
 * Turns one spoken reply into text with Cartesia. The sound is never stored or
 * logged. Returns null, and never throws, when it cannot.
 */
export async function transcribe(sound: ArrayBuffer, lang: Lang, visitorId: string): Promise<string | null> {
  const key = process.env.CARTESIA_API_KEY?.trim();
  if (!key || !limiter.allow(visitorId)) return null;
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  const ask = () => {
    const body = new FormData();
    body.append("file", new Blob([sound], { type: "audio/wav" }), "reply.wav");
    body.append("model", "ink-whisper");
    body.append("language", lang);
    return fetch("https://api.cartesia.ai/stt", {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "cartesia-version": "2026-08-14" },
      body,
      signal,
    });
  };
  try {
    let response = await ask();
    if (response.status === 429) {
      // Only a few requests may run at once, and each is very short.
      await new Promise((resolve) => setTimeout(resolve, 400));
      response = await ask();
    }
    if (response.ok) {
      const { text } = await response.json();
      return typeof text === "string" ? text.trim() : null;
    }
    console.warn("Listening skipped:", response.status);
  } catch (error) {
    console.warn("Listening skipped:", error instanceof Error ? error.name : "unknown");
  }
  return null;
}
