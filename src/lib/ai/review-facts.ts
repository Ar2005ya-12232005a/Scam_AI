import { findSecret } from "@/lib/secrets";
import type { Scenario, Tactic } from "@/lib/types";
import { hideDigits } from "./safety";

export interface Spoken { from: "caller" | "user"; text: string; stepId?: string }

const signs: Record<Tactic, string> = {
  authority: "claims to be someone official",
  fear: "frightens them",
  urgency: "rushes them",
  secrecy: "tells them to keep it secret",
  guilt: "makes them feel guilty",
  money_request: "asks for money",
  data_request: "asks for a private code or detail",
  link_or_app: "asks them to open a link or an app",
};

/** What the call screen writes when they press the red button: something they did, not said. */
const HUNG_UP = /^(?:Hung up|फ़ोन काट दिया)$/;

const clean = (text: string) => (findSecret(text, false) ? "(a private detail, hidden)" : hideDigits(text).replace(/[<>]/g, " "));
const stepOf = (scenario: Scenario, message: Spoken) =>
  message.stepId && Object.hasOwn(scenario.steps, message.stepId) ? scenario.steps[message.stepId] : undefined;

/** The conversation for the AI to read, with the warning signs that our own script knows about. */
export function conversation(scenario: Scenario, messages: Spoken[]): string[] {
  return messages.map((message) => {
    if (HUNG_UP.test(message.text)) return "(They hung up here, without saying more.)";
    if (message.from === "user") return `Person: ${clean(message.text)}`;
    const step = stepOf(scenario, message);
    const note = step?.signal === "clear" ? ` [WARNING SIGN: ${step.tactics.map((t) => signs[t]).join(", ")}]` : "";
    return `Caller: ${clean(message.text)}${note}`;
  });
}

/** They left before the caller got to the point, so most of the story was never told. */
export function leftEarly(scenario: Scenario, messages: Spoken[]): boolean {
  const heard = new Set(messages.flatMap((m) => stepOf(scenario, m) ?? []));
  if (scenario.truth === "scam") return ![...heard].some((step) => step.signal === "clear");
  return ![...heard].some((step) => step.choices.some((c) => c.next === "end"));
}

/** Where they should have left, worked out by code so that the AI cannot get it wrong. */
export function moments(scenario: Scenario, messages: Spoken[]): string[] {
  if (scenario.truth === "genuine" && leftEarly(scenario, messages)) return ["They left before the caller had said what it was about. It was too early to tell, and hanging up on an unknown caller is safe. Checking afterwards is what makes it complete."];
  if (scenario.truth === "genuine") return ["There were no warning signs: nobody asked for money or a code, and nobody rushed them."];
  const first = messages.findIndex((m) => m.from === "caller" && stepOf(scenario, m)?.signal === "clear");
  if (first < 0) return ["They left before any clear warning sign appeared, which is the best time to leave."];
  const after = messages.slice(first + 1).filter((m) => m.from === "user").length;
  return [
    `The first clear warning sign, and the best moment to leave, was: "${clean(messages[first].text)}"`,
    after <= 1 ? "They left right after it." : `They stayed for ${after - 1} more ${after === 2 ? "reply" : "replies"} after it.`,
  ];
}
