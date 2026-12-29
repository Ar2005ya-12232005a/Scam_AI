import { z } from "zod";
import { friendReply } from "@/lib/ai/friend";
import { advance, getStory, judge } from "@/lib/friend";
import { findSecret } from "@/lib/secrets";

const text = z.string().trim().min(1).max(300);
const requestSchema = z.object({
  storyId: z.string().max(40),
  worry: z.number().int().min(0).max(9),
  lang: z.enum(["hi", "en"]),
  text,
  talk: z.array(z.object({ from: z.enum(["friend", "user"]), text: z.string().max(400) })).max(8),
});

/** One reply to the friend. Our rules decide whether they are convinced. */
export async function POST(request: Request) {
  const parsed = requestSchema.safeParse(await request.json().catch(() => null));
  const story = parsed.success ? getStory(parsed.data.storyId) : undefined;
  if (!parsed.success || !story?.worries[parsed.data.worry]) return Response.json({ error: "Bad request" }, { status: 400 });
  const { worry, lang, text, talk } = parsed.data;
  // The browser stops these first. If one still arrives, it goes no further.
  if (findSecret(text, false)) return Response.json({ error: "Secret" }, { status: 422 });
  const visitorId = request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  const reply = await friendReply({ story, worry, lang, text, talk, visitorId });
  const verdict = reply?.verdict ?? judge(story.worries[worry], text);
  const next = advance(story, worry, verdict);
  return Response.json({ verdict, worry: next.worry, status: next.status, line: reply?.line ?? next.line[lang] });
}
