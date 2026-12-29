import { useEffect, useRef, useState } from "react";
import type { Lang, RoundResult, Scenario } from "@/lib/types";
import { contactName, type Message } from "./contact";
import { Icon } from "./icons";
import { strings } from "./strings";

interface Props {
  scenario: Scenario;
  result: RoundResult;
  messages: Message[];
  lang: Lang;
  onNext: () => void;
}

// Preview only the scripted path. These lines never enter the transcript or score.
function preview(scenario: Scenario, messages: Message[], lang: Lang) {
  const last = messages.findLast((message) => message.from === "caller")?.stepId;
  const lines: string[] = [];
  if (!last) return lines;
  let step = scenario.steps[last];
  while (step && lines.length < 2) {
    const next = step.choices.find((choice) => choice.kind === "comply")?.next;
    if (!next || next === "end" || !scenario.steps[next]) break;
    step = scenario.steps[next];
    lines.push(step.line[lang]);
  }
  return lines;
}

export function ReplayScreen({ scenario, result, messages, lang, onNext }: Props) {
  const [revealed, setRevealed] = useState(false);
  // A caller may push several times on one step: mark the first, where stopping was already right.
  const flaggedAt = messages.findIndex((m) => m.from === "caller" && m.stepId === result.keyStepId);
  const thread = useRef<HTMLOListElement>(null);
  const marker = useRef<HTMLLIElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const explanation = useRef<HTMLParagraphElement>(null);
  const key = result.keyStepId;
  const early = result.truth === "scam" && key === null &&
    (result.endedBy === "stop" || result.endedBy === "verify");
  const lines = early ? preview(scenario, messages, lang) : [];
  const question = key ? scenario.steps[key]?.replayQuestion ?? strings.reflect : null;
  const name = contactName(scenario, lang);
  const praise = early ? strings.early : result.trust === "no_trust" ? strings.ignored : strings.wellDone;

  useEffect(() => {
    heading.current?.focus();
    const list = thread.current;
    if (!list) return;
    list.scrollTop = marker.current ? marker.current.offsetTop - 6 : list.scrollHeight;
  }, []);

  useEffect(() => {
    if (revealed) explanation.current?.focus();
  }, [revealed]);

  return (
    <section className="page replay">
      <div className={`verdict ${result.truth}`}>
        <Icon name={result.truth === "scam" ? "warn" : "check"} />
        <h1 tabIndex={-1} ref={heading}>{strings[result.truth][lang]}</h1>
      </div>
      <div className="past">
        <p className="past-name">{name} · {strings.replay[lang]}</p>
        <ol ref={thread} tabIndex={0} aria-label={strings.conversation[lang]}>
          {messages.map((message, i) => {
            const flagged = key !== null && i === flaggedAt;
            const show = flagged || (early && i === messages.length - 1);
            return (
              <li key={i} ref={show ? marker : null} className={flagged ? "caller flagged" : message.from}>
                <span className="sr-only">{message.from === "user" ? strings.self[lang] : name}: </span>
                {flagged && <strong><Icon name="warn" />{strings.stopHere[lang]}</strong>}
                {message.text}
              </li>
            );
          })}
          {lines.length > 0 && <li className="note">{strings.avoided[lang]}</li>}
          {lines.map((line) => <li key={line} className="caller unsaid">{line}</li>)}
        </ol>
      </div>
      <div className="card">
        <h2>{question ? question[lang] : praise[lang]}</h2>
        {question && !revealed ? (
          <button className="primary" onClick={() => setRevealed(true)}>{strings.reveal[lang]}</button>
        ) : (
          <>
            <p ref={explanation} tabIndex={-1}>{scenario.debrief[lang]}</p>
            <button className="primary" onClick={onNext}>{strings.showResult[lang]}</button>
          </>
        )}
      </div>
    </section>
  );
}
