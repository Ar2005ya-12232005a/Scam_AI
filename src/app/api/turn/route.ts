import { z } from "zod";
import { generateReply } from "@/lib/ai";
import { guessReply } from "@/lib/ai/guess";
import { advance, resolvePath } from "@/lib/engine";
import { findSecret } from "@/lib/secrets";
import type { AiReply, TurnResponse } from "@/lib/types";
import { getScenario } from "@/scenarios";

const replyKind = z.enum(["comply", "question", "resist", "stop", "verify"]);

const requestSchema = z.object({
  scenarioId: z.string().max(40),
  lang: z.enum(["hi", "en"]),
  path: z.array(z.object({ stepId: z.string().max(40), reply: replyKind })).max(30),
  input: z.discriminatedUnion("type", [
    z.object({ type: z.literal("tap"), kind: replyKind }),
    z.object({ type: z.literal("text"), text: z.string().trim().min(1).max(300) }),
  ]),
});

const answer = (body: TurnResponse) => Response.json(body);
const badRequest = () => Response.json({ error: "Bad request" }, { status: 400 });

export async function POST(request: Request) {
  const parsed = requestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return badRequest();
  const { scenarioId, lang, path, input } = parsed.data;

  const scenario = getScenario(scenarioId);
  if (!scenario) return badRequest();

  try {
    const position = resolvePath(scenario, path);
    if (position.status === "ended") return badRequest();
    const { step } = position;

    let ai: AiReply | null;
    if (input.type === "tap") {
      ai = { kind: input.kind };
    } else if (findSecret(input.text, step.tactics.includes("data_request"))) {
      // The browser stops these first. If one still arrives, it goes no further.
      return answer({ status: "needs_tap" });
    } else {
      const visitorId = request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
      ai = await generateReply({ scenario, step, lang, userText: input.text, visitorId }).catch(() => null);
      const kind = ai?.kind;
      const offered = kind === "stop" || kind === "verify" || step.choices.some((c) => c.kind === kind);
      // Without AI, plain rules keep the conversation going.
      if (!offered) ai = { kind: guessReply(step, input.text) };
    }
    if (!ai) return answer({ status: "needs_tap" });

    const next = advance(scenario, step, ai.kind);
    if (next.status === "ended") {
      return answer({ status: "ended", reply: ai.kind, endedBy: next.endedBy });
    }
    return answer({
      status: "next",
      reply: ai.kind,
      stepId: next.step.id,
      line: ai.line ?? next.step.line[lang],
      source: ai.line ? "ai" : "script",
    });
  } catch {
    return badRequest();
  }
}
