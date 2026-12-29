import { describe, expect, it } from "vitest";
import { guessReply } from "@/lib/ai/guess";
import { scenarios } from "@/scenarios";

const parcel = scenarios.find((s) => s.id === "arrest-a")!.steps.parcel;

describe("guessReply", () => {
  it("recognises every written reply", () => {
    const wrong = scenarios.flatMap((s) => Object.values(s.steps).flatMap((step) => step.choices.flatMap((c) =>
      [c.text.hi, c.text.en].filter((text) => guessReply(step, text) !== c.kind))));
    expect(wrong).toEqual([]);
  });

  it.each([
    ["yes sir", "comply"], ["जी हाँ, बताइए", "comply"], ["ok I am sending", "comply"],
    ["who are you?", "question"], ["आप कौन बोल रहे हैं", "question"], ["I don't understand", "question"], ["hmm", "question"],
    ["this is a fraud", "resist"], ["मैं नहीं मानता", "resist"], ["no", "resist"],
    ["please don't arrest me", "comply"], ["मैं कॉल नहीं काटूँगा", "comply"],
    ["I am hanging up", "stop"], ["I am hanging up and will call my bank", "verify"],
  ])("understands %s", (text, kind) => {
    expect(guessReply(parcel, text)).toBe(kind);
  });

  it("only gives replies the step offers", () => {
    for (const s of scenarios) for (const step of Object.values(s.steps)) {
      for (const text of ["hmm", "why?", "no", "yes"]) expect(step.choices.map((c) => c.kind)).toContain(guessReply(step, text));
    }
  });
});
