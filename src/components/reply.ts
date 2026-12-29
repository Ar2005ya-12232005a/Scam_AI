import { guessReply } from "@/lib/ai/guess";
import { holdLine } from "@/lib/ai/hold";
import { advance, respond } from "@/lib/engine";
import { sendTurn } from "@/lib/turn";
import type { EndedBy, Lang, PathEntry, ReplyKind, Scenario, Step, TurnRequest, TurnResponse } from "@/lib/types";
import type { Message } from "./contact";

const PATIENCE_MS = 8000;
const REMEMBERED = 8;

export type Answer =
  /** `stayed` means the caller answered but the story has not moved, so it is not a step in the path. */
  | { status: "next"; reply: ReplyKind; step: Step; line: string; stayed?: boolean; pass?: string }
  | { status: "ended"; reply: ReplyKind; endedBy: EndedBy };

export interface SoFar {
  /** `chosen` when they picked a suggested reply, so there is nothing to work out. */
  chosen?: ReplyKind;
  stays?: number;
  messages?: Message[];
}

/**
 * What the caller does after a typed or spoken reply. Check it with findSecret
 * first. With no connection or AI, plain rules answer, so it never fails.
 */
export async function answerTo(scenario: Scenario, step: Step, lang: Lang, path: PathEntry[], text: string, { chosen, stays = 0, messages = [] }: SoFar = {}): Promise<Answer> {
  const input: TurnRequest["input"] = chosen ? { type: "tap", kind: chosen } : { type: "text", text };
  const talk = messages.slice(-REMEMBERED).map((m) => ({ from: m.from, text: m.text.slice(0, 300) }));
  let timer = 0;
  try {
    const patience = new Promise<never>((_, reject) => {
      timer = window.setTimeout(() => reject(new Error("timeout")), PATIENCE_MS);
    });
    const request: TurnRequest & Pick<SoFar, "stays"> & { talk: typeof talk } = { scenarioId: scenario.id, lang, path, input, stays, talk };
    const turn: TurnResponse & { pass?: string } = await Promise.race([sendTurn(request), patience]);
    const said = turn.status === "next" && typeof turn.line === "string" && turn.line.trim() ? turn.line : null;
    if (turn.status === "next" && said && turn.stepId === step.id) {
      return { status: "next", reply: turn.reply, step, line: said, stayed: true, pass: turn.pass };
    }
    if (turn.status === "ended" || turn.status === "next") {
      // An older deployment may return a different branch. Only use wording
      // that matches the transition in this device's scenario.
      const next = advance(scenario, step, chosen ?? turn.reply);
      if (next.status === "ended") return { status: "ended", reply: chosen ?? turn.reply, endedBy: next.endedBy };
      const matches = turn.status === "next" && turn.stepId === next.step.id && said;
      return { status: "next", reply: turn.reply, step: next.step, line: matches || next.step.line[lang], ...(matches ? { pass: turn.pass } : {}) };
    }
  } catch {
    // Carry on below.
  } finally {
    window.clearTimeout(timer);
  }
  return follow(scenario, step, lang, chosen ?? guessReply(step, text), stays);
}

/** The scripted answer to a reply we already understand. */
export function follow(scenario: Scenario, step: Step, lang: Lang, said: ReplyKind, stays = 0): Answer {
  const { reply, stayed, position } = respond(scenario, step, said, { stays, canAnswer: false });
  if (position.status === "ended") return { status: "ended", reply, endedBy: position.endedBy };
  return stayed
    ? { status: "next", reply, step, line: holdLine(lang, stays), stayed }
    : { status: "next", reply, step: position.step, line: position.step.line[lang] };
}
