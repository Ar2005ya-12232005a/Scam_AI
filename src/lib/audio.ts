import type { Lang, Text } from "@/lib/types";

/** Short lines any caller may say, besides their script. */
export const fillers: Record<string, Text> = {
  _hello: { en: "Hello? Can you hear me?", hi: "हैलो? क्या आप सुन रहे हैं?" },
};

/** Said while a live reply takes a moment. */
export const pause: Text = { en: "Okay, one second.", hi: "अच्छा, एक सेकंड।" };

/**
 * Live callers' voices. Each call picks one at random, whatever the story, so a
 * voice never reveals who is real. All are men: the Hindi lines are written for one.
 */
export const voices = ["sagar", "rohan", "sanjay"] as const;
export type Voice = (typeof voices)[number];

/**
 * A live caller's filler, or their first line (lineId is the scenario id) for when the live one
 * is slow, recorded in the same voices with scripts/record-openings.py so that it plays at once.
 */
export function openingUrl(voice: Voice, lineId: string, lang: Lang): string {
  return `/audio/openings/${voice}/${lineId}.${lang}.mp3`;
}

/**
 * The backup recording of a caller's line, made with scripts/record-voices.py, for
 * when live voices are off. If it does not load, the phone's own voice reads the text.
 */
export function audioUrl(scenarioId: string, stepId: string, lang: Lang): string {
  return `/audio/${scenarioId}/${stepId}.${lang}.mp3`;
}
