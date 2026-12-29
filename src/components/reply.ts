import { guessReply } from "@/lib/ai/guess";
import { advance } from "@/lib/engine";
import { sendTurn } from "@/lib/turn";
import type { EndedBy, Lang, PathEntry, ReplyKind, Scenario, Step, TurnRequest, TurnResponse } from "@/lib/types";

const PATIENCE_MS = 8000;

export type Answer =
  | { status: "next"; reply: ReplyKind; step: Step; line: string; pass?: string }
  | { status: "ended"; reply: ReplyKind; endedBy: EndedBy };

/**
 * What the caller does after a typed or spoken reply. Check it with findSecret
 * first. With no connection or AI, plain rules answer, so it never fails. Pass
 * `chosen` when they picked a suggested reply, so there is nothing to work out.
 */
export async function answerTo(scenario: Scenario, step: Step, lang: Lang, path: PathEntry[], text: string, chosen?: ReplyKind): Promise<Answer> {
  const input: TurnRequest["input"] = chosen ? { type: "tap", kind: chosen } : { type: "text", text };
  let timer = 0;
  try {
    const patience = new Promise<never>((_, reject) => {
      timer = window.setTimeout(() => reject(new Error("timeout")), PATIENCE_MS);
    });
    const turn: TurnResponse & { pass?: string } = await Promise.race([sendTurn({ scenarioId: scenario.id, lang, path, input }), patience]);
    if (turn.status === "ended" || turn.status === "next") {
      // An older deployment may return a different branch. Only use wording
      // that matches the transition in this device's scenario.
      const local = follow(scenario, step, lang, chosen ?? turn.reply);
      if (turn.status === "next" && local.status === "next" && local.reply === turn.reply &&
          local.step.id === turn.stepId && typeof turn.line === "string" && turn.line.trim()) {
        return { ...local, line: turn.line, pass: turn.pass };
      }
      return local;
    }
  } catch {
    // Carry on below.
  } finally {
    window.clearTimeout(timer);
  }
  return follow(scenario, step, lang, chosen ?? guessReply(step, text));
}

/** The scripted answer to a reply we already understand. */
export function follow(scenario: Scenario, step: Step, lang: Lang, reply: ReplyKind): Answer {
  const next = advance(scenario, step, reply);
  return next.status === "ended"
    ? { status: "ended", reply, endedBy: next.endedBy }
    : { status: "next", reply, step: next.step, line: next.step.line[lang] };
}
