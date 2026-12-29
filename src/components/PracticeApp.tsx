"use client";

import { useState } from "react";
import { pickNextScenario, scoreRound } from "@/lib/engine";
import { saveResult } from "@/lib/family";
import { addResult, loadHistory } from "@/lib/progress";
import type { Lang, PathEntry, RoundResult, Scenario } from "@/lib/types";
import { scenarios } from "@/scenarios";
import { CallScreen } from "./CallScreen";
import { ChatScreen, type Message } from "./ChatScreen";
import { CompassScreen } from "./CompassScreen";
import { ReplayScreen } from "./ReplayScreen";
import { StartScreen } from "./StartScreen";

type Screen =
  | { name: "start" }
  | { name: "play"; scenario: Scenario }
  | { name: "replay"; scenario: Scenario; result: RoundResult; messages: Message[]; history: RoundResult[] }
  | { name: "compass"; history: RoundResult[] };

export function PracticeApp({ initialLang = "hi" }: { initialLang?: Lang }) {
  const [lang, setLang] = useState<Lang>(initialLang);
  const [screen, setScreen] = useState<Screen>({ name: "start" });
  const [declined, setDeclined] = useState(false);

  function startRound() {
    // Declining a call is not scored, so without this the same call would come back.
    const options = declined ? scenarios.filter((s) => s.channel === "chat") : scenarios;
    setDeclined(false);
    setScreen({ name: "play", scenario: pickNextScenario(loadHistory(), options) });
  }

  function finishRound(scenario: Scenario, path: PathEntry[], messages: Message[]) {
    const result = scoreRound(scenario, path, lang, new Date().toISOString());
    const history = addResult(result);
    // Sharing is optional, so a failure here must never interrupt practice.
    saveResult(result).catch(() => {});
    setScreen({ name: "replay", scenario, result, messages, history });
  }

  return (
    <main lang={lang} className={screen.name === "play" ? "practice-play" : "mx-auto flex min-h-dvh max-w-lg flex-col gap-4 p-4"}>
      {screen.name === "start" && <StartScreen lang={lang} onLang={setLang} onStart={startRound} />}
      {screen.name === "play" && screen.scenario.channel === "call" && (
        <CallScreen
          scenario={screen.scenario}
          lang={lang}
          onCancel={() => {
            setDeclined(true);
            setScreen({ name: "start" });
          }}
          onEnd={(path, messages) => finishRound(screen.scenario, path, messages)}
        />
      )}
      {screen.name === "play" && screen.scenario.channel !== "call" && (
        <ChatScreen
          scenario={screen.scenario}
          lang={lang}
          onEnd={(path, messages) => finishRound(screen.scenario, path, messages)}
        />
      )}
      {screen.name === "replay" && (
        <ReplayScreen
          {...screen}
          lang={lang}
          onNext={() => setScreen({ name: "compass", history: screen.history })}
        />
      )}
      {screen.name === "compass" && <CompassScreen history={screen.history} lang={lang} onNext={startRound} />}
    </main>
  );
}
