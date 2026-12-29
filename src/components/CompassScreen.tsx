import Link from "next/link";
import { useEffect, useRef } from "react";
import { trustPosition, weakestTactic } from "@/lib/engine";
import type { Lang, RoundResult } from "@/lib/types";
import { strings, tips } from "./strings";

interface Props {
  history: RoundResult[];
  lang: Lang;
  onNext: () => void;
}

export function TrustDial({ history, lang }: Pick<Props, "history" | "lang">) {
  const position = trustPosition(history);
  const recent = position < 0 ? "blind" : position > 0 ? "no_trust" : "calibrated";
  return (
      <figure className="sv-dial">
        <svg viewBox="0 0 300 154" aria-hidden="true">
          <path d="M20 144 A130 130 0 0 1 280 144" fill="none" stroke="#c6bca8" strokeWidth="17" />
          {/* 15° each way: narrower than the smallest tilt (1 mistake in 5 rounds, 18°), so needle and label agree. */}
          <path d="M116.35 18.43 A130 130 0 0 1 183.65 18.43" fill="none" stroke="#286458" strokeWidth="17" />
          {Array.from({ length: 13 }, (_, i) => (
            <path key={i} d="M150 30v8" stroke="currentColor" strokeWidth="2" transform={`rotate(${i * 15 - 90} 150 144)`} />
          ))}
          <g transform={`rotate(${position * 90} 150 144)`}>
            <path className="sv-needle" d="M143 144 150 42 157 144Z" fill="currentColor" />
          </g>
          <circle cx="150" cy="144" r="9" fill="currentColor" />
        </svg>
        <div className="sv-scale" aria-hidden="true">
          <span>{strings.blind[lang]}</span>
          <span>{strings.calibrated[lang]}</span>
          <span>{strings.no_trust[lang]}</span>
        </div>
        <figcaption>{strings.recent[lang]} <strong>{strings[recent][lang]}</strong></figcaption>
      </figure>
  );
}

export function CompassScreen({ history, lang, onNext }: Props) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus(); }, []);
  const last = history.at(-1);
  const tactic = weakestTactic(history);
  const tip = tactic ? tips[tactic] : last?.trust === "no_trust" ? strings.ignored : strings.steady;
  return (
    <section className="sv-review">
      <h1 tabIndex={-1} ref={heading}>{strings.compass[lang]}</h1>
      <TrustDial history={history} lang={lang} />
      {last && <p className="sv-last">{strings.current[lang]} <strong>{strings[last.trust][lang]}</strong></p>}
      <div><h2>{strings.focus[lang]}</h2><p>{tip[lang]}</p></div>
      <button onClick={onNext}>{strings.again[lang]}</button>
      <p>{strings.help[lang]}</p>
      <Link href={`/family?lang=${lang}`}>{strings.family[lang]}</Link>
    </section>
  );
}
