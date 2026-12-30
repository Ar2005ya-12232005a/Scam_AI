import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createSpeaker } from "@/components/speaker";
import { scenarios } from "@/scenarios";

const scenario = scenarios.find((s) => s.id === "arrest-a")!;
const first = scenario.steps[scenario.start];
const next = Object.values(scenario.steps).find((step) => step.id !== first.id)!;
const asked: string[] = [];
let service: () => Promise<Response>;

beforeEach(() => {
  vi.useFakeTimers();
  asked.length = 0;
  service = async () => new Response("live");
  vi.stubGlobal("window", { setTimeout, clearTimeout });
  vi.stubGlobal("Audio", class { pause() {} async play() {} });
  // The blob's address tells us which sound it is.
  vi.spyOn(URL, "createObjectURL").mockImplementation((blob) => `blob:${(blob as Blob).size}`);
  vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    asked.push(`${init?.method ?? "GET"} ${url}`);
    if (init) return service();
    if (url.startsWith("/api/voice")) return Response.json({ ready: true, pass: "pass" });
    return new Response(url.includes("openings") ? "recorded-before" : "backup-recording");
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
const size = (sound: string) => `blob:${sound.length}`;

it("makes the first line live while the phone rings, once", async () => {
  const speaker = createSpeaker(scenario.id, "en");
  speaker.prepare(first);
  await vi.advanceTimersByTimeAsync(10);
  expect((await speaker.find(first, first.line.en)).url).toBe(size("live"));
  expect(speaker.isLive()).toBe(true);
  expect(asked.filter((a) => a.startsWith("POST"))).toHaveLength(1);
});

it("keeps to one recorded voice for the whole call when there are no credits", async () => {
  service = async () => new Response(null, { status: 503 });
  const speaker = createSpeaker(scenario.id, "en");
  speaker.prepare(first);
  await vi.advanceTimersByTimeAsync(10);
  expect((await speaker.find(first, first.line.en)).url).toBe(size("backup-recording"));
  expect((await speaker.find(next, "Any words", "pass")).url).toBe(size("backup-recording"));
  expect(speaker.isLive()).toBe(false);
});

it("starts with the same voice's own recording when the live one is slow, then goes on live", async () => {
  service = () => new Promise(() => {});
  const speaker = createSpeaker(scenario.id, "en");
  speaker.prepare(first);
  const opening = speaker.find(first, first.line.en);
  await vi.advanceTimersByTimeAsync(3600);
  expect((await opening).url).toBe(size("recorded-before"));
  service = async () => new Response("live");
  expect((await speaker.find(next, "Any words", "pass")).url).toBe(size("live"));
});
