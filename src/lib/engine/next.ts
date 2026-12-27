import type { RoundResult, Scenario, Tactic } from "@/lib/types";

/** PLACEHOLDER (owner: Vanssh). Plays scenarios in order, ignoring weak spots. */
export function pickNextScenario(history: RoundResult[], scenarios: Scenario[]): Scenario {
  return scenarios[history.length % scenarios.length];
}

/** PLACEHOLDER (owner: Vanssh). The tactic missed most often, or null. */
export function weakestTactic(history: RoundResult[]): Tactic | null {
  return history.flatMap((r) => r.missed)[0] ?? null;
}

/**
 * PLACEHOLDER (owner: Vanssh). Compass needle:
 * -1 = blind trust, 0 = calibrated, 1 = no trust.
 */
export function trustPosition(history: RoundResult[]): number {
  const last = history.at(-1)?.trust;
  return last === "blind" ? -1 : last === "no_trust" ? 1 : 0;
}
