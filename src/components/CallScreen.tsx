import { useEffect, useRef, useState } from "react";
import { audioUrl } from "@/lib/audio";
import { advance } from "@/lib/engine";
import type { Lang, PathEntry, ReplyKind, Scenario, Step } from "@/lib/types";
import type { Message } from "./ChatScreen";
import { strings } from "./strings";

interface Props {
  scenario: Scenario;
  lang: Lang;
  onCancel: () => void;
  onEnd: (path: PathEntry[], messages: Message[]) => void;
}

export function CallScreen({ scenario, lang, onCancel, onEnd }: Props) {
  const [answered, setAnswered] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [step, setStep] = useState(scenario.steps[scenario.start]);
  const [path, setPath] = useState<PathEntry[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [silent, setSilent] = useState(false);
  const player = useRef<HTMLAudioElement>(null);
  const subtitle = useRef<HTMLParagraphElement>(null);
  const choices = useRef<HTMLDivElement>(null);
  const locked = useRef(false);

  useEffect(() => {
    if (!answered) return;
    const started = Date.now();
    const id = window.setInterval(() => setSeconds(Math.floor((Date.now() - started) / 1000)), 1000);
    const audio = player.current;
    const pause = () => audio?.pause();
    window.addEventListener("pagehide", pause);
    return () => {
      clearInterval(id);
      pause();
      window.removeEventListener("pagehide", pause);
    };
  }, [answered]);

  useEffect(() => {
    if (subtitle.current) subtitle.current.scrollTop = 0;
    if (choices.current) choices.current.scrollTop = 0;
  }, [step]);

  // New buttons appear under the finger, so the second half of a double tap must not count.
  function lock() {
    locked.current = true;
    window.setTimeout(() => { locked.current = false; }, 500);
  }

  function play(line: Step) {
    const audio = player.current;
    if (!audio) return;
    audio.pause();
    setSilent(false);
    audio.src = audioUrl(scenario.id, line.id, lang);
    const url = audio.src;
    void audio.play().catch(() => {
      if (audio.src === url) setSilent(true);
    });
  }

  function respond(reply: ReplyKind, text: string) {
    if (locked.current) return;
    lock();
    // Tap-only calls use the exact same scripted step for text and recording.
    const next = advance(scenario, step, reply);
    const updated = [...path, { stepId: step.id, reply }];
    const transcript: Message[] = [...messages,
      { from: "caller", text: step.line[lang], stepId: step.id },
      { from: "user", text },
    ];
    if (next.status === "ended") {
      player.current?.pause();
      onEnd(updated, transcript);
      return;
    }
    setMessages(transcript);
    setPath(updated);
    setStep(next.step);
    play(next.step);
  }

  const time = [Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2, "0")).join(":");
  return (
    <section className="sv-chat sv-call">
      <audio ref={player} preload="none" onError={() => setSilent(true)} />
      {!answered ? (
        <div className="sv-ring">
          <p>{strings.incoming[lang]}</p>
          <svg aria-hidden="true" viewBox="0 0 80 80" width="106" height="106">
            <circle cx="40" cy="40" r="40" fill="#f3f0e7"/>
            <path d="M21 19h10l5 13-7 6q5 9 14 14l6-7 13 5v10q-1 5-9 4C36 61 19 44 16 27q-1-8 5-8" fill="#1f1f1d"/>
          </svg>
          <h1>{scenario.caller[lang]}</h1>
          <p>{strings.privacy[lang]}</p>
          <div>
            <button onClick={onCancel}>{strings.decline[lang]}</button>
            <button onClick={() => { lock(); setAnswered(true); play(step); }}>{strings.answer[lang]}</button>
          </div>
        </div>
      ) : (
        <>
          <header><h1>{scenario.caller[lang]}</h1><span>{strings.practice[lang]} {time}</span></header>
          <p ref={subtitle} className="sv-subtitle" aria-live="polite" tabIndex={0}>{step.line[lang]}</p>
          <div className="sv-sound">
            {silent && <span role="status">{strings.subtitles[lang]}</span>}
            <button onClick={() => play(step)}>{strings.repeat[lang]}</button>
          </div>
          <div className="sv-actions" role="group" aria-label={strings.replies[lang]} ref={choices}>
            {step.choices.map(choice => (
              <button key={choice.kind} onClick={() => respond(choice.kind, choice.text[lang])}>{choice.text[lang]}</button>
            ))}
          </div>
          <footer>
            <button onClick={() => respond("stop", strings.stop[lang])}>{strings.stop[lang]}</button>
            <button onClick={() => respond("verify", strings.verify[lang])}>{strings.verify[lang]}</button>
          </footer>
        </>
      )}
    </section>
  );
}
