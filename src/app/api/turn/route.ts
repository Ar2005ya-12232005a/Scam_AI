import { z } from "zod";
import { generateReply } from "@/lib/ai";
import { guessReply } from "@/lib/ai/guess";
import { passFor } from "@/lib/ai/voice";
import { holdLine } from "@/lib/ai/hold";
import { advance, resolvePath, respond } from "@/lib/engine";
import { findSecret } from "@/lib/secrets";
import type { TurnResponse } from "@/lib/types";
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
  /** Replies already given on this step without the story moving on. */
  stays: z.number().int().min(0).max(100).default(0),
  /** The last things said, so the caller remembers them. */
  talk: z.array(z.object({ from: z.enum(["caller", "user"]), text: z.string().max(300) })).max(10).default([]),
});

/** `pass` lets the caller say this line through /api/voice. */
const answer = (body: TurnResponse & { pass?: string }) => Response.json(body);
const badRequest = () => Response.json({ error: "Bad request" }, { status: 400 });

export async function POST(request: Request) {
  const parsed = requestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return badRequest();
  const { scenarioId, lang, path, input, stays } = parsed.data;

  const scenario = getScenario(scenarioId);
  if (!scenario) return badRequest();

  try {
    const now = resolvePath(scenario, path);
    if (now.status === "ended") return badRequest();
    const { step } = now;

    if (input.type === "tap" && (input.kind === "stop" || input.kind === "verify")) {
      return answer({ status: "ended", reply: input.kind, endedBy: input.kind });
    }

    let ai: Awaited<ReturnType<typeof generateReply>> = null;
    const asked = step.tactics.includes("data_request");
    if (input.type === "text") {
      // The browser stops these first. If one still arrives, it goes no further.
      if (findSecret(input.text, asked)) return answer({ status: "needs_tap" });
      const visitorId = request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
      const talk = parsed.data.talk.filter((t) => t.from === "caller" || !findSecret(t.text, asked));
      ai = await generateReply({ scenario, step, lang, userText: input.text, visitorId, stays, talk }).catch(() => null);
    }
    // Without AI, plain rules keep the conversation going.
    const kind = input.type === "tap" ? input.kind : ai?.kind ?? guessReply(step, input.text);
    if (input.type === "tap") advance(scenario, step, kind); // Refuses a reply this step does not offer.

    const { reply, stayed, position } = respond(scenario, step, kind, { stays, asksNext: ai?.asksNext, canAnswer: Boolean(ai?.line) });
    if (position.status === "ended") return answer({ status: "ended", reply, endedBy: position.endedBy });
    const line = ai?.line ?? (stayed ? holdLine(lang, stays) : position.step.line[lang]);
    return answer({
      status: "next",
      reply,
      stepId: position.step.id,
      line,
      source: ai?.line ? "ai" : "script",
      pass: scenario.channel === "call" ? passFor(line, lang) : undefined,
    });
  } catch {
    return badRequest();
  }
}
