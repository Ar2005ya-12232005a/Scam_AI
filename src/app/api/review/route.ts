import { z } from "zod";
import { outcomeFacts } from "@/lib/ai/helper";
import { reviewRound } from "@/lib/ai/review";
import { spokenSchema } from "@/lib/ai/spoken";
import { passFor } from "@/lib/ai/voice";
import { getScenario } from "@/scenarios";

const requestSchema = z.object({
  scenarioId: z.string().max(40),
  lang: z.enum(["hi", "en"]),
  outcome: z.enum(Object.keys(outcomeFacts) as [keyof typeof outcomeFacts, ...(keyof typeof outcomeFacts)[]]),
  messages: spokenSchema,
});

/** Talks through a finished round. `parts` is null when the screen should use its own words. */
export async function POST(request: Request) {
  const parsed = requestSchema.safeParse(await request.json().catch(() => null));
  const scenario = parsed.success ? getScenario(parsed.data.scenarioId) : undefined;
  if (!parsed.success || !scenario) return Response.json({ error: "Bad request" }, { status: 400 });
  const visitorId = request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  const parts = await reviewRound({ ...parsed.data, scenario, visitorId });
  return Response.json({ parts: parts?.map((text) => ({ text, pass: passFor(text, parsed.data.lang) })) ?? null });
}
