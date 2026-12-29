import type { Scenario } from "@/lib/types";

/** What the child chose for their parent. It travels in the link, after "#". */
export interface Plan {
  channel: "both" | "call" | "chat";
  kind: "mix" | "scam" | "genuine";
  rounds: number;
}

export const ROUNDS = [3, 5, 8];
export const defaultPlan: Plan = { channel: "both", kind: "mix", rounds: 3 };

const KEY = "scam-vaccine:plan";

export const writePlan = (plan: Plan) => `${plan.channel}-${plan.kind}-${plan.rounds}`;

export function readPlan(text: string | null | undefined): Plan | null {
  const parts = /^(both|call|chat)-(mix|scam|genuine)-(\d{1,2})$/.exec(text ?? "");
  if (!parts || !ROUNDS.includes(Number(parts[3]))) return null;
  return { channel: parts[1] as Plan["channel"], kind: parts[2] as Plan["kind"], rounds: Number(parts[3]) };
}

/** Kept so that opening the site again, without the link, gives the same practice. */
export function savePlan(plan: Plan): void {
  try {
    localStorage.setItem(KEY, writePlan(plan));
  } catch {}
}

export function savedPlan(): Plan | null {
  try {
    return readPlan(localStorage.getItem(KEY));
  } catch {
    return null;
  }
}

export function scenariosFor(plan: Plan, scenarios: Scenario[]): Scenario[] {
  return scenarios.filter((s) =>
    (plan.channel === "both" || s.channel === plan.channel) && (plan.kind === "mix" || s.truth === plan.kind));
}
