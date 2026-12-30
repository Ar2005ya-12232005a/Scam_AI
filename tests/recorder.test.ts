import { afterEach, beforeEach, expect, it, vi } from "vitest";

const RATE = 16000;
let nodes: { port: { onmessage: ((event: { data: Float32Array }) => void) | null } }[] = [];
let page: { hidden: boolean };
const fetchMock = vi.fn();
const openMicrophone = vi.fn();
const stopTrack = vi.fn();

beforeEach(() => {
  vi.useFakeTimers();
  vi.resetModules(); // A fresh page: nothing is known about the microphone yet.
  nodes = [];
  page = { hidden: false };
  class FakeContext {
    sampleRate = RATE;
    destination = {};
    audioWorklet = { addModule: async () => {} };
    resume = async () => {};
    close = async () => {};
    createMediaStreamSource = () => ({ connect() {}, disconnect() {} });
  }
  class FakeNode {
    port = { onmessage: null };
    constructor() { nodes.push(this); }
    connect() {}
    disconnect() {}
  }
  openMicrophone.mockReset().mockImplementation(async () => {
    const tracks = [{ readyState: "live", muted: false, stop: stopTrack }];
    return { getTracks: () => tracks, getAudioTracks: () => tracks };
  });
  vi.stubGlobal("window", Object.assign(globalThis, { AudioContext: FakeContext, AudioWorkletNode: FakeNode }));
  vi.stubGlobal("document", page);
  vi.stubGlobal("navigator", { mediaDevices: { getUserMedia: openMicrophone } });
  vi.stubGlobal("fetch", fetchMock.mockReset());
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const settle = () => vi.advanceTimersByTimeAsync(0);
function hear(seconds: number, loudness: number) {
  for (let i = 0; i < seconds * 25; i++) nodes.at(-1)?.port.onmessage?.({ data: new Float32Array(RATE / 25).fill(loudness) });
}
async function begin() {
  const { record, canRecord } = await import("@/components/recorder");
  const onText = vi.fn();
  const onFail = vi.fn();
  const session = record("en", { onText, onFail });
  await settle();
  return { ...session, onText, onFail, canRecord };
}
const speak = () => { hear(1, 0.01); hear(1, 0.1); hear(1, 0.01); };
const words = (text: string) => async () => Response.json({ text });

it("goes on listening after a noise without words, and then hears the person", async () => {
  fetchMock.mockImplementationOnce(words("")).mockImplementationOnce(words("Who is this?"));
  const { onText, onFail } = await begin();
  speak();
  await settle();
  expect(onFail).not.toHaveBeenCalled();
  speak();
  await settle();
  expect(onText).toHaveBeenCalledExactlyOnceWith("Who is this?");
  hear(12, 0.01);
  expect(onFail).not.toHaveBeenCalled();
});

it("stops waiting when it hears only noises", async () => {
  fetchMock.mockImplementation(words(""));
  const { onFail } = await begin();
  for (let i = 0; i < 3; i++) { speak(); await settle(); }
  expect(onFail).toHaveBeenCalledExactlyOnceWith("silence");
});

it("sends the same words again after one bad moment on the network", async () => {
  fetchMock.mockRejectedValueOnce(new Error("offline")).mockImplementationOnce(words("Hello"));
  const { onText, canRecord } = await begin();
  speak();
  await vi.advanceTimersByTimeAsync(500);
  expect(onText).toHaveBeenCalledWith("Hello");
  expect(canRecord()).toBe(true);
});

it("leaves it to the phone's own listening when our service is really down", async () => {
  fetchMock.mockImplementation(async () => new Response(null, { status: 503 }));
  const { askForMicrophone } = await import("@/components/recorder");
  await askForMicrophone(); // A call keeps the microphone open.
  const { onFail, canRecord } = await begin();
  stopTrack.mockClear();
  speak();
  await vi.advanceTimersByTimeAsync(500);
  expect(stopTrack).toHaveBeenCalled(); // The phone's own listening needs it now.
  expect(fetchMock).toHaveBeenCalledTimes(2);
  expect(onFail).toHaveBeenCalledExactlyOnceWith("silence");
  expect(canRecord()).toBe(false);
});

it("opens a microphone that gives no sound once more before giving up", async () => {
  fetchMock.mockImplementation(words("Hello"));
  const { onText, onFail } = await begin();
  await vi.advanceTimersByTimeAsync(3000);
  expect(openMicrophone).toHaveBeenCalledTimes(2);
  expect(onFail).not.toHaveBeenCalled();
  speak();
  await settle();
  expect(onText).toHaveBeenCalledWith("Hello");
});

it("tells the call when they left for another app, so that it can listen again", async () => {
  const { onFail, canRecord } = await begin();
  page.hidden = true;
  await vi.advanceTimersByTimeAsync(3000);
  expect(onFail).toHaveBeenCalledExactlyOnceWith("silence");
  expect(canRecord()).toBe(true);
});

it("uses what was said when they tap to finish, and says nothing after a cancel", async () => {
  fetchMock.mockImplementation(words("Yes"));
  const first = await begin();
  hear(1, 0.01); hear(1, 0.1);
  first.finish();
  await settle();
  expect(first.onText).toHaveBeenCalledWith("Yes");
  const second = await begin();
  speak();
  second.cancel();
  await vi.advanceTimersByTimeAsync(20000);
  expect(second.onText).not.toHaveBeenCalled();
  expect(second.onFail).not.toHaveBeenCalled();
});
