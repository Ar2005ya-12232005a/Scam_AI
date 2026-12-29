import { GoogleGenAI } from "@google/genai";
import type { Lang } from "@/lib/types";
import { createRateLimiter } from "./limits";

const DEFAULT_MODEL = "gemini-3.8-flash-lite-tts";
const TIMEOUT_MS = 20_000;
const SAMPLE_RATE = 24_000;

/** One voice per caller, not per kind of caller: a "scam voice" would give the answer away. */
const VOICES: Record<string, string> = { "arrest-a": "Charon", "arrest-b": "Orus", "card-genuine": "Kore" };

/** The same for everyone, for the same reason. The language is detected from the words. */
const STYLE = "natural phone call, conversational, Indian accent";

/** Lines are fixed and cached, so this only guards against someone defeating the cache. */
const limiter = createRateLimiter({ perVisitorMax: 200, dailyMax: 300 });
const made = new Map<string, Uint8Array<ArrayBuffer>>();

/** Phones cannot play bare samples, so put a WAV header in front of them. */
export function toWav(samples: Uint8Array, rate = SAMPLE_RATE): Uint8Array<ArrayBuffer> {
  const wav = new Uint8Array(44 + samples.length);
  const view = new DataView(wav.buffer);
  const text = (at: number, value: string) => [...value].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  text(0, "RIFF");
  view.setUint32(4, 36 + samples.length, true);
  text(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  text(36, "data");
  view.setUint32(40, samples.length, true);
  wav.set(samples, 44);
  return wav;
}

/** Speaks one of our own fixed lines. Null, and never throws, when it cannot. */
export async function speakLine(scenarioId: string, lineId: string, line: string, lang: Lang): Promise<Uint8Array<ArrayBuffer> | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  const key = `${scenarioId}/${lineId}/${lang}`;
  const ready = made.get(key);
  if (ready) return ready;
  if (!limiter.allow("voice")) return null;

  try {
    // Voices only exist on v1beta; the library uses v1 unless told.
    const response = await new GoogleGenAI({ apiKey, httpOptions: { apiVersion: "v1beta" } }).models.generateContent({
      model: process.env.GEMINI_TTS_MODEL?.trim() || DEFAULT_MODEL,
      contents: [{ role: "user", parts: [{ text: line, speechMetadata: { style: STYLE } }] }],
      config: {
        responseModalities: ["AUDIO"],
        speechConfig: { voiceConfig: { voice: VOICES[scenarioId] ?? "Kore" } },
        abortSignal: AbortSignal.timeout(TIMEOUT_MS),
      },
    });
    const audio = response.candidates?.[0]?.content?.parts?.find((part) => part.inlineData?.data)?.inlineData;
    if (!audio?.data) return null;
    const bytes = new Uint8Array(Buffer.from(audio.data, "base64"));
    const isWav = bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46;
    const wav = isWav ? bytes : toWav(bytes, Number(/rate=(\d+)/.exec(audio.mimeType ?? "")?.[1]) || SAMPLE_RATE);
    made.set(key, wav);
    return wav;
  } catch (error) {
    // The reason, never the key.
    console.error("Voice failed:", String(error instanceof Error ? error.message : error).replaceAll(apiKey, "[key]").slice(0, 400));
    return null;
  }
}
