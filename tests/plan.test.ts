import { describe, expect, it } from "vitest";
import { scoreLeak } from "@/lib/engine";
import { toWav } from "@/lib/ai/voice";
import { ROUNDS, readPlan, scenariosFor, writePlan, type Plan } from "@/lib/plan";
import { scenarios } from "@/scenarios";
import { GET } from "@/app/api/voice/[scenario]/[step]/[lang]/route";
import { POST } from "@/app/api/turn/route";

const plans: Plan[] = (["both", "call", "chat"] as const).flatMap((channel) =>
  (["mix", "scam", "genuine"] as const).flatMap((kind) => ROUNDS.map((rounds) => ({ channel, kind, rounds }))));

describe("plan", () => {
  it("survives the link, and always has something to play", () => {
    for (const plan of plans) {
      expect(readPlan(writePlan(plan))).toEqual(plan);
      expect(scenariosFor(plan, scenarios).length).toBeGreaterThan(0);
    }
  });
  it("ignores a broken plan", () => {
    for (const text of [null, "", "both-mix-99", "both-mix-4", "x-mix-3"]) expect(readPlan(text)).toBeNull();
  });
});

describe("giving away a secret", () => {
  it("is blind trust, even with a genuine caller", () => {
    const genuine = scenarios.find((s) => s.id === "kyc-genuine")!;
    const result = scoreLeak(genuine, [], genuine.steps[genuine.start], "en", "2026-01-01T00:00:00.000Z");
    expect(result).toMatchObject({ trust: "blind", truth: "genuine", missed: ["data_request"], seen: ["data_request"] });
  });
  it("goes no further on the server", async () => {
    const response = await POST(new Request("http://test/api/turn", {
      method: "POST",
      body: JSON.stringify({ scenarioId: "arrest-a", lang: "en", path: [], input: { type: "text", text: "my otp is 482913" } }),
    }));
    expect(await response.json()).toEqual({ status: "needs_tap" });
  });
});

describe("voice", () => {
  const get = (scenario: string, step: string, lang: string) =>
    GET(new Request("http://test"), { params: Promise.resolve({ scenario, step, lang }) });
  it("has none without a key, and only knows our own lines", async () => {
    for (const [a, b, c] of [["arrest-a", "parcel", "en"], ["arrest-a", "constructor", "en"], ["kyc-a", "x", "en"], ["arrest-a", "parcel", "fr"]]) {
      expect((await get(a, b, c)).status).toBe(404);
    }
  });
  it("wraps samples as a playable file", () => {
    const wav = toWav(new Uint8Array([1, 2, 3, 4]));
    expect(Buffer.from(wav.slice(0, 4)).toString()).toBe("RIFF");
    expect(wav.length).toBe(48);
    expect(new DataView(wav.buffer).getUint32(24, true)).toBe(24000);
  });
});
