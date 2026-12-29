import { trustPosition } from "@/lib/engine";
import type { Lang, RoundResult } from "@/lib/types";
import { Icon } from "./icons";
import { strings } from "./strings";

const SHOWN = 5;

/** The last few rounds as marks, then the trust dial. */
export function Progress({ history, lang, title }: { history: RoundResult[]; lang: Lang; title?: string }) {
  const recent = history.slice(-SHOWN);
  const sound = recent.filter((round) => round.trust === "calibrated").length;
  const position = trustPosition(history);
  const leaning = position < 0 ? "blind" : position > 0 ? "no_trust" : "calibrated";
  return (
    <section className="card progress">
      <h2>{title ?? strings.progress[lang]}</h2>
      <div className="marks" aria-hidden="true">
        {Array.from({ length: SHOWN }, (_, i) => (
          <span key={i} className={recent[i] ? (recent[i].trust === "calibrated" ? "good" : "learn") : undefined}>
            {recent[i] && <Icon name={recent[i].trust === "calibrated" ? "check" : "retry"} />}
          </span>
        ))}
      </div>
      {/* A zero is not worth showing someone who is learning; screen readers still get it. */}
      <p className={sound ? undefined : "sr-only"}>{strings.score[lang].replace("{good}", String(sound)).replace("{all}", String(recent.length))}</p>
      <figure className="dial">
        <svg viewBox="0 0 300 154" aria-hidden="true">
          <path d="M20 144A130 130 0 0 1 150 14" fill="none" stroke="#f3c069" strokeWidth="20" />
          <path d="M150 14A130 130 0 0 1 280 144" fill="none" stroke="#a9bfd6" strokeWidth="20" />
          {/* 15° each way: narrower than the smallest tilt (1 mistake in 5 rounds, 18°), so needle and label agree. */}
          <path d="M116.35 18.43A130 130 0 0 1 183.65 18.43" fill="none" stroke="#fffdf8" strokeWidth="26" />
          <path d="M119.06 17.73A130 130 0 0 1 180.94 17.73" fill="none" stroke="#1d8a5b" strokeWidth="24" />
          <g transform={`rotate(${position * 90} 150 144)`}>
            <path className="needle" d="M143 144 150 46 157 144Z" fill="currentColor" />
          </g>
          <circle cx="150" cy="144" r="10" fill="currentColor" />
        </svg>
        <div className="scale" aria-hidden="true">
          {(["blind", "calibrated", "no_trust"] as const).map((key) => (
            <span key={key} className={key === leaning ? "now" : undefined}>{strings[key][lang]}</span>
          ))}
        </div>
        <figcaption className="sr-only">{strings.recent[lang]}: {strings[leaning][lang]}</figcaption>
      </figure>
    </section>
  );
}
