import { z } from "zod";
import { canSpeak, isValidPass, speakLine } from "@/lib/ai/voice";
import { voices } from "@/lib/audio";

const requestSchema = z.object({
  line: z.string().min(1).max(400),
  lang: z.enum(["hi", "en"]),
  voice: z.enum([...voices, "helper"]),
  pass: z.string().max(120),
});

export const dynamic = "force-dynamic";

/** Whether callers can speak live. Without a key or credits, the whole call uses our recordings. */
export const GET = async () => Response.json({ ready: await canSpeak() });

/** Says one line that /api/turn or /api/ask wrote. */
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
