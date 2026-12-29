import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { RoundResult } from "@/lib/types";

const auth = { getSession: vi.fn(), signInAnonymously: vi.fn() };
const rpc = vi.fn();
const insert = vi.fn();
const createClient = vi.fn(() => ({ auth, rpc, from: () => ({ insert }) }));
vi.mock("@supabase/supabase-js", () => ({ createClient }));

const result: RoundResult = {
  scenarioId: "arrest-a", lang: "hi", truth: "scam", trust: "blind", endedBy: "script_end",
  keyStepId: "arrest", seen: ["fear"], missed: ["fear"], finishedAt: "2026-01-01T00:00:00.000Z",
};

let family: typeof import("@/lib/family");
const store = new Map<string, string>();

beforeEach(async () => {
  vi.resetModules();
  vi.clearAllMocks();
  store.clear();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => store.set(k, v),
    removeItem: (k: string) => store.delete(k),
  });
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.test");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "key");
  auth.getSession.mockResolvedValue({ data: { session: null }, error: null });
  auth.signInAnonymously.mockResolvedValue({ error: null });
  insert.mockResolvedValue({ error: null });
  family = await import("@/lib/family");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("without Supabase settings", () => {
  it("uses labelled sample data and never connects", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    expect((await family.getFamilySummary()).isSample).toBe(true);
    expect((await family.createFamilyCode()).code).toBe("SAMPLE");
    await family.joinFamily("ANY");
    await family.saveResult(result);
    await family.stopSharing();
    expect(createClient).not.toHaveBeenCalled();
  });
});

describe("with Supabase settings", () => {
  const shareCode = () => rpc.mockReturnValueOnce({ single: async () => ({ data: { code: "ABCD2345", expires_at: "soon" }, error: null }) });

  it("does not sign anyone in just for playing or looking", async () => {
    await family.saveResult(result);
    expect(await family.getFamilySummary()).toEqual({ isSample: false, results: [] });
    await family.stopSharing();
    expect(auth.signInAnonymously).not.toHaveBeenCalled();
    expect(insert).not.toHaveBeenCalled();
  });

  it("sends rounds only between agreeing and stopping", async () => {
    shareCode();
    expect(await family.createFamilyCode()).toEqual({ code: "ABCD2345", expiresAt: "soon" });
    await family.saveResult(result);
    expect(insert).toHaveBeenCalledTimes(1);

    auth.getSession.mockResolvedValue({ data: { session: { user: { id: "me" } } }, error: null });
    rpc.mockResolvedValueOnce({ error: new Error("offline") });
    await expect(family.stopSharing()).rejects.toThrow("offline");
    await family.saveResult(result);
    expect(insert).toHaveBeenCalledTimes(1);
  });

  it("does not turn sharing on when the code could not be made", async () => {
    rpc.mockReturnValueOnce({ single: async () => ({ data: null, error: new Error("down") }) });
    await expect(family.createFamilyCode()).rejects.toThrow("down");
    await family.saveResult(result);
    expect(insert).not.toHaveBeenCalled();
  });

  it.each([["invalid", "invalid_code"], ["too_many", "too_many_tries"]])("reports %s when joining", async (data, message) => {
    rpc.mockResolvedValueOnce({ data, error: null });
    await expect(family.joinFamily("ABC")).rejects.toThrow(message);
  });

  it("starts sharing when a parent accepts a link, and remembers which one", async () => {
    rpc.mockResolvedValueOnce({ data: "ok", error: null });
    expect(family.hasAccepted("abc123")).toBe(false);
    await family.acceptInvite("abc123");
    expect(family.hasAccepted("abc123")).toBe(true);
    expect(family.hasAccepted("other1")).toBe(false);
    await family.saveResult(result);
    expect(insert).toHaveBeenCalledTimes(1);
    await family.stopSharing();
    expect(family.hasAccepted("abc123")).toBe(false);
  });

  it.each([["invalid", "invalid_invite"], ["own", "own_invite"]])("shares nothing when a link is %s", async (data, message) => {
    rpc.mockResolvedValueOnce({ data, error: null });
    await expect(family.acceptInvite("abc123")).rejects.toThrow(message);
    expect(family.isSharing()).toBe(false);
  });
});

describe("the child's report", () => {
  const KEY = "a".repeat(32);
  const signedIn = () => auth.getSession.mockResolvedValue({ data: { session: { user: { id: "me" } } }, error: null });

  it("asks for nothing when this browser never sent a link", async () => {
    expect((await family.getFamilyReport()).status).toBe("none");
    expect(rpc).not.toHaveBeenCalled();
  });

  it("remembers a private link that works, and forgets one that does not", async () => {
    rpc.mockResolvedValueOnce({ data: { status: "waiting", at: "soon" }, error: null });
    expect(await family.getFamilyReport(KEY)).toMatchObject({ status: "waiting", total: 0, results: [] });
    expect(family.savedReportKey()).toBe(KEY);
    rpc.mockResolvedValueOnce({ data: { status: "invalid" }, error: null });
    expect((await family.getFamilyReport()).status).toBe("invalid");
    expect(rpc).toHaveBeenLastCalledWith("family_report", { report_key: KEY });
    expect(family.savedReportKey()).toBeNull();
  });

  it("drops someone else's link when this phone sends an invite of its own, but keeps its own", async () => {
    signedIn();
    const invite = () => rpc.mockReturnValueOnce({ single: async () => ({ data: { token: "t", expires_at: "soon" }, error: null }) });
    rpc.mockResolvedValueOnce({ data: { status: "none" }, error: null });
    await family.getFamilyReport(KEY);
    invite();
    await family.createInvite();
    expect(family.savedReportKey()).toBeNull();
    rpc.mockResolvedValueOnce({ data: KEY, error: null });
    await family.createReportKey();
    invite();
    await family.createInvite();
    expect(family.savedReportKey()).toBe(KEY);
  });
});

describe("the report's words", () => {
  it("put money first, and fit how the round went", async () => {
    const { adviceFor, mainAdvice, sayThis } = await import("@/components/reportWords");
    expect(adviceFor({ ...result, seen: ["secrecy", "money_request"], missed: ["secrecy", "money_request"] })).toBe(sayThis.money_request);
    expect(mainAdvice([{ ...result, missed: ["fear"] }, { ...result, missed: ["fear", "money_request"] }])).toBe(sayThis.fear);
    expect(adviceFor({ ...result, trust: "calibrated", endedBy: "stop", keyStepId: null, missed: [] })).toBe(sayThis.praise);
    expect(adviceFor({ ...result, truth: "genuine", trust: "calibrated", missed: [] })).toBe(sayThis.trusted);
    expect(adviceFor({ ...result, truth: "genuine", trust: "no_trust", missed: [] })).toBe(sayThis.doubted);
  });
  it("cover every story in both languages", async () => {
    const { stories } = await import("@/components/reportWords");
    const { scenarios } = await import("@/scenarios");
    for (const s of scenarios) expect(stories[s.id]?.en && stories[s.id]?.hi, s.id).toBeTruthy();
  });
});
