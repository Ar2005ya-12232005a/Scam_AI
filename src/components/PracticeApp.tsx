"use client";

import { useState } from "react";
import { pickNextScenario, scoreLeak, scoreRound } from "@/lib/engine";
import { hasAccepted, saveResult } from "@/lib/family";
import { defaultPlan, savedPlan, savePlan, scenariosFor, type Plan } from "@/lib/plan";
import { addResult, loadHistory } from "@/lib/progress";
import type { SecretKind } from "@/lib/secrets";
import type { Lang, RoundResult, Scenario } from "@/lib/types";
import { scenarios } from "@/scenarios";
import { CallScreen } from "./CallScreen";
import { ChatScreen } from "./ChatScreen";
import { CompassScreen } from "./CompassScreen";
import type { Message, RoundProps } from "./contact";
import { FinishScreen } from "./FinishScreen";
import { canShareRound, useInvite, useIsReady, useIsSharing } from "./invite";
import { HelperScreen } from "./HelperScreen";
import { ReadyScreen } from "./ReadyScreen";
import { ReplayScreen } from "./ReplayScreen";
import styles from "./Landing.module.css";
import { SetupScreen } from "./SetupScreen";
import { unlockHelper } from "./speaker";
import { StartScreen } from "./StartScreen";
import { tips } from "./strings";

interface Finished { scenario: Scenario; result: RoundResult; messages: Message[]; history: RoundResult[] }

type Screen =
  | { name: "start" }
  | { name: "ready"; scenario: Scenario }
  | { name: "play"; scenario: Scenario }
  | { name: "helper"; secret?: SecretKind | "practice"; round: Finished }
  | { name: "replay"; round: Finished }
  | { name: "compass"; history: RoundResult[] }
  | { name: "finish"; history: RoundResult[] };

export function PracticeApp({ initialLang = "en" }: { initialLang?: Lang }) {
  const invite = useInvite();
  return <PracticeSession key={JSON.stringify(invite)} initialLang={initialLang} invite={invite} />;
}

function PracticeSession({ initialLang, invite }: { initialLang: Lang; invite: ReturnType<typeof useInvite> }) {
  const [lang, setLang] = useState<Lang>(initialLang);
  const [screen, setScreen] = useState<Screen>({ name: "start" });
  const [declined, setDeclined] = useState<Scenario | null>(null);
  const [done, setDone] = useState(0);
  const [trying, setTrying] = useState<Plan | null>(null);
  const [privateSession, setPrivateSession] = useState(false);
  /** Kinds of round the voice has already explained. */
  const [guided, setGuided] = useState<Scenario["channel"][]>([]);
  const [syncFailed, setSyncFailed] = useState(false);
  const [sessionHistory, setSessionHistory] = useState<RoundResult[] | null>(null);
  const sharing = useIsSharing();
  const ready = useIsReady();
  const asking = invite !== null && !privateSession && !hasAccepted(invite.token);
  const localOnly = privateSession || !!trying;
  const canShare = sharing && !localOnly && !asking;
  /** Someone who only opened the site is setting this up for somebody else. */
  const settingUp = !invite && !sharing && !trying;
  const plan = trying ?? (invite ? invite.plan : ready ? savedPlan() : null) ?? defaultPlan;

  /** Always from a tap, which is what lets the helper speak later. */
  function startRound() {
    unlockHelper();
    let options = scenariosFor(plan, scenarios);
    if (declined) {
      // Declining a call is not scored, so without this the same call would come back.
      const others = options.filter((s) => s.id !== declined.id);
      const chats = others.filter((s) => s.channel === "chat");
      options = chats.length ? chats : others.length ? others : options;
    }
    setDeclined(null);
    // Keep this run intact even if storage fills up or another tab plays a round.
    const history = sessionHistory ?? loadHistory().filter((r) => r && typeof r.scenarioId === "string" &&
      Array.isArray(r.seen) && Array.isArray(r.missed) &&
      r.seen.every((t) => typeof t === "string" && Object.hasOwn(tips, t)) &&
      ["blind", "calibrated", "no_trust"].includes(r.trust));
    setSessionHistory(history);
    const scenario = pickNextScenario(history, options);
    setScreen(guided.includes(scenario.channel) ? { name: "play", scenario } : { name: "ready", scenario });
  }

  function keep(scenario: Scenario, messages: Message[], result: RoundResult): Finished {
    addResult(result);
    const history = [...(sessionHistory ?? []), result];
    setSessionHistory(history);
    setDone((n) => n + 1);
    // Sharing is optional, so a failure here must never interrupt practice.
    if (canShare && canShareRound(invite?.token, localOnly)) {
      saveResult(result).catch(() => setSyncFailed(true));
    }
    return { scenario, result, messages, history };
  }

  const next = (history: RoundResult[]) => (done < plan.rounds ? startRound() : setScreen({ name: "finish", history }));

  const round = (scenario: Scenario): RoundProps => ({
    scenario,
    lang,
    onEnd: (path, messages) =>
      setScreen({ name: "helper", round: keep(scenario, messages, scoreRound(scenario, path, lang, new Date().toISOString())) }),
    onSecret: (path, messages, step, secret) =>
      setScreen({ name: "helper", secret, round: keep(scenario, messages, scoreLeak(scenario, path, step, lang, new Date().toISOString())) }),
  });

  return (
    <main lang={lang} className={screen.name === "play" ? "practice-play" :
      settingUp && screen.name === "start" ? styles.shell : "mx-auto flex min-h-dvh max-w-lg flex-col gap-4 p-4"}>
      {ready && screen.name === "start" && (settingUp ? (
        <SetupScreen lang={lang} onLang={setLang} onTry={(chosen, theirs) => {
          setTrying(chosen);
          setLang(theirs);
          window.scrollTo(0, 0);
        }} />
      ) : (
        <StartScreen key={invite?.token} lang={lang} calls={plan.channel !== "chat"} onLang={setLang}
          invite={asking ? invite.token : null}
          onPrivate={() => { setPrivateSession(true); startRound(); }}
          onBack={trying ? () => {
            setTrying(null);
            setDeclined(null);
            setDone(0);
            setSessionHistory(null);
            window.scrollTo(0, 0);
          } : undefined}
          onStart={() => {
            if (invite && !privateSession) {
              if (hasAccepted(invite.token)) savePlan(plan);
              else {
                setPrivateSession(true);
                setSyncFailed(true);
              }
            }
            startRound();
          }} />
      ))}
      {screen.name === "ready" && (
        <ReadyScreen channel={screen.scenario.channel} lang={lang} onReady={() => {
          setGuided((was) => [...was, screen.scenario.channel]);
          setScreen({ name: "play", scenario: screen.scenario });
        }} />
      )}
      {screen.name === "play" && screen.scenario.channel === "call" && (
        <CallScreen key={done} {...round(screen.scenario)}
          onCancel={() => {
            setDeclined(screen.scenario);
            setScreen({ name: "start" });
          }} />
      )}
      {screen.name === "play" && screen.scenario.channel === "chat" && <ChatScreen key={done} {...round(screen.scenario)} />}
      {screen.name === "helper" && (
        <HelperScreen key={done} {...screen.round} secret={screen.secret} lang={lang} done={done} rounds={plan.rounds}
          onNext={() => next(screen.round.history)} onReplay={trying ? () => setScreen({ name: "replay", round: screen.round }) : undefined} />
      )}
      {screen.name === "replay" && (
        <ReplayScreen {...screen.round} lang={lang} onNext={() => setScreen({ name: "compass", history: screen.round.history })} />
      )}
      {screen.name === "compass" && (
        <CompassScreen history={screen.history} lang={lang} done={done} rounds={plan.rounds} shared={canShare && !syncFailed}
          onNext={() => next(screen.history)} />
      )}
      {screen.name === "finish" && (
        <FinishScreen lang={lang}
          onMore={() => {
            setSessionHistory(null);
            setSyncFailed(false);
            setDone(0);
            setTrying(null);
            setScreen({ name: "start" });
          }} />
      )}
      {syncFailed && (screen.name === "finish" || screen.name === "compass" || screen.name === "helper") && (
        <p role="status">{lang === "hi" ? "कुछ नतीजे परिवार को नहीं भेजे जा सके।" : "Some results could not be shared with your family."}</p>
      )}
    </main>
  );
}
