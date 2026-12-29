import { z } from "zod";
import { answerQuestion, outcomeFacts } from "@/lib/ai/helper";
import { spokenSchema } from "@/lib/ai/spoken";
import { passFor } from "@/lib/ai/voice";
import { findSecret } from "@/lib/secrets";
import { getScenario } from "@/scenarios";

const text = z.string().trim().min(1).max(300);
const requestSchema = z.object({
  scenarioId: z.string().max(40),
  lang: z.enum(["hi", "en"]),
  outcome: z.enum(Object.keys(outcomeFacts) as [keyof typeof outcomeFacts, ...(keyof typeof outcomeFacts)[]]),
  stepIds: z.array(z.string().max(40)).max(80),
  messages: spokenSchema.default([]),
  earlier: z.array(z.object({ question: text, answer: text })).max(2),
  question: text,
});

/** Answers a question after a round. `answer` is null when the helper has no safe answer. */
export async function POST(request: Request) {
  const parsed = requestSchema.safeParse(await request.json().catch(() => null));
  const scenario = parsed.success ? getScenario(parsed.data.scenarioId) : undefined;
  if (!parsed.success || !scenario) return Response.json({ error: "Bad request" }, { status: 400 });
  const { lang, question } = parsed.data;
  // The browser stops these first. If one still arrives, it goes no further.
  if (findSecret(question, false)) return Response.json({ answer: null });
  const visitorId = request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  const answer = await answerQuestion({ ...parsed.data, scenario, visitorId });
  return Response.json({ answer, pass: answer ? passFor(answer, lang) : undefined });
}
