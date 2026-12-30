import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/listen/route";
import { createEar, toWav } from "@/components/recorder";

const RATE = 48000;
/** Feeds seconds of sound at a loudness, 25 pieces a second, until the ear decides. */
function play(ear: ReturnType<typeof createEar>, seconds: number, loudness: number) {
  for (let i = 0; i < seconds * 25; i++) {
    const now = ear.hear(new Float32Array(RATE / 25).map((_, n) => (n % 2 ? loudness : -loudness)));
    if (now !== "listening") return now;
  }
  return "listening";
}

describe("knowing when someone has finished talking", () => {
  it("waits, hears a short reply, and stops after the pause", () => {
    const ear = createEar(RATE);
    expect(play(ear, 3, 0.001)).toBe("listening");
    expect(play(ear, 0.4, 0.05)).toBe("listening");
    expect(play(ear, 3, 0.001)).toBe("done");
    // The quiet start is cut off, but not the first word.
    expect(ear.said()!.length / RATE).toBeGreaterThan(1.5);
    expect(ear.said()!.length / RATE).toBeLessThan(2);
  });

  it("hears a quiet voice, and lets people pause for a moment", () => {
    const ear = createEar(RATE);
    play(ear, 1, 0.0008);
    expect(play(ear, 1, 0.008)).toBe("listening");
    expect(play(ear, 0.7, 0.0008)).toBe("listening");
    expect(play(ear, 1, 0.008)).toBe("listening");
    expect(play(ear, 2, 0.0008)).toBe("done");
  });

  it("hears a voice over a steady fan", () => {
    const ear = createEar(RATE);
    play(ear, 0.2, 0.003);
    play(ear, 1, 0.05);
    expect(play(ear, 2, 0.003)).toBe("done");
  });

  it.each([0.01, 0.02, 0.04])("waits for the person in a noisy room (%f), however long they take to answer", (noise) => {
    for (const wait of [1, 4, 8]) {
      const ear = createEar(RATE);
      expect(play(ear, wait, noise)).toBe("listening");
      expect(play(ear, 1, noise * 5)).toBe("listening");
      expect(play(ear, 2, noise)).toBe("done");
      expect(ear.said()!.length / RATE).toBeLessThan(2.6); // Their words, not the noise before them.
    }
    expect(play(createEar(RATE), 11, noise)).toBe("silence");
  });

  it("hears someone who starts talking at once", () => {
    const ear = createEar(RATE);
    expect(play(ear, 0.5, 0.05)).toBe("listening");
    expect(play(ear, 2, 0.004)).toBe("done");
    expect(ear.said()!.length / RATE).toBeGreaterThan(1.3);
  });

  it("does not take silence or one click for a reply", () => {
    const ear = createEar(RATE);
    play(ear, 1, 0.001);
    play(ear, 0.04, 0.3);
    expect(play(ear, 11, 0.001)).toBe("silence");
    expect(ear.said()).toBeNull();
  });
});

describe("turning a recorded reply into text", () => {
  const fetchMock = vi.fn();
  const wav = () => toWav(new Float32Array(RATE).fill(0.1), RATE);
  const ask = (body: BodyInit, lang = "hi") => POST(new Request(`http://localhost/api/listen?lang=${lang}`, { method: "POST", body }));
  beforeEach(() => {
    vi.stubEnv("CARTESIA_API_KEY", "test-key");
    vi.stubGlobal("fetch", fetchMock.mockReset().mockImplementation(async () => Response.json({ text: " हाँ " })));
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("makes a small 16 kHz file", () => {
    const view = new DataView(wav());
    expect(view.getUint32(24, true)).toBe(16000);
    expect(view.byteLength).toBe(44 + 32000);
  });

  it("returns the words, in the language asked for", async () => {
    expect(await (await ask(wav())).json()).toEqual({ text: "हाँ" });
    expect(fetchMock.mock.calls[0][1].body.get("language")).toBe("hi");
  });

  it("tries once more when the service is busy", async () => {
    fetchMock.mockImplementationOnce(async () => new Response(null, { status: 429 }));
    expect((await ask(wav())).status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("refuses anything that is not a short recording", async () => {
    expect((await ask("hello, this is not a recording, only a long line of text")).status).toBe(400);
    expect((await ask(wav(), "fr")).status).toBe(400);
    expect((await ask(new ArrayBuffer(900_000))).status).toBe(413);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("says so when it cannot listen, so the phone can", async () => {
    fetchMock.mockImplementation(async () => new Response(null, { status: 500 }));
    expect((await ask(wav())).status).toBe(503);
    vi.stubEnv("CARTESIA_API_KEY", "");
    expect((await ask(wav())).status).toBe(503);
  });
});
