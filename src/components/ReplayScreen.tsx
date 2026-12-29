import { useEffect, useRef, useState } from "react";
import type { Lang, RoundResult, Scenario } from "@/lib/types";
import type { Message } from "./ChatScreen";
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
  const thread = useRef<HTMLOListElement>(null);
  const marker = useRef<HTMLLIElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const explanation = useRef<HTMLParagraphElement>(null);
  const key = result.keyStepId;
  const early = result.truth === "scam" && key === null &&
    (result.endedBy === "stop" || result.endedBy === "verify");
  const lines = early ? preview(scenario, messages, lang) : [];
  const question = key ? scenario.steps[key]?.replayQuestion ?? strings.reflect : null;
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
    <section className="sv-review">
      <p className="sv-caption">{strings.replay[lang]}</p>
      <h1 tabIndex={-1} ref={heading}>{strings[result.truth][lang]}</h1>
      <ol className="sv-thread" ref={thread} tabIndex={0} aria-label={strings.conversation[lang]}>
        {messages.map((message, i) => {
          const flagged = key !== null && message.stepId === key;
          return (
            <li key={i} ref={flagged ? marker : null} className={flagged ? "flagged" : message.from}>
              <span className="sr-only">{message.from === "user" ? strings.self[lang] : scenario.caller[lang]}: </span>
              {flagged && <strong>{strings.stopHere[lang]}</strong>}
              {message.text}
            </li>
          );
        })}
      </ol>
      <h2>{question ? question[lang] : praise[lang]}</h2>
      {lines.length > 0 && (
        <aside>
          <strong>{strings.avoided[lang]}</strong>
          <p>{strings.hypothetical[lang]}</p>
          {lines.map((line, i) => <blockquote key={i}>“{line}”</blockquote>)}
        </aside>
      )}
      {question && !revealed ? (
        <button onClick={() => setRevealed(true)}>{strings.reveal[lang]}</button>
      ) : (
        <>
          <p ref={explanation} tabIndex={-1}>{scenario.debrief[lang]}</p>
          <button onClick={onNext}>{strings.showResult[lang]}</button>
        </>
      )}
    </section>
  );
}
