import { transcribe } from "@/lib/ai/hear";

/** The app records at most 20 seconds, which is about 640 KB. */
const MAX_BYTES = 800_000;

/** Turns one recorded reply (WAV) into text. The browser then checks it for secrets before anything else sees it. */
export async function POST(request: Request) {
  const lang = new URL(request.url).searchParams.get("lang");
  if (lang !== "hi" && lang !== "en") return new Response(null, { status: 400 });
  if (Number(request.headers.get("content-length")) > MAX_BYTES) return new Response(null, { status: 413 });
  const sound = await request.arrayBuffer();
  if (sound.byteLength > MAX_BYTES) return new Response(null, { status: 413 });
  if (sound.byteLength <= 44 || Buffer.from(sound, 0, 4).toString("latin1") !== "RIFF") return new Response(null, { status: 400 });
  const visitorId = request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  const text = await transcribe(sound, lang, visitorId);
  return text === null
    ? new Response(null, { status: 503 })
    : Response.json({ text: text.slice(0, 300) }, { headers: { "cache-control": "no-store" } });
}
