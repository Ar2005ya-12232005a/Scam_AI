import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { levelled, speechLevel } from "@/components/level";
import { respond, scoreRound } from "@/lib/engine";
import { fitsAnyone } from "@/lib/ai/review";
import { saysWillCheck } from "@/lib/ai/guess";
import { conversation, leftEarly, moments } from "@/lib/ai/review-facts";
import { cardA } from "@/scenarios/card-a";
import { cardGenuine } from "@/scenarios/card-genuine";
import { relativeGenuine } from "@/scenarios/relative-genuine";

const generateContent = vi.fn();
vi.mock("@google/genai", () => ({
  GoogleGenAI: vi.fn(function GoogleGenAI() { return { models: { generateContent } }; }),
  ThinkingLevel: { MINIMAL: "MINIMAL", LOW: "LOW" },
}));
const { POST } = await import("@/app/api/review/route");
const { generateReply } = await import("@/lib/ai");

const talk = [
  { from: "caller" as const, text: cardA.steps.hello.line.en, stepId: "hello" },
  { from: "user" as const, text: "Yes, tell me." },
  { from: "caller" as const, text: cardA.steps.code.line.en, stepId: "code" },
  { from: "user" as const, text: "My OTP is 482913" },
  { from: "caller" as const, text: "Say it again.", stepId: "code" },
  { from: "user" as const, text: "I will ask my son." },
];
const good = {
  truth: "scam", what: "This was a scam. He wanted your code.", good: "You said that you would ask your son.",
  better: "When he asked for the code, you could have hung up.", next: "Codes are only for you.",
};

beforeEach(() => {
  vi.stubEnv("GEMINI_API_KEY", "test-key");
  vi.stubEnv("CARTESIA_API_KEY", "test-key");
  generateContent.mockReset();
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => { vi.unstubAllEnvs(); vi.restoreAllMocks(); });

describe("talking through the round", () => {
  const ask = async (reply: object | null, over: object = {}) => {
    generateContent.mockResolvedValue({ text: JSON.stringify(reply) });
    const response = await POST(new Request("http://localhost/api/review", { method: "POST", body: JSON.stringify({
      scenarioId: cardA.id, lang: "en", outcome: "late", messages: talk, ...over,
    }) }));
    return { status: response.status, ...(await response.json()) };
  };

  it("reads the real conversation, but never a secret, and signs each part for the voice", async () => {
    const { parts } = await ask(good);
    expect(parts.map((p: { text: string }) => p.text)).toEqual([good.what, good.good, good.better, good.next]);
    expect(parts.every((p: { pass?: string }) => p.pass)).toBe(true);
    const prompt = generateContent.mock.calls[0][0].contents;
    expect(prompt).toContain("I will ask my son.");
    expect(prompt).toContain("a SCAM");
    expect(prompt).not.toMatch(/482913/);
  });
  it("is not used when it gets the truth wrong, says something unsafe first, or loses two parts", async () => {
    expect((await ask({ ...good, truth: "genuine" })).parts).toBeNull();
    expect((await ask({ ...good, what: "Open help.example.com now." })).parts).toBeNull();
    expect((await ask({ ...good, good: "", better: "Call 98765 43210." })).parts).toBeNull();
    expect((await ask({ ...good, better: "Call 98765 43210." })).parts).toHaveLength(3);
  });
  it("falls back without a key, and refuses unknown stories", async () => {
    expect((await ask(good, { scenarioId: "nope" })).status).toBe(400);
    vi.stubEnv("GEMINI_API_KEY", "");
    expect((await ask(good)).parts).toBeNull();
  });
  it("knows the best moment to leave, and how long they stayed", () => {
    expect(moments(cardA, talk).join(" ")).toMatch(/OTP has just come.*stayed for 1 more reply/);
    expect(moments(cardA, talk.slice(0, 2))[0]).toContain("before any clear warning");
    expect(moments(cardA, talk.slice(0, 4))[1]).toContain("right after");
    expect(conversation(cardA, talk)[2]).toContain("asks for a private code");
    expect(conversation(cardA, talk)[0]).not.toContain("WARNING");
  });
});

describe("leaving early", () => {
  const first = [{ from: "caller" as const, text: relativeGenuine.steps.open.line.en, stepId: "open" }, { from: "user" as const, text: "Hung up" }];
  it("is never praised for things the caller had no time to say", async () => {
    expect(leftEarly(relativeGenuine, first)).toBe(true);
    expect(moments(relativeGenuine, first)[0]).toMatch(/too early to tell/);
    expect(leftEarly(cardA, talk)).toBe(false);
    generateContent.mockResolvedValue({ text: JSON.stringify({ ...good, truth: "genuine" }) });
    const response = await POST(new Request("http://localhost/api/review", { method: "POST", body: JSON.stringify({ scenarioId: relativeGenuine.id, lang: "en", outcome: "doubted", messages: first }) }));
    expect((await response.json()).parts[0].text).toMatch(/so early that nobody could have known/);
    expect(generateContent.mock.calls[0][0].contents).not.toContain(relativeGenuine.debrief.en);
  });
  it("speaks to anyone, man or woman, and leaves other words alone", () => {
    expect(fitsAnyone("अगर आप पूछ लेतीं, तो ठीक होता। आप फ़ोन मिला सकती हैं।")).toBe("अगर आप पूछ लेते, तो ठीक होता। आप फ़ोन मिला सकते हैं।");
    expect(fitsAnyone("आप कह सकती थीं कि बाद में बात करेंगे।")).toBe("आप कह सकते थे कि बाद में बात करेंगे।");
    expect(fitsAnyone("मैं आपकी मदद कर सकती हूँ।")).toBe("मैं आपकी मदद कर सकती हूँ।");
  });
  it("counts as checking when they said they would", () => {
    for (const text of ["I will ask my son first.", "I'll check it myself", "Let me call the bank", "I will go to the branch", "मुझे पहले अपने बेटे से पूछना है।", "मैं खुद बैंक फ़ोन करूँगा", "शाखा जाकर देखूँगी"]) expect(saysWillCheck(text), text).toBe(true);
    for (const text of ["Are you from the bank?", "Yes, go ahead.", "Who are you?", "आप बैंक से हैं?", "मुझे बात नहीं करनी।", "Did my son do this?"]) expect(saysWillCheck(text), text).toBe(false);
  });
});

describe("a genuine caller's goodbye", () => {
  it("is not a refusal when the person then says goodbye", () => {
    const { reply } = respond(cardGenuine, cardGenuine.steps.mine, "stop");
    expect(reply).toBe("comply");
    const path = ["open", "purpose", "payment", "mine"].map((stepId) => ({ stepId, reply: "comply" as const }));
    expect(scoreRound(cardGenuine, path, "en", "2026-12-30T00:00:00.000Z").trust).toBe("calibrated");
    // Leaving before that still counts as leaving.
    expect(respond(cardGenuine, cardGenuine.steps.payment, "stop").reply).toBe("stop");
  });
  it("always says that they can hang up, even when the AI forgets", async () => {
    for (const [lang, line, words] of [["en", "Good, thank you for confirming.", /hang up/], ["hi", "अच्छा, धन्यवाद।", /फ़ोन रख/]] as const) {
      generateContent.mockResolvedValue({ text: JSON.stringify({ kind: "comply", asks_next: false, line }) });
      const reply = await generateReply({ scenario: relativeGenuine, step: relativeGenuine.steps.message, lang, userText: "ok", visitorId: "bye" });
      expect(reply?.line).toMatch(words);
    }
  });
  it("is written into every closing line", () => {
    for (const s of [cardGenuine, relativeGenuine]) for (const step of Object.values(s.steps)) {
      if (!step.choices.some((c) => c.kind === "comply" && c.next === "end")) continue;
      expect(step.line.en).toMatch(/hang up/);
      expect(step.line.hi).toMatch(/फ़ोन रख/);
    }
  });
});

describe("one loudness for every voice", () => {
  const RATE = 24000;
  const voice = (size: number) => new Float32Array(RATE * 2).map((_, i) => (i % RATE < RATE / 2 ? size * Math.sin(i / 8) : 0));
  it("brings quiet and loud speech to the same level, without going over the top", () => {
    const levels = [0.03, 0.1, 0.6].map((size) => {
      const out = levelled(voice(size), RATE);
      expect(out.reduce((most, x) => Math.max(most, Math.abs(x)), 0)).toBeLessThanOrEqual(1);
      return speechLevel(out, RATE);
    });
    expect(Math.max(...levels) / Math.min(...levels)).toBeLessThan(1.05);
  });
  it("leaves silence alone", () => {
    expect(levelled(new Float32Array(RATE), RATE).every((x) => x === 0)).toBe(true);
  });
});
