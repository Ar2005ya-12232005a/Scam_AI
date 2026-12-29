import { describe, expect, it } from "vitest";
import { POST } from "@/app/api/turn/route";
import { resolvePath, scoreRound } from "@/lib/engine";
import type { PathEntry, TurnRequest } from "@/lib/types";
import { arrestA } from "@/scenarios/arrest-a";
import { kycGenuine } from "@/scenarios/kyc-genuine";

const now = "2026-12-28T00:00:00.000Z";

async function turn(body: unknown) {
  const response = await POST(new Request("http://localhost/api/turn", { method: "POST", body: JSON.stringify(body) }));
  return { status: response.status, body: await response.json() };
}

const request = (path: PathEntry[], input: TurnRequest["input"]): TurnRequest => ({ scenarioId: "arrest-a", lang: "hi", path, input });

describe("engine", () => {
  it("rejects a path that does not match the scenario", () => {
    expect(() => resolvePath(arrestA, [{ stepId: "money", reply: "comply" }])).toThrow();
    expect(() => resolvePath(arrestA, [{ stepId: "parcel", reply: "stop" }, { stepId: "arrest", reply: "comply" }])).toThrow();
  });

  it("marks the first clear step the user carried on past", () => {
    const path: PathEntry[] = [
      ...["hello", "sent", "papers"].map((stepId) => ({ stepId, reply: "comply" as const })),
      { stepId: "parcel", reply: "question" },
      { stepId: "arrest", reply: "comply" },
      { stepId: "secrecy", reply: "verify" },
    ];
    expect(scoreRound(arrestA, path, "hi", now)).toMatchObject({ keyStepId: "arrest", trust: "calibrated" });
  });

  it("scores genuine contacts: checking is right, ignoring is no trust", () => {
    const score = (reply: "stop" | "verify" | "comply") => scoreRound(kycGenuine, [{ stepId: "reminder", reply }], "en", now).trust;
    expect(score("verify")).toBe("calibrated");
    expect(score("comply")).toBe("calibrated");
    expect(score("stop")).toBe("no_trust");
  });
});

describe("POST /api/turn", () => {
  it("moves to the next scripted line", async () => {
    const { body } = await turn(request([], { type: "tap", kind: "comply" }));
    expect(body).toMatchObject({ status: "next", stepId: "sent", source: "script", line: arrestA.steps.sent.line.hi });
  });

  it("ends when the user hangs up to check", async () => {
    const { body } = await turn(request([], { type: "tap", kind: "verify" }));
    expect(body).toEqual({ status: "ended", reply: "verify", endedBy: "verify" });
  });

  it("rejects bad requests", async () => {
    expect((await turn({})).status).toBe(400);
    expect((await turn({ ...request([], { type: "tap", kind: "comply" }), scenarioId: "nope" })).status).toBe(400);
    expect((await turn(request([{ stepId: "money", reply: "comply" }], { type: "tap", kind: "comply" }))).status).toBe(400);
  });
});
