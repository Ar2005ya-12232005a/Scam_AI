import { z } from "zod";
import { canSpeak, isValidPass, passFor, speakLine } from "@/lib/ai/voice";
import { voices } from "@/lib/audio";
import { getScenario } from "@/scenarios";

const requestSchema = z.object({
  line: z.string().min(1).max(400),
  lang: z.enum(["hi", "en"]),
  voice: z.enum([...voices, "helper"]),
  pass: z.string().max(120),
});

export const dynamic = "force-dynamic";

/**
 * Whether a caller can speak live, with the pass for their first line. Without a key or credits,
 * the whole call uses our recordings.
 */
export function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const lang = searchParams.get("lang") === "hi" ? "hi" : "en";
  const scenario = getScenario(searchParams.get("scenario") ?? "");
  const ready = canSpeak();
  const pass = ready && scenario?.channel === "call" ? passFor(scenario.steps[scenario.start].line[lang], lang) : undefined;
  return Response.json({ ready, pass }, { headers: { "cache-control": "no-store" } });
}

/** Says one line that our server wrote or a caller's script opens with. */
export async function POST(request: Request) {
  const parsed = requestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return new Response(null, { status: 400 });
  const { line, lang, voice, pass } = parsed.data;
  if (!isValidPass(pass, line, lang)) return new Response(null, { status: 403 });
  const visitorId = request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  const sound = await speakLine(line, lang, voice, visitorId);
  return sound
    ? new Response(sound, { headers: { "content-type": "audio/mpeg", "cache-control": "no-store" } })
    : new Response(null, { status: 503 });
}
