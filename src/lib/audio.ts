import type { Lang } from "@/lib/types";

/**
 * Where a recorded line lives. The file may not exist yet, so callers must
 * carry on with the text when it fails to load.
 */
export function audioUrl(scenarioId: string, stepId: string, lang: Lang): string {
  return `/audio/${scenarioId}/${stepId}.${lang}.wav`;
}
