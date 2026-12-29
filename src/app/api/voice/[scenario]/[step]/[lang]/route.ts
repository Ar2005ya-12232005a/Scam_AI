import { speakLine } from "@/lib/ai/voice";
import { fillers } from "@/lib/audio";
import { getScenario } from "@/scenarios";

const missing = () => new Response(null, { status: 404, headers: { "cache-control": "no-store" } });

/** Speaks a line from our own stories, never text from the browser. Made once, then cached. */
export async function GET(_request: Request, { params }: { params: Promise<{ scenario: string; step: string; lang: string }> }) {
  const { scenario: id, step, lang } = await params;
  const scenario = getScenario(id);
  if (!scenario || scenario.channel !== "call" || (lang !== "hi" && lang !== "en")) return missing();
  const line = Object.hasOwn(fillers, step) ? fillers[step] : Object.hasOwn(scenario.steps, step) ? scenario.steps[step].line : null;
  if (!line) return missing();

  const audio = await speakLine(id, step, line[lang], lang);
  if (!audio) return missing();
  return new Response(audio, {
    headers: { "content-type": "audio/wav", "cache-control": "public, max-age=86400, s-maxage=31536000" },
  });
}
