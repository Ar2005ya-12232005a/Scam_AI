import type { ReplyKind, Scenario, Step } from "@/lib/types";
import { advance, type Position } from "./path";

/** Questions a caller answers on one step before pushing the story on. */
const MAX_ANSWERS = 2;
/** At its last step a scam keeps pushing for this many more replies, so nobody is stuck forever. */
const HOLD_ON = 12;

export interface Said {
  /** Replies already given on this step without moving on. */
  stays?: number;
  /** They asked what to do next, so moving on is the answer. */
  asksNext?: boolean;
  /** AI is there to answer in its own words. Without it, moving on beats repeating the script. */
  canAnswer?: boolean;
}

export type Move = { reply: ReplyKind; stayed: boolean; position: Position };

/** A genuine caller has finished, thanked them and asked them to hang up, so hanging up is not ignoring them. */
export const saidGoodbye = (scenario: Scenario, step: Step) =>
  scenario.truth === "genuine" && scenario.channel === "call" && step.choices.some((c) => c.kind === "comply" && c.next === "end");

/**
 * Where a spoken or typed reply leads. A caller answers questions before moving
 * on, and a scammer never ends it: saying goodbye only makes them push, so the
 * person has to hang up, or give in. Hanging up itself goes to `advance`.
 */
export function respond(scenario: Scenario, step: Step, said: ReplyKind, { stays = 0, asksNext = false, canAnswer = true }: Said = {}): Move {
  const stay: Move = { reply: said, stayed: true, position: { status: "at", step } };
  const go = (reply: ReplyKind): Move => ({ reply, stayed: false, position: advance(scenario, step, reply) });
  const choice = (kind: ReplyKind) => step.choices.find((c) => c.kind === kind);
  const leaving = said === "stop" || said === "verify";

  if (scenario.truth === "genuine") {
    if (leaving) return go(saidGoodbye(scenario, step) ? "comply" : said);
    const offered = choice(said) ?? step.choices.find((c) => c.kind !== "comply") ?? step.choices[0];
    const answers = said === "question" && canAnswer && (!choice(said) || offered.next === "end");
    return answers && stays < MAX_ANSWERS ? stay : go(offered.kind);
  }

  if (said === "comply" && choice("comply")) return go("comply");
  const offered = (said === "question" && choice("question")) || choice("resist") || choice("question");
  if (!offered) return stay;
  if (offered.next === "end") return stays < HOLD_ON ? stay : go(offered.kind);
  const answers = canAnswer && (leaving || (said === "question" && !asksNext));
  return answers && stays < MAX_ANSWERS ? stay : go(offered.kind);
}
