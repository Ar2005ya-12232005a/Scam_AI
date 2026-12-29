import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { FamilyCode, FamilySummary, RoundResult } from "@/lib/types";
import { sampleSummary } from "./sample";

/**
 * Family sharing. Call from the browser only. The rules that protect the data
 * live in supabase/schema.sql and invites.sql, not here.
 *
 * Every function rejects with an Error on failure. joinFamily uses the messages
 * "invalid_code" and "too_many_tries"; acceptInvite uses "invalid_invite" and "own_invite". Without Supabase settings, sample data is used.
 */

const SHARING_KEY = "scam-vaccine:sharing";
const INVITE_KEY = "scam-vaccine:invite";

let client: SupabaseClient | null = null;

/** Null when the project has no Supabase settings. */
function getClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  client ??= createClient(url, key);
  return client;
}

async function currentUserId(supabase: SupabaseClient): Promise<string | null> {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  return data.session?.user.id ?? null;
}

/** Only for people who choose to share or join: sign-ins are limited per network. */
async function signIn(supabase: SupabaseClient): Promise<void> {
  if (await currentUserId(supabase)) return;
  const { error } = await supabase.auth.signInAnonymously();
  if (error) throw error;
}

/** Parent: whether finished rounds are being shared from this phone. */
export function isSharing(): boolean {
  try {
    return localStorage.getItem(SHARING_KEY) === "on";
  } catch {
    return false;
  }
}

function setSharing(on: boolean): void {
  try {
    if (on) localStorage.setItem(SHARING_KEY, "on");
    else localStorage.removeItem(SHARING_KEY);
  } catch {
    // Without storage, rounds are simply not shared.
  }
}

/** Child: make a link token to send to a parent. Nothing is shared until they accept it. */
export async function createInvite(): Promise<FamilyCode> {
  const supabase = getClient();
  if (!supabase) return { code: "SAMPLE", expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60_000).toISOString() };
  await signIn(supabase);
  const { data, error } = await supabase
    .rpc("create_family_invite")
    .single<{ token: string; expires_at: string }>();
  if (error) throw error;
  return { code: data.token, expiresAt: data.expires_at };
}

/** Parent: agree to share rounds from now on with whoever sent this link. */
export async function acceptInvite(token: string): Promise<void> {
  const supabase = getClient();
  if (supabase) {
    await signIn(supabase);
    const { data, error } = await supabase.rpc("accept_family_invite", { token });
    if (error) throw error;
    if (data === "own") throw new Error("own_invite");
    if (data !== "ok") throw new Error("invalid_invite");
  }
  setSharing(true);
  try {
    localStorage.setItem(INVITE_KEY, token);
  } catch {}
}

/** Parent: true when they said yes to this link and still share, so it need not ask again. */
export function hasAccepted(token: string): boolean {
  try {
    return isSharing() && localStorage.getItem(INVITE_KEY) === token;
  } catch {
    return false;
  }
}

/** Parent: agree to share rounds from now on, and get a one-time code. */
export async function createFamilyCode(): Promise<FamilyCode> {
  const supabase = getClient();
  if (!supabase) return { code: "SAMPLE", expiresAt: new Date(Date.now() + 15 * 60_000).toISOString() };
  await signIn(supabase);
  const { data, error } = await supabase
    .rpc("create_family_code")
    .single<{ code: string; expires_at: string }>();
  if (error) throw error;
  setSharing(true);
  return { code: data.code, expiresAt: data.expires_at };
}

/** Parent: stop sharing with everyone at once, and delete the shared results. */
export async function stopSharing(): Promise<void> {
  // First, so nothing more is sent even if the request below fails.
  setSharing(false);
  const supabase = getClient();
  if (!supabase || !(await currentUserId(supabase))) return;
  const { error } = await supabase.rpc("stop_sharing");
  if (error) throw error;
}

/** Parent: save a finished round. Does nothing unless sharing is on. */
export async function saveResult(result: RoundResult): Promise<void> {
  const supabase = getClient();
  if (!supabase || !isSharing()) return;
  const { error } = await supabase.from("results").insert({
    scenario_id: result.scenarioId,
    lang: result.lang,
    truth: result.truth,
    trust: result.trust,
    ended_by: result.endedBy,
    key_step_id: result.keyStepId,
    seen: result.seen,
    missed: result.missed,
    finished_at: result.finishedAt,
  });
  if (error) throw error;
}

/** Child: link using the parent's code. Replaces any earlier link. */
export async function joinFamily(code: string): Promise<void> {
  if (!code.trim()) throw new Error("invalid_code");
  const supabase = getClient();
  if (!supabase) return;
  await signIn(supabase);
  const { data, error } = await supabase.rpc("join_family", { code });
  if (error) throw error;
  if (data === "too_many") throw new Error("too_many_tries");
  if (data !== "ok") throw new Error("invalid_code");
}

/** Child: read the linked parent's results, oldest first. Empty when not linked. */
export async function getFamilySummary(): Promise<FamilySummary> {
  const supabase = getClient();
  if (!supabase) return sampleSummary;
  const me = await currentUserId(supabase);
  if (!me) return { isSample: false, results: [] };
  const { data, error } = await supabase
    .from("results")
    .select("scenarioId:scenario_id, lang, truth, trust, endedBy:ended_by, keyStepId:key_step_id, seen, missed, finishedAt:finished_at")
    .neq("parent_id", me)
    .order("finished_at", { ascending: false })
    .limit(50)
    .overrideTypes<RoundResult[], { merge: false }>();
  if (error) throw error;
  return { isSample: false, results: data.reverse() };
}
