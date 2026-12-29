import { guessReply } from "@/lib/ai/guess";
import { advance } from "@/lib/engine";
import { sendTurn } from "@/lib/turn";
import type { EndedBy, Lang, PathEntry, ReplyKind, Scenario, Step } from "@/lib/types";

const PATIENCE_MS = 7000;

export type Answer =
  | { status: "next"; reply: ReplyKind; step: Step; line: string }
  | { status: "ended"; reply: ReplyKind; endedBy: EndedBy };

/**
 * What the caller does after a typed or spoken reply. Check it with findSecret
 * first. With no connection or AI, plain rules answer, so it never fails.
 */
export async function answerTo(scenario: Scenario, step: Step, lang: Lang, path: PathEntry[], text: string): Promise<Answer> {
  let timer = 0;
  try {
    const patience = new Promise<never>((_, reject) => {
      timer = window.setTimeout(() => reject(new Error("timeout")), PATIENCE_MS);
    });
    const turn = await Promise.race([sendTurn({ scenarioId: scenario.id, lang, path, input: { type: "text", text } }), patience]);
    if (turn.status === "ended") return turn;
    if (turn.status === "next") return { status: "next", reply: turn.reply, step: scenario.steps[turn.stepId], line: turn.line };
  } catch {
    // Carry on below.
  } finally {
    window.clearTimeout(timer);
  }
  return follow(scenario, step, lang, guessReply(step, text));
}

/** The scripted answer to a reply we already understand. */
export function follow(scenario: Scenario, step: Step, lang: Lang, reply: ReplyKind): Answer {
  const next = advance(scenario, step, reply);
  return next.status === "ended"
    ? { status: "ended", reply, endedBy: next.endedBy }
    : { status: "next", reply, step: next.step, line: next.step.line[lang] };
}
