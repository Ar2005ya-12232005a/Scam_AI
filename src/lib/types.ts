/**
 * Shared contract. Everyone builds against this file.
 * Do not change it in a feature PR: ask Vanssh first.
 */

export type Lang = "hi" | "en";
export type Text = Record<Lang, string>;

export type Tactic =
  | "authority"
  | "fear"
  | "urgency"
  | "secrecy"
  | "guilt"
  | "money_request"
  | "data_request"
  | "link_or_app";

/** Replies written into a scenario step. */
export type ScriptedKind = "comply" | "question" | "resist";

/**
 * Always available, on every step, and both end the round.
 * stop   = "Hang up and ignore it"
 * verify = "Hang up and check it myself"
 */
export type ExitKind = "stop" | "verify";

export type ReplyKind = ScriptedKind | ExitKind;

export interface Choice {
  kind: ScriptedKind;
  text: Text;
  /** Id of the next step, or "end". */
  next: string;
}

export interface Step {
  id: string;
  line: Text;
  tactics: Tactic[];
  /** clear = the user should stop or check here. Never used in genuine scenarios. */
  signal: "none" | "soft" | "clear";
  /** At most one choice per kind. */
  choices: Choice[];
  /** Asked in the replay. Required when signal is "clear". */
  replayQuestion?: Text;
}

export interface Scenario {
  id: string;
  family: "arrest" | "kyc" | "transfer" | "card";
  truth: "scam" | "genuine";
  channel: "chat" | "call";
  caller: Text;
  start: string;
  steps: Record<string, Step>;
  /** One or two sentences shown after the round, once the truth is revealed. */
  debrief: Text;
}

/** One reply the user gave. A round is a list of these. */
export interface PathEntry {
  stepId: string;
  reply: ReplyKind;
}

export type EndedBy = "stop" | "verify" | "script_end";
export type Trust = "blind" | "calibrated" | "no_trust";

export interface RoundResult {
  scenarioId: string;
  lang: Lang;
  truth: Scenario["truth"];
  trust: Trust;
  endedBy: EndedBy;
  /** The first clear step the user carried on past. Null if none. */
  keyStepId: string | null;
  /** Tactics on the clear steps the user reached. */
  seen: Tactic[];
  /** Tactics on the clear steps the user carried on past. */
  missed: Tactic[];
  /** ISO time. */
  finishedAt: string;
}

export interface TurnRequest {
  scenarioId: string;
  lang: Lang;
  /** Replies already given, not including this one. */
  path: PathEntry[];
  input: { type: "tap"; kind: ReplyKind } | { type: "text"; text: string };
}

export type TurnResponse =
  /** The typed reply could not be understood: ask the user to tap instead. */
  | { status: "needs_tap" }
  | { status: "next"; reply: ReplyKind; stepId: string; line: string; source: "ai" | "script" }
  | { status: "ended"; reply: ReplyKind; endedBy: EndedBy };

export interface AiInput {
  scenario: Scenario;
  step: Step;
  lang: Lang;
  userText: string;
  /** Used only for rate limiting. */
  visitorId: string;
}

export interface AiReply {
  kind: ReplyKind;
  /** Reworded line for the step that `kind` leads to. Omit to use the script. */
  line?: string;
}

export interface FamilyCode {
  code: string;
  expiresAt: string;
}

export interface FamilySummary {
  /** True while the placeholder is in use, so the screen can label it. */
  isSample: boolean;
  results: RoundResult[];
}
