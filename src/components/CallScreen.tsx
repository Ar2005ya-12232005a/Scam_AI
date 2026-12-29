import { useEffect, useRef, useState } from "react";
import { audioUrl } from "@/lib/audio";
import { advance } from "@/lib/engine";
import type { Lang, PathEntry, ReplyKind, Scenario, Step } from "@/lib/types";
import { contactName, type Message } from "./ChatScreen";
import { Icon } from "./icons";
import { startRinging } from "./ringtone";
import { Sheet } from "./Sheet";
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
  const [leaving, setLeaving] = useState(false);
  const player = useRef<HTMLAudioElement>(null);
  const subtitle = useRef<HTMLParagraphElement>(null);
  const choices = useRef<HTMLDivElement>(null);
  const locked = useRef(false);

  useEffect(() => {
    if (!answered) return startRinging();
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
  const name = contactName(scenario, lang);
  // "Unknown number · Video call" also says what kind of call it is.
  const kind = scenario.caller[lang].split("·")[1]?.trim();
  const isVideo = scenario.caller.en.includes("Video");

  return (
    <section className="wa wa-call">
      <audio ref={player} preload="none" onError={() => setSilent(true)} />
      <header>
        <h1>{name}</h1>
        <p>{answered ? <>{strings.practice[lang]} · <time>{time}</time></> : <>{kind} · {strings.practice[lang]}</>}</p>
      </header>
      {!answered ? (
        <>
          <span className="wa-face wa-ringing"><Icon name="person" /></span>
          <p className="wa-privacy">{strings.privacy[lang]}</p>
          <div className="wa-ring">
            <button onClick={onCancel}><span className="wa-no"><Icon name="hangup" /></span>{strings.decline[lang]}</button>
            <button onClick={() => { lock(); setAnswered(true); play(step); }}>
              <span className="wa-yes"><Icon name={isVideo ? "video" : "phone"} /></span>{strings.answer[lang]}
            </button>
          </div>
        </>
      ) : (
        <>
          <span className="wa-face"><Icon name="person" /></span>
          <p ref={subtitle} className="wa-caption" aria-live="polite" tabIndex={0}>{step.line[lang]}</p>
          {silent && <p className="wa-silent" role="status">{strings.subtitles[lang]}</p>}
          <div className="wa-say" role="group" aria-label={strings.replies[lang]} ref={choices}>
            {step.choices.map(choice => (
              <button key={choice.kind} onClick={() => respond(choice.kind, choice.text[lang])}>{choice.text[lang]}</button>
            ))}
          </div>
          <footer>
            <button onClick={() => play(step)}><span><Icon name="speaker" /></span>{strings.repeat[lang]}</button>
            <button onClick={() => { if (!locked.current) setLeaving(true); }}><span className="wa-no"><Icon name="hangup" /></span>{strings.hangUp[lang]}</button>
          </footer>
        </>
      )}
      {leaving && (
        <Sheet title={strings.afterCall[lang]} onClose={() => setLeaving(false)}>
          <button onClick={() => respond("verify", strings.verify[lang])}>{strings.verify[lang]}</button>
          <button onClick={() => respond("stop", strings.stop[lang])}>{strings.stop[lang]}</button>
          <button onClick={() => setLeaving(false)}>{strings.stayCall[lang]}</button>
        </Sheet>
      )}
    </section>
  );
}
