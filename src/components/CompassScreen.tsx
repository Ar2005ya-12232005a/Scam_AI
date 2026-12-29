import { useEffect, useRef } from "react";
import { weakestTactic } from "@/lib/engine";
import type { Lang, RoundResult } from "@/lib/types";
import { Icon } from "./icons";
import { useIsSharing } from "./invite";
import { outcome } from "./outcome";
import { Progress } from "./Progress";
import { outcomes, strings, tips } from "./strings";

interface Props {
  history: RoundResult[];
  lang: Lang;
  done: number;
  rounds: number;
  shared?: boolean;
  onNext: () => void;
}

export function CompassScreen({ history, lang, done, rounds, onNext, shared }: Props) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus(); }, []);
  const sharing = useIsSharing();
  const last = history.at(-1);
  const kind = last ? outcome(last) : "spotted";
  const learning = kind === "fooled" || kind === "doubted" || kind === "leaked";
  const tactic = weakestTactic(history);
  const tip = kind === "doubted" ? strings.checkFirst : kind === "leaked" ? strings.ruleSecret : tactic ? tips[tactic] : strings.steady;
  return (
    <section className="page">
      <div className={`hero ${learning ? "learn" : "good"}`}>
        <Icon name={learning ? "heart" : "check"} />
        <h1 tabIndex={-1} ref={heading}>{outcomes[kind].title[lang]}</h1>
        <p>{outcomes[kind].body[lang]}</p>
      </div>
      <div className="card tip">
        <h2>{strings.focus[lang]}</h2>
        <p>{tip[lang]}</p>
      </div>
      <button className="primary" onClick={onNext}>{strings[done < rounds ? "again" : "finishUp"][lang]}</button>
      <p className="count">{strings.doneOf[lang].replace("{n}", String(done)).replace("{all}", String(rounds))}</p>
      {(shared ?? sharing) && <p className="help"><Icon name="family" />{strings.sharingNote[lang]}</p>}
      <Progress history={history} lang={lang} />
      <p className="help"><Icon name="phone" />{strings.help[lang]}</p>
    </section>
  );
}
