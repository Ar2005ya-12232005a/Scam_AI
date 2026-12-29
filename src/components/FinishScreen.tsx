import { useEffect, useRef } from "react";
import type { Lang, RoundResult } from "@/lib/types";
import { Icon } from "./icons";
import { useIsSharing } from "./invite";
import { Rounds } from "./Rounds";
import { strings } from "./strings";

/** The end of the practice the child set up. */
export function FinishScreen({ results, lang, onMore, shared }: { results: RoundResult[]; lang: Lang; onMore: () => void; shared?: boolean }) {
  const heading = useRef<HTMLHeadingElement>(null);
  const sharing = useIsSharing();
  useEffect(() => { heading.current?.focus(); }, []);
  return (
    <section className="page">
      <div className="hero good">
        <Icon name="check" />
        <h1 tabIndex={-1} ref={heading}>{strings.finished[lang]}</h1>
        <p>{strings[(shared ?? sharing) ? "finishedShared" : "finishedBody"][lang]}</p>
      </div>
      <Rounds results={results} lang={lang} />
      <div className="card tip">
        <h2>{strings.remember[lang]}</h2>
        <ol className="rules">
          <li>{strings.ruleHangUp[lang]}</li>
          <li>{strings.ruleCallBack[lang]}</li>
          <li>{strings.ruleSecret[lang]}</li>
        </ol>
      </div>
      <p className="help"><Icon name="phone" />{strings.help[lang]}</p>
      <button className="secondary" onClick={onMore}>{strings.practiseMore[lang]}</button>
    </section>
  );
}
