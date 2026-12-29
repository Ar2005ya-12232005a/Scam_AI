import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { explain } from "@/components/explain";
import type { RoundResult } from "@/lib/types";
import { arrestA } from "@/scenarios/arrest-a";
import { cardGenuine } from "@/scenarios/card-genuine";

const generateContent = vi.fn();
vi.mock("@google/genai", () => ({
  GoogleGenAI: vi.fn(function GoogleGenAI() { return { models: { generateContent } }; }),
  ThinkingLevel: { MINIMAL: "MINIMAL" },
}));
const { POST } = await import("@/app/api/ask/route");

const round = (over: Partial<RoundResult> = {}): RoundResult => ({
  scenarioId: arrestA.id, lang: "en", truth: "scam", trust: "calibrated", endedBy: "stop",
  keyStepId: null, seen: ["secrecy", "fear"], missed: [], finishedAt: "2026-12-30T00:00:00.000Z", ...over,
});
const ids = (...args: Parameters<typeof explain>) => explain(...args).map((part) => part.id);

describe("what the helper says after a round", () => {
  it("says what it was, how they did, and what to watch for", () => {
    expect(ids(arrestA, round())).toEqual([`story-${arrestA.id}`, "result-spotted", "tip-secrecy"]);
  });
  it("picks the trick they missed", () => {
    expect(ids(arrestA, round({ trust: "blind", keyStepId: "x", missed: ["money_request"] }))).toEqual([`story-${arrestA.id}`, "result-fooled", "tip-money_request"]);
  });
  it("says to check first after ignoring a genuine call", () => {
    expect(ids(cardGenuine, round({ truth: "genuine", trust: "no_trust", seen: [] }))).toEqual([`story-${cardGenuine.id}`, "result-doubted", "checkFirst"]);
  });
  it("starts with the stop when a secret was caught, and never repeats the secret", () => {
    expect(ids(arrestA, round({ trust: "blind" }), "pin")).toEqual(["caught-pin", "safe", `story-${arrestA.id}`, "rule-pin"]);
  });
});

describe("questions to the helper", () => {
  const ask = async (over: object = {}) => {
    const response = await POST(new Request("http://localhost/api/ask", { method: "POST", body: JSON.stringify({
      scenarioId: arrestA.id, lang: "en", outcome: "spotted", stepIds: [arrestA.start], earlier: [], question: "How do I know if it is real?", ...over,
    }) }));
    return { status: response.status, ...(await response.json()) };
  };
  const reply = (answer: string) => generateContent.mockResolvedValue({ text: JSON.stringify({ answer }) });
  beforeEach(() => {
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    vi.stubEnv("CARTESIA_API_KEY", "test-key");
    generateContent.mockReset();
  });
  afterEach(() => vi.unstubAllEnvs());

  it("answers with a pass to say it aloud, knowing the truth of the round", async () => {
    reply("Hang up, then call the number on your card. If you lost money, call 1930.");
    const { answer, pass } = await ask();
    expect(answer).toContain("1930");
    expect(pass).toBeTruthy();
    expect(generateContent.mock.calls[0][0].contents).toContain("a SCAM");
  });
  it("drops answers with other numbers, links or real companies", async () => {
    for (const bad of ["Call 98765 43210 now.", "Open help.example.com to check.", "Ask HDFC about it."]) {
      reply(bad);
      expect((await ask()).answer).toBeNull();
    }
  });
  it("never sends a secret to the AI", async () => {
    expect((await ask({ question: "My PIN is 4821, is that all right?" })).answer).toBeNull();
    expect(generateContent).not.toHaveBeenCalled();
  });
  it("refuses unknown stories and works without a key", async () => {
    expect((await ask({ scenarioId: "nope" })).status).toBe(400);
    vi.stubEnv("GEMINI_API_KEY", "");
    expect((await ask()).answer).toBeNull();
  });
});
