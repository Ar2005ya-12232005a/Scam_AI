import type { EndedBy, PathEntry, ReplyKind, Scenario, Step } from "@/lib/types";

export type Position =
  | { status: "at"; step: Step }
  | { status: "ended"; endedBy: EndedBy };

/** Where one reply leads from a step. Throws if the step does not offer it. */
export function advance(scenario: Scenario, step: Step, reply: ReplyKind): Position {
  if (reply === "stop" || reply === "verify") return { status: "ended", endedBy: reply };
  const choice = step.choices.find((c) => c.kind === reply);
  if (!choice) throw new Error(`Step ${step.id} has no "${reply}" reply`);
  if (choice.next === "end") return { status: "ended", endedBy: "script_end" };
  const next = scenario.steps[choice.next];
  if (!next) throw new Error(`Step ${step.id} leads to missing step ${choice.next}`);
  return { status: "at", step: next };
}

/** Replays every reply from the start, so the server needs no stored session. */
export function resolvePath(scenario: Scenario, path: PathEntry[]): Position {
  let position: Position = { status: "at", step: scenario.steps[scenario.start] };
  for (const entry of path) {
    if (position.status === "ended") throw new Error("Reply given after the round ended");
    if (position.step.id !== entry.stepId) throw new Error("Path does not match the scenario");
    position = advance(scenario, position.step, entry.reply);
  }
  return position;
}
