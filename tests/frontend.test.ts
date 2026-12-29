import { afterEach, describe, expect, it, vi } from "vitest";
import { canShareRound } from "@/components/invite";
import { listen } from "@/components/listen";
import { answerTo, follow } from "@/components/reply";
import { createSpeaker } from "@/components/speaker";
import { scenarios } from "@/scenarios";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("frontend sharing consent", () => {
  it("keeps private practice local even on an already linked phone", () => {
    const storage = new Map([["scam-vaccine:sharing", "on"], ["scam-vaccine:invite", "familyA"]]);
    vi.stubGlobal("localStorage", { getItem: (key: string) => storage.get(key) });
    expect(canShareRound("familyA", false)).toBe(true);
    expect(canShareRound("familyB", false)).toBe(false);
    expect(canShareRound("familyB", true)).toBe(false);
    expect(canShareRound("familyA", true)).toBe(false);
    expect(canShareRound(undefined, true)).toBe(false);
    storage.clear();
    expect(canShareRound("familyA", false)).toBe(false);
  });

  it("fails closed when the browser blocks storage", () => {
    vi.stubGlobal("localStorage", { getItem() { throw new Error("blocked"); } });
    expect(canShareRound("familyA", false)).toBe(false);
    expect(canShareRound(undefined, false)).toBe(false);
  });
});

describe("practice fallbacks", () => {
  it("uses the local branch when the server returns a stale step", async () => {
    vi.stubGlobal("window", globalThis);
    const scenario = scenarios[0];
    const step = scenario.steps[scenario.start];
    const choice = step.choices[0];
    vi.stubGlobal("fetch", async () => Response.json({
      status: "next", stepId: "obsolete", line: "stale", reply: choice.kind,
    }));
    expect(await answerTo(scenario, step, "en", [], "test", { chosen: choice.kind }))
      .toEqual(follow(scenario, step, "en", choice.kind));
  });

  it("returns control if speech recognition cannot be constructed", () => {
    vi.useFakeTimers();
    vi.stubGlobal("window", { setTimeout, clearTimeout, SpeechRecognition: class {
      constructor() { throw new Error("disabled"); }
    } });
    const onFail = vi.fn();
    listen("hi", { onText: vi.fn(), onFail });
    vi.runAllTimers();
    expect(onFail).toHaveBeenCalledWith("blocked");
  });

  it("keeps the words heard before the microphone reports an error", () => {
    vi.stubGlobal("window", { setTimeout, clearTimeout, SpeechRecognition: class {
      onresult = (event: object) => event;
      onerror = (event: object) => event;
      start() {
        this.onresult({ results: [[{ transcript: "who is this" }]] });
        this.onerror({ error: "network" });
      }
      abort() {}
    } });
    const onText = vi.fn();
    const onFail = vi.fn();
    listen("en", { onText, onFail });
    expect(onText).toHaveBeenCalledWith("who is this");
    expect(onFail).not.toHaveBeenCalled();
  });

  it("stops an unresponsive microphone once, even if abort fails", () => {
    vi.useFakeTimers();
    vi.stubGlobal("window", { setTimeout, clearTimeout, SpeechRecognition: class {
      start() {}
      abort() { throw new Error("closed"); }
    } });
    const onFail = vi.fn();
    const cancel = listen("en", { onText: vi.fn(), onFail });
    vi.runAllTimers();
    cancel();
    expect(onFail).toHaveBeenCalledTimes(1);
  });

  it("falls back to captions if audio playback stalls without an end event", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("window", { setTimeout, clearTimeout });
    vi.stubGlobal("Audio", class { pause() {} async play() {} });
    const speaker = createSpeaker("test", "en");
    const playing = speaker.play({ text: "test", url: "blob:test" });
    await vi.runAllTimersAsync();
    expect(await playing).toBe("silent");
    speaker.dispose?.();
  });
});
