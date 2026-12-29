import { describe, expect, it } from "vitest";
import { pickNextScenario, scoreRound, trustPosition, weakestTactic } from "@/lib/engine";
import type { PathEntry, ReplyKind, RoundResult, Scenario, Step, Tactic, Trust } from "@/lib/types";

const text = { hi: "क", en: "a" };

function step(id: string, next: string, signal: Step["signal"], tactics: Tactic[] = []): Step {
  return {
    id, line: text, signal, tactics,
    choices: [
      { kind: "comply", text, next },
      { kind: "question", text, next },
      { kind: "resist", text, next },
    ],
  };
}

function scenario(id: string, over: Partial<Scenario> = {}, steps: Step[] = [step("one", "end", "clear", ["fear"])]): Scenario {
  return {
    id, family: "arrest", truth: "scam", channel: "chat", caller: text, debrief: text,
    start: steps[0].id, steps: Object.fromEntries(steps.map((s) => [s.id, s])), ...over,
  };
}

const scam = scenario("scam", {}, [
  step("hello", "threat", "soft", ["authority"]),
  step("threat", "pay", "clear", ["fear", "secrecy"]),
  step("pay", "last", "clear", ["money_request", "fear"]),
  step("last", "end", "clear", ["urgency"]),
]);
const genuine = scenario("genuine", { truth: "genuine" }, [step("hi", "bye", "none"), step("bye", "end", "none")]);

function play(s: Scenario, ...replies: ReplyKind[]): RoundResult {
  const ids = Object.keys(s.steps);
  const path: PathEntry[] = replies.map((reply, i) => ({ stepId: ids[i], reply }));
  return scoreRound(s, path, "en", "2026-01-01T00:00:00.000Z");
}

describe("scoreRound on a scam", () => {
  it.each(["stop", "verify"] as const)("gives full credit for %s at the very first message", (reply) => {
    expect(play(scam, reply)).toMatchObject({ trust: "calibrated", keyStepId: null, seen: [], missed: [], endedBy: reply });
  });

  it("counts leaving at a clear step as seen, not missed", () => {
    expect(play(scam, "question", "stop")).toMatchObject({ trust: "calibrated", keyStepId: null, seen: ["fear", "secrecy"], missed: [] });
  });

  it("marks the first clear step carried on past, whatever the reply", () => {
    for (const reply of ["comply", "question", "resist"] as const) {
      expect(play(scam, "comply", reply, "verify")).toMatchObject({
        trust: "calibrated", keyStepId: "threat",
        seen: ["fear", "secrecy", "money_request"], missed: ["fear", "secrecy"],
      });
    }
  });

  it("is blind trust to agree to a harmful request, even when they stop later", () => {
    expect(play(scam, "resist", "resist", "comply", "stop").trust).toBe("blind");
  });

  it("is blind trust to obey to the end, but not to refuse to the end", () => {
    expect(play(scam, "resist", "resist", "resist", "comply").trust).toBe("blind");
    expect(play(scam, "resist", "resist", "resist", "resist")).toMatchObject({ trust: "calibrated", keyStepId: "threat" });
  });

  it("refuses to score an unfinished round", () => {
    expect(() => play(scam, "comply")).toThrow();
    expect(() => play(scam)).toThrow();
  });
});

describe("scoreRound on a genuine contact", () => {
  it("is no trust only when it is ignored", () => {
    expect(play(genuine, "stop").trust).toBe("no_trust");
    expect(play(genuine, "resist", "stop").trust).toBe("no_trust");
    expect(play(genuine, "verify").trust).toBe("calibrated");
    expect(play(genuine, "resist", "comply")).toMatchObject({ trust: "calibrated", keyStepId: null, seen: [], missed: [] });
  });
});

const round = (over: Partial<RoundResult> = {}): RoundResult => ({
  scenarioId: "x", lang: "en", truth: "scam", trust: "calibrated", endedBy: "stop",
  keyStepId: null, seen: [], missed: [], finishedAt: "2026-01-01T00:00:00.000Z", ...over,
});
const saw = (seen: Tactic[], missed: Tactic[] = []) => round({ seen, missed });

describe("weakestTactic", () => {
  it("is null with no history or no misses", () => {
    expect(weakestTactic([])).toBeNull();
    expect(weakestTactic([saw(["fear"])])).toBeNull();
  });

  it("uses the share missed, not the count", () => {
    expect(weakestTactic([saw(["fear"], ["fear"]), saw(["fear"], ["fear"]), saw(["fear", "guilt"], ["guilt"])])).toBe("guilt");
  });

  it("breaks ties by the most recent miss", () => {
    expect(weakestTactic([saw(["fear"], ["fear"]), saw(["guilt"], ["guilt"])])).toBe("guilt");
    expect(weakestTactic([saw(["guilt"], ["guilt"]), saw(["fear"], ["fear"])])).toBe("fear");
  });

  it("forgets rounds older than the last 10", () => {
    expect(weakestTactic([saw(["fear"], ["fear"]), ...Array.from({ length: 10 }, () => saw(["fear"]))])).toBeNull();
  });
});

describe("pickNextScenario", () => {
  const arrest = scenario("arrest-a", { family: "arrest" });
  const kycA = scenario("kyc-a", { family: "kyc" }, [step("one", "end", "clear", ["data_request"])]);
  const kycB = scenario("kyc-b", { family: "kyc" }, [step("one", "end", "clear", ["data_request"])]);
  const kycReal = scenario("kyc-genuine", { family: "kyc", truth: "genuine" }, [step("one", "end", "none")]);
  const cardReal = scenario("card-genuine", { family: "card", truth: "genuine" }, [step("one", "end", "none")]);
  const all = [cardReal, kycA, arrest, kycB, kycReal];
  const played = (s: Scenario, over: Partial<RoundResult> = {}) => round({ scenarioId: s.id, truth: s.truth, ...over });

  it("starts with arrest-a, or any scam without it", () => {
    expect(pickNextScenario([], all).id).toBe("arrest-a");
    expect(pickNextScenario([], [cardReal, kycB]).id).toBe("kyc-b");
  });

  it("follows a scam with its genuine twin when one is due", () => {
    expect(pickNextScenario([played(arrest), played(kycA)], all).id).toBe("kyc-genuine");
  });

  it("uses any genuine contact when there is no twin", () => {
    expect(pickNextScenario([played(arrest)], all).id).toBe("card-genuine");
  });

  it("takes turns between calls and chats", () => {
    const call = (s: Scenario): Scenario => ({ ...s, channel: "call" });
    const mixed = [call(cardReal), call(arrest), call(scenario("arrest-b", { family: "arrest" })), kycA, kycB, kycReal];
    expect(pickNextScenario([played(arrest)], mixed).id).toBe("kyc-genuine");
    expect(pickNextScenario([played(arrest), played(kycReal)], mixed).id).toBe("arrest-b");
    const missed = { seen: ["fear"], missed: ["fear"] } satisfies Partial<RoundResult>;
    expect(pickNextScenario([played(kycReal), played(arrest, missed)], mixed).channel).toBe("chat");
  });

  it("targets the weakest tactic", () => {
    const history = [played(kycA, { seen: ["data_request"], missed: ["data_request"] }), played(kycReal)];
    expect(pickNextScenario(history, all).id).toBe("kyc-b");
  });

  it("prefers the scenario played longest ago", () => {
    const missed = { seen: ["data_request"], missed: ["data_request"] } satisfies Partial<RoundResult>;
    expect(pickNextScenario([played(kycB, missed), played(kycA, missed), played(kycReal)], all).id).toBe("kyc-b");
  });

  it("never repeats the last round, unless it is the only one", () => {
    expect(pickNextScenario([played(arrest), played(kycReal), played(arrest)], [arrest, kycReal]).id).toBe("kyc-genuine");
    expect(pickNextScenario([played(arrest)], [arrest]).id).toBe("arrest-a");
  });

  it("copes with a saved round whose scenario no longer exists", () => {
    expect(pickNextScenario([round({ scenarioId: "removed" })], all).truth).toBe("genuine");
    expect(() => pickNextScenario([], [])).toThrow();
  });

  it("over a long run, never repeats and always includes a genuine contact in 3", () => {
    const history: RoundResult[] = [];
    for (let i = 0; i < 40; i++) {
      const next = pickNextScenario(history, all);
      expect(next.id).not.toBe(history.at(-1)?.scenarioId);
      history.push(played(next, next.truth === "scam" ? { seen: ["fear"], missed: ["fear"] } : {}));
      if (i >= 2) expect(history.slice(-3).some((r) => r.truth === "genuine")).toBe(true);
    }
    expect(new Set(history.map((r) => r.scenarioId))).toContain("card-genuine");
  });
});

describe("trustPosition", () => {
  const at = (...trust: Trust[]) => trustPosition(trust.map((t) => round({ trust: t })));

  it("is calibrated with no history or no mistakes", () => {
    expect(at()).toBe(0);
    expect(at("calibrated", "calibrated")).toBe(0);
  });

  it("reaches either end, and moves back with practice", () => {
    expect(at("blind")).toBe(-1);
    expect(at("no_trust")).toBe(1);
    expect(at("blind", "calibrated")).toBe(-0.5);
  });

  it("does not let opposite mistakes cancel out", () => {
    expect(at("blind", "no_trust")).toBe(0.5);
    expect(at("no_trust", "blind")).toBe(-0.5);
    expect(at("blind", "blind", "no_trust")).toBeCloseTo(-2 / 3);
  });

  it("looks at the last 5 rounds only", () => {
    expect(at("blind", "calibrated", "calibrated", "calibrated", "calibrated", "calibrated")).toBe(0);
  });
});
