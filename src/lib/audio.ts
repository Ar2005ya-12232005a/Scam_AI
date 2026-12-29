import type { Lang, Text } from "@/lib/types";

/** Short lines any caller may say, besides their script. */
export const fillers: Record<string, Text> = {
  _hello: { en: "Hello? Can you hear me?", hi: "हैलो? क्या आप सुन रहे हैं?" },
};

/**
 * Where a caller's spoken line lives. It may be missing, so callers must carry
 * on with the phone's own voice, or the text, when it fails to load.
 */
export function audioUrl(scenarioId: string, stepId: string, lang: Lang): string {
  return `/api/voice/${scenarioId}/${stepId}/${lang}`;
}
