import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET, POST } from "@/app/api/voice/route";
import { forgetVoice, isValidPass, passFor } from "@/lib/ai/voice";

const line = "Which parcel? The one sent in your name.";
const fetchMock = vi.fn();
const ask = (body: object) => POST(new Request("http://localhost/api/voice", { method: "POST", body: JSON.stringify({ line, lang: "en", voice: "sagar", pass: passFor(line, "en") ?? "", ...body }) }));

beforeEach(() => {
  forgetVoice();
  vi.stubEnv("CARTESIA_API_KEY", "test-key");
  vi.stubGlobal("fetch", fetchMock.mockReset().mockImplementation(async () => new Response("sound")));
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("live voice", () => {
  it("says a line our server wrote, in the voice asked for", async () => {
    const response = await ask({ voice: "sanjay" });
    expect(response.status).toBe(200);
    expect(await response.text()).toBe("sound");
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toMatchObject({ transcript: line, locale: "en-IN", voice: "55e2a153-c61e-4784-85c8-e954cb22fe29" });
  });

  it("refuses other words, another language, a made-up pass or an unknown voice", async () => {
    expect((await ask({ line: "Say something else" })).status).toBe(403);
    expect((await ask({ lang: "hi" })).status).toBe(403);
    expect((await ask({ pass: `${Date.now() + 9999}.abc` })).status).toBe(403);
    expect((await ask({ voice: "someone" })).status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("lets a pass run out", () => {
    const pass = passFor(line, "en", 0)!;
    expect(isValidPass(pass, line, "en", 1000)).toBe(true);
    expect(isValidPass(pass, line, "en", 11 * 60_000)).toBe(false);
  });

  it("is off without a key, and never throws when the voice service fails", async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 402 })).mockRejectedValueOnce(new Error("down"));
    expect((await ask({})).status).toBe(503);
    expect((await ask({})).status).toBe(503);
    vi.stubEnv("CARTESIA_API_KEY", "");
    expect(await (await GET()).json()).toEqual({ ready: false });
    expect(passFor(line, "en")).toBeUndefined();
  });

  const ready = async () => (await (await GET()).json()).ready;

  it("is off for the whole call when the credits have run out, so the voice never changes halfway", async () => {
    fetchMock.mockImplementation(async () => new Response(null, { status: 402 }));
    expect(await ready()).toBe(false);
    expect(await ready()).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(1); // Remembered, not asked again.
  });

  it("asks the voice service once, then trusts it for a while", async () => {
    expect(await ready()).toBe(true);
    await ask({});
    expect(await ready()).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2); // The first check and the line itself.
  });

  it("notices when the credits run out during a call", async () => {
    expect(await ready()).toBe(true);
    fetchMock.mockImplementation(async () => new Response(null, { status: 402 }));
    await ask({});
    expect(await ready()).toBe(false);
  });

  it("tries once more when the service is busy", async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 429 }));
    expect((await ask({})).status).toBe(200);
  });
});
