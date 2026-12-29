import Link from "next/link";
import { useEffect, useRef } from "react";
import { weakestTactic } from "@/lib/engine";
import type { Lang, RoundResult } from "@/lib/types";
import { Icon } from "./icons";
import { Progress } from "./Progress";
import { outcomes, strings, tips } from "./strings";

interface Props {
  history: RoundResult[];
  lang: Lang;
  onNext: () => void;
}

/** Which message to open with. Never blames: a mistake here is how people learn. */
function outcome(round: RoundResult): keyof typeof outcomes {
  if (round.truth === "genuine") return round.trust === "no_trust" ? "doubted" : "trusted";
  if (round.trust === "blind") return "fooled";
  return round.keyStepId ? "late" : "spotted";
}

export function CompassScreen({ history, lang, onNext }: Props) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus(); }, []);
  const last = history.at(-1);
  const kind = last ? outcome(last) : "spotted";
  const tactic = weakestTactic(history);
  const tip = kind === "doubted" ? strings.checkFirst : tactic ? tips[tactic] : strings.steady;
  return (
    <section className="page">
      <div className={`hero ${kind === "fooled" || kind === "doubted" ? "learn" : "good"}`}>
        <Icon name={kind === "fooled" || kind === "doubted" ? "heart" : "check"} />
        <h1 tabIndex={-1} ref={heading}>{outcomes[kind].title[lang]}</h1>
        <p>{outcomes[kind].body[lang]}</p>
      </div>
      <div className="card tip">
        <h2>{strings.focus[lang]}</h2>
        <p>{tip[lang]}</p>
      </div>
      <button className="primary" onClick={onNext}>{strings.again[lang]}</button>
      <Progress history={history} lang={lang} />
      <p className="help"><Icon name="phone" />{strings.help[lang]}</p>
      <Link className="secondary" href={`/family?lang=${lang}`}>{strings.family[lang]}</Link>
    </section>
  );
}
