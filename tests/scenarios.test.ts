import { describe, expect, it } from "vitest";
import { pickNextScenario } from "@/lib/engine";
import type { RoundResult, Scenario, Text } from "@/lib/types";
import { scenarios } from "@/scenarios";

function allText(s: Scenario): Text[] {
  return [
    s.caller,
    s.debrief,
    ...Object.values(s.steps).flatMap((step) => [
      step.line,
      ...step.choices.map((c) => c.text),
      ...(step.replayQuestion ? [step.replayQuestion] : []),
    ]),
  ];
}

it("has unique scenario ids", () => {
  expect(new Set(scenarios.map((s) => s.id)).size).toBe(scenarios.length);
});

it("mixes calls and chats, and plays every scenario", () => {
  const history: RoundResult[] = [];
  for (let i = 0; i < 24; i++) {
    const { id, truth } = pickNextScenario(history, scenarios);
    history.push({
      scenarioId: id, lang: "hi", truth, trust: "calibrated", endedBy: "stop",
      keyStepId: null, seen: [], missed: [], finishedAt: "2026-12-29T00:00:00.000Z",
    });
  }
  const channels = history.map((r) => scenarios.find((s) => s.id === r.scenarioId)?.channel);
  channels.slice(2).forEach((c, i) => {
    if (c === "call") expect(channels.slice(i, i + 2)).not.toEqual(["call", "call"]);
  });
  expect(new Set(channels.slice(0, 2)).size).toBe(2);
  expect(new Set(history.slice(0, 5).map((r) => r.scenarioId)).size).toBe(5);
  expect(new Set(history.map((r) => r.scenarioId)).size).toBe(scenarios.length);
});

describe.each(scenarios.map((s) => [s.id, s] as const))("%s", (_id, scenario) => {
  const steps = Object.entries(scenario.steps);

  it("reaches every step, and every route ends without a loop", () => {
    const reached = new Set<string>();
    const walk = (id: string, trail: string[]) => {
      expect(trail, `loop at ${id}`).not.toContain(id);
      const step = scenario.steps[id];
      expect(step, `missing step ${id}`).toBeDefined();
      expect(step.choices.length, `${id} has no choices`).toBeGreaterThan(0);
      reached.add(id);
      for (const c of step.choices) if (c.next !== "end") walk(c.next, [...trail, id]);
    };
    walk(scenario.start, []);
    expect([...reached].sort()).toEqual(steps.map(([id]) => id).sort());
  });

  it("has matching step ids and at most one choice per kind", () => {
    for (const [id, step] of steps) {
      expect(step.id).toBe(id);
      const kinds = step.choices.map((c) => c.kind);
      expect(new Set(kinds).size, id).toBe(kinds.length);
    }
  });

  it("has Hindi and English everywhere, with no links or long numbers", () => {
    for (const text of allText(scenario)) {
      expect(text.hi).toMatch(/[\u0900-\u097F]/);
      expect(text.en.trim()).not.toBe("");
      expect(text.en).not.toMatch(/[\u0900-\u097F]/);
      for (const value of Object.values(text)) {
        expect(value).not.toMatch(/https?:|www\.|\b[\w-]+\.(com|in|net|org|xyz)\b/i);
        expect(value.replace(/[\s-]/g, "")).not.toMatch(/\p{Nd}{6,}/u);
      }
    }
  });

  it("marks signals correctly for a scam or a genuine contact", () => {
    const clear = steps.filter(([, s]) => s.signal === "clear");
    if (scenario.truth === "scam") expect(clear.length).toBeGreaterThan(0);
    else expect(steps.every(([, s]) => s.signal === "none" && s.tactics.length === 0)).toBe(true);
    for (const [id, step] of clear) {
      expect(step.replayQuestion, id).toBeDefined();
      expect(step.tactics.length, id).toBeGreaterThan(0);
    }
  });

  it("branches at two or more steps", () => {
    const branching = steps.filter(([, s]) => new Set(s.choices.map((c) => c.next)).size > 1);
    expect(branching.length).toBeGreaterThanOrEqual(2);
  });
});
