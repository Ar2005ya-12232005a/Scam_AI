import type { FamilySummary } from "@/lib/types";

/** Shown when no database is set up, clearly marked as a sample. */
export const sampleSummary: FamilySummary = {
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
