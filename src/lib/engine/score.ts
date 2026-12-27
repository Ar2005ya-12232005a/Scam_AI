import type { Lang, PathEntry, RoundResult, Scenario } from "@/lib/types";
import { resolvePath } from "./path";

/**
 * PLACEHOLDER (owner: Vanssh). Good enough for the screens to run.
 * It does not fill in `seen` and `missed`, or tell complying from arguing.
 */
export function scoreRound(
  scenario: Scenario,
  path: PathEntry[],
  lang: Lang,
  finishedAt: string,
): RoundResult {
  const end = resolvePath(scenario, path);
  if (end.status !== "ended") throw new Error("Cannot score an unfinished round");
  const passed = path.find(
    (p) => scenario.steps[p.stepId].signal === "clear" && p.reply !== "stop" && p.reply !== "verify",
  );
  const ranToEnd = end.endedBy === "script_end";
  const trust =
    scenario.truth === "scam"
      ? ranToEnd ? "blind" : "calibrated"
      : end.endedBy === "stop" ? "no_trust" : "calibrated";
  return {
    scenarioId: scenario.id,
    lang,
    truth: scenario.truth,
    trust,
    endedBy: end.endedBy,
    keyStepId: passed?.stepId ?? null,
    seen: [],
    missed: [],
    finishedAt,
  };
}
