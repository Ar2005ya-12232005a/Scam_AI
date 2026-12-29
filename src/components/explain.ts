import type { SecretKind } from "@/lib/secrets";
import type { Lang, RoundResult, Scenario, Tactic, Text } from "@/lib/types";
import { scenarios } from "@/scenarios";
import { outcome } from "./outcome";
import { outcomes, secretNames, secretRules, strings, tips } from "./strings";

/** Something the helper says. Every one of these is recorded, see scripts/record-openings.py. */
export interface Said { id: string; text: Text }

export const helperUrl = (id: string, lang: Lang) => `/audio/helper/${id}.${lang}.mp3`;

const each = (make: (lang: Lang) => string): Text => ({ en: make("en"), hi: make("hi") });
const stopped = (text: string, lang: Lang) => (/[.!?।]$/.test(text) ? text : text + (lang === "hi" ? "।" : "."));

const story = (scenario: Scenario): Said => ({ id: `story-${scenario.id}`, text: scenario.debrief });
const result = (kind: keyof typeof outcomes): Said => ({
  id: `result-${kind}`, text: each((lang) => `${stopped(outcomes[kind].title[lang], lang)} ${outcomes[kind].body[lang]}`),
});
const tip = (tactic: Tactic): Said => ({ id: `tip-${tactic}`, text: tips[tactic] });
const caught = (secret: SecretKind): Said => ({
  id: `caught-${secret}`, text: each((lang) => `${stopped(strings.secretTitle[lang], lang)} ${strings.secretBody[lang].replace("{secret}", secretNames[secret][lang])}`),
});
const rule = (secret: SecretKind): Said => ({ id: `rule-${secret}`, text: secretRules[secret] });

/** Short things the helper says at other moments. */
export const helperSays = {
  guideCall: strings.guideCall,
  guideChat: strings.guideChat,
  lookingBack: strings.lookingBack,
  finish: strings.helperFinish,
  checkFirst: strings.checkFirst,
  safe: strings.secretSafe,
  ask: strings.helperAsk,
  askTap: strings.helperAskTap,
  bye: strings.helperBye,
  sorry: strings.helperSorry,
  noSecrets: strings.helperNoSecrets,
  gaveCode: strings.helperGaveCode,
} satisfies Record<string, Text>;
export const says = (id: keyof typeof helperSays): Said => ({ id, text: helperSays[id] });

/**
 * What the helper tells someone after a round: was it real, how they did, and what
 * to do next time. Plain code, so it can never get the answer wrong.
 */
export function explain(scenario: Scenario, round: RoundResult, secret?: SecretKind | "practice"): Said[] {
  if (secret === "practice") return [says("gaveCode"), story(scenario), rule("otp")];
  if (secret) return [caught(secret), says("safe"), story(scenario), rule(secret)];
  const kind = outcome(round);
  const tactic = round.missed[0] ?? round.seen[0];
  const next = kind === "doubted" ? [says("checkFirst")] : round.truth === "scam" && tactic ? [tip(tactic)] : [];
  return [story(scenario), result(kind), ...next];
}

/** Everything that needs a recording. */
export const allSaid = (): Said[] => [
  ...scenarios.map(story),
  ...(Object.keys(outcomes) as (keyof typeof outcomes)[]).map(result),
  ...(Object.keys(tips) as Tactic[]).map(tip),
  ...(Object.keys(secretNames) as SecretKind[]).flatMap((secret) => [caught(secret), rule(secret)]),
  ...(Object.keys(helperSays) as (keyof typeof helperSays)[]).map(says),
];
