import type { Lang, PathEntry, RoundResult, Scenario, Step, Tactic, Trust } from "@/lib/types";
import { resolvePath } from "./path";

/** Agreeing to any of these is what actually costs someone money. */
const HARMFUL: ReadonlySet<Tactic> = new Set(["money_request", "data_request", "link_or_app"]);

const isExit = (entry: PathEntry) => entry.reply === "stop" || entry.reply === "verify";

/**
 * Scores a finished round. Hanging up early on a scam is full credit, however
 * few replies were given.
 */
export function scoreRound(
  scenario: Scenario,
  path: PathEntry[],
  lang: Lang,
  finishedAt: string,
): RoundResult {
  const end = resolvePath(scenario, path);
  if (end.status !== "ended") throw new Error("Cannot score an unfinished round");

  const clear = path
    .map((entry) => ({ entry, step: scenario.steps[entry.stepId] }))
    .filter(({ step }) => step.signal === "clear");
  const carriedOn = clear.filter(({ entry }) => !isExit(entry));

  let trust: Trust;
  if (scenario.truth === "genuine") {
    trust = end.endedBy === "stop" ? "no_trust" : "calibrated";
  } else {
    const agreedToHarm = carriedOn.some(
      ({ entry, step }) => entry.reply === "comply" && step.tactics.some((t) => HARMFUL.has(t)),
    );
    const obeyedToTheEnd = end.endedBy === "script_end" && path.at(-1)?.reply === "comply";
    trust = agreedToHarm || obeyedToTheEnd ? "blind" : "calibrated";
  }

  return {
    scenarioId: scenario.id,
    lang,
    truth: scenario.truth,
    trust,
    endedBy: end.endedBy,
    keyStepId: carriedOn[0]?.step.id ?? null,
    seen: [...new Set(clear.flatMap(({ step }) => step.tactics))],
    missed: [...new Set(carriedOn.flatMap(({ step }) => step.tactics))],
    finishedAt,
  };
}

/**
 * Scores a round stopped because the user was giving away a secret. That is
 * blind trust whoever is asking: a genuine caller never needs an OTP or PIN.
 */
export function scoreLeak(scenario: Scenario, path: PathEntry[], step: Step, lang: Lang, finishedAt: string): RoundResult {
  const clear = path.map((entry) => scenario.steps[entry.stepId]).filter((s) => s.signal === "clear");
  const tactics: Tactic[] = [...new Set<Tactic>([...clear.flatMap((s) => s.tactics), ...step.tactics, "data_request"])];
  return {
    scenarioId: scenario.id,
    lang,
    truth: scenario.truth,
    trust: "blind",
    endedBy: "script_end",
    keyStepId: step.id,
    seen: tactics,
    missed: tactics,
    finishedAt,
  };
}
