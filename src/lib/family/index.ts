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
const REPORT_KEY = "scam-vaccine:report";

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
  // Results now come to this phone's own report, not to one opened here from a private link.
  const saved = readReportKey();
  if (saved && saved.child !== await currentUserId(supabase)) keepReportKey(null);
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

export type ReportStatus = "none" | "waiting" | "expired" | "joined" | "stopped" | "invalid" | "unknown";
export interface FamilyReport {
  isSample: boolean;
  /** "unknown" when the database does not have the report function yet. */
  status: ReportStatus;
  /** When they said yes, or until when the link waits. */
  at?: string;
  /** All finished rounds. `results` holds the newest 50, oldest first. */
  total: number;
  results: RoundResult[];
}
interface SavedKey { key: string; child: string | null }

export const isReportKey = (text: string | null | undefined): text is string => /^[0-9a-f]{32}$/.test(text ?? "");

function readReportKey(): SavedKey | null {
  try {
    const saved = JSON.parse(localStorage.getItem(REPORT_KEY) ?? "null") as SavedKey | null;
    return isReportKey(saved?.key) ? { key: saved.key, child: saved.child ?? null } : null;
  } catch {
    return null;
  }
}

function keepReportKey(saved: SavedKey | null): void {
  try {
    if (saved) localStorage.setItem(REPORT_KEY, JSON.stringify(saved));
    else localStorage.removeItem(REPORT_KEY);
  } catch {
    // Without storage, the private link itself still opens the report.
  }
}

/** Child: the key of the private report link known on this phone. */
export const savedReportKey = (): string | null => readReportKey()?.key ?? null;

/** Child: a private link to this report, for another phone or a later day. */
export async function createReportKey(): Promise<string> {
  const supabase = getClient();
  if (!supabase) return "0".repeat(32);
  const { data, error } = await supabase.rpc("create_report_key");
  if (error) throw error;
  keepReportKey({ key: data as string, child: await currentUserId(supabase) });
  return data as string;
}

/** Child: the report, from a private link, from one opened here before, or from this browser's own sign-in. */
export async function getFamilyReport(fromLink?: string | null): Promise<FamilyReport> {
  const supabase = getClient();
  if (!supabase) return { ...sampleSummary, status: "joined", at: sampleSummary.results[0].finishedAt, total: sampleSummary.results.length };
  const saved = readReportKey();
  const key = fromLink ?? saved?.key ?? null;
  const me = await currentUserId(supabase);
  if (!key && !me) return { isSample: false, status: "none", total: 0, results: [] };
  const { data, error } = await supabase.rpc("family_report", { report_key: key });
  if (error) {
    if (error.code !== "PGRST202" || !me) throw error;
    const { results } = await getFamilySummary();
    return { isSample: false, status: "unknown", total: results.length, results };
  }
  const report = data as Partial<FamilyReport> & { status: ReportStatus };
  if (report.status === "invalid") {
    if (saved?.key === key) keepReportKey(null);
    // A key only remembered here must not hide this browser's own report.
    if (!fromLink && me) return getFamilyReport();
  } else if (fromLink && saved?.key !== fromLink) {
    keepReportKey({ key: fromLink, child: null });
  }
  return { isSample: false, total: 0, results: [], ...report };
}
