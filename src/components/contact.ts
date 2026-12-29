import type { SecretKind } from "@/lib/secrets";
import type { Lang, PathEntry, Scenario, Step } from "@/lib/types";
import { secretNames } from "./strings";

export interface Message {
  from: "caller" | "user";
  text: string;
  /** Script step shown at this point. Only on caller messages. */
  stepId?: string;
  time?: string;
}

/** What both the call and the chat report back. */
export interface RoundProps {
  scenario: Scenario;
  lang: Lang;
  onEnd: (path: PathEntry[], messages: Message[]) => void;
  /** The user was giving away a secret, so the round stopped before it was sent. */
  onSecret: (path: PathEntry[], messages: Message[], step: Step, secret: SecretKind) => void;
}

export const contactName = (scenario: Scenario, lang: Lang) =>
  scenario.caller[lang].replace(/\s*(\(.*\)|·.*)$/, "");

/** Stands in for the secret, which is never kept. */
export const hidden = (secret: SecretKind, lang: Lang) => `${secretNames[secret][lang]}: ••••••`;
