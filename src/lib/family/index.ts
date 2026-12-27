import type { FamilyCode, FamilySummary, RoundResult } from "@/lib/types";

/**
 * PLACEHOLDER (owner: Vanssh). Same functions, sample data, no database.
 * Call these from the browser only. All of them reject with an Error on failure.
 */

/** Parent: agree to share, and get a one-time code. */
export async function createFamilyCode(): Promise<FamilyCode> {
  return { code: "SAMPLE", expiresAt: new Date(Date.now() + 15 * 60_000).toISOString() };
}

/** Parent: stop sharing with everyone, at once. */
export async function stopSharing(): Promise<void> {}

/** Parent: save a finished round. Does nothing unless sharing is on. */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export async function saveResult(result: RoundResult): Promise<void> {}

/** Child: link using the parent's code. */
export async function joinFamily(code: string): Promise<void> {
  if (!code.trim()) throw new Error("Enter a code");
}

/** Child: read the linked parent's results. */
export async function getFamilySummary(): Promise<FamilySummary> {
  return {
    isSample: true,
    results: [
      {
        scenarioId: "arrest-a", lang: "hi", truth: "scam", trust: "blind", endedBy: "script_end",
        keyStepId: "secrecy", seen: ["secrecy", "money_request"], missed: ["secrecy", "money_request"],
        finishedAt: "2026-12-28T05:30:00.000Z",
      },
      {
        scenarioId: "kyc-genuine", lang: "hi", truth: "genuine", trust: "calibrated", endedBy: "verify",
        keyStepId: null, seen: [], missed: [], finishedAt: "2026-12-28T05:40:00.000Z",
      },
    ],
  };
}
