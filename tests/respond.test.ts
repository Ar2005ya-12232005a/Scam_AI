import { describe, expect, it } from "vitest";
import { follow } from "@/components/reply";
import { asksForCode } from "@/components/PracticeSms";
import { explain } from "@/components/explain";
import { respond, resolvePath, scoreLeak } from "@/lib/engine";
import { findSecret, saysCode } from "@/lib/secrets";
import type { PathEntry, Step } from "@/lib/types";
import { scenarios } from "@/scenarios";
import { arrestA } from "@/scenarios/arrest-a";
import { cardA } from "@/scenarios/card-a";
import { cardGenuine } from "@/scenarios/card-genuine";

const at = (scenario: typeof arrestA, step: string, said: Parameters<typeof respond>[2], more = {}) => {
  const { stayed, position, reply } = respond(scenario, scenario.steps[step], said, more);
  return position.status === "ended" ? `ended ${reply}` : `${stayed ? "stays" : "goes"} ${position.step.id}`;
};

describe("where a reply leads", () => {
  it("answers questions before pushing the story on", () => {
    expect(at(arrestA, "parcel", "question")).toBe("stays parcel");
    expect(at(arrestA, "parcel", "question", { stays: 2 })).toBe("goes arrest");
    expect(at(arrestA, "parcel", "question", { asksNext: true })).toBe("goes arrest");
    expect(at(arrestA, "parcel", "question", { canAnswer: false })).toBe("goes arrest");
  });
  it("pushes harder on a refusal, and moves on when they agree", () => {
    expect(at(arrestA, "parcel", "resist")).toBe("goes warrant");
    expect(at(arrestA, "parcel", "comply")).toBe("goes arrest");
  });
  it("never lets a scam end because they said goodbye", () => {
    expect(at(arrestA, "parcel", "stop")).toBe("stays parcel");
    expect(at(arrestA, "last", "verify", { stays: 11 })).toBe("stays last");
  });
  it("ends when they give in", () => expect(at(arrestA, "last", "comply")).toBe("ended comply"));
  it("lets a genuine caller say goodbye", () => {
    expect(at(cardGenuine, "open", "verify")).toBe("ended verify");
    expect(at(cardGenuine, "close", "question")).toBe("stays close");
    expect(at(cardGenuine, "close", "resist")).toBe("ended resist");
  });
});

it.each(scenarios.map((s) => [s.id, s] as const))("%s always answers, and ends even if someone refuses forever", (_id, scenario) => {
  for (const kind of ["question", "resist", "stop", "verify", "comply"] as const) {
    let step: Step = scenario.steps[scenario.start];
    let stays = 0;
    const path: PathEntry[] = [];
    for (let i = 0; ; i++) {
      expect(i, `${kind} never ends`).toBeLessThan(60);
      const answer = follow(scenario, step, "hi", kind, stays);
      if (answer.status === "ended") {
        path.push({ stepId: step.id, reply: answer.reply });
        break;
      }
      expect(answer.line.trim()).not.toBe("");
      if (answer.stayed) { stays += 1; continue; }
      path.push({ stepId: step.id, reply: answer.reply });
      step = answer.step;
      stays = 0;
    }
    expect(resolvePath(scenario, path).status).toBe("ended");
    expect(path.length).toBeLessThanOrEqual(30);
  }
});

describe("the practice OTP", () => {
  it("appears only in scams that ask for one", () => {
    expect(scenarios.filter((s) => Object.values(s.steps).some(asksForCode)).map((s) => s.id).sort()).toEqual(["card-a", "kyc-a", "kyc-b"]);
  });
  it("is recognised however it is said", () => {
    for (const said of ["482913", "It is 48 29 13", "four eight two nine one three", "चार आठ दो नौ एक तीन", "४८२९१३", "4829"]) expect(saysCode(said, "482913"), said).toBe(true);
    for (const said of ["I will not tell you", "771204", "24,000 rupees"]) expect(saysCode(said, "482913"), said).toBe(false);
  });
  it("still stops a real one", () => expect(findSecret("My OTP is 771204", true)).toBe("otp"));
  it("is explained afterwards as made up", () => {
    const round = scoreLeak(cardA, [], cardA.steps.code, "en", "2026-12-30T00:00:00.000Z");
    expect(explain(cardA, round, "practice").map((s) => s.id)).toEqual(["gaveCode", "story-card-a", "rule-otp"]);
  });
});
