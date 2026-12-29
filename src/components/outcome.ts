import type { RoundResult } from "@/lib/types";
import type { outcomes } from "./strings";

/** Which message fits a round. Never blames: a mistake here is how people learn. */
export function outcome(round: RoundResult): keyof typeof outcomes {
  if (round.truth === "genuine" && round.trust === "blind") return "leaked";
  if (round.truth === "genuine") return round.trust === "no_trust" ? "doubted" : "trusted";
  if (round.trust === "blind") return "fooled";
  return round.keyStepId ? "late" : "spotted";
}
