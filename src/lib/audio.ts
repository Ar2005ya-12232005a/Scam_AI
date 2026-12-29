import type { Lang, Text } from "@/lib/types";

/** Short lines any caller may say, besides their script. */
export const fillers: Record<string, Text> = {
  _hello: { en: "Hello? Can you hear me?", hi: "हैलो? क्या आप सुन रहे हैं?" },
};

/**
 * Our recording of a caller's line, made with scripts/record-voices.py. If it
 * does not load, calls carry on with the phone's own voice, or the text.
 */
export function audioUrl(scenarioId: string, stepId: string, lang: Lang): string {
  return `/audio/${scenarioId}/${stepId}.${lang}.mp3`;
}
