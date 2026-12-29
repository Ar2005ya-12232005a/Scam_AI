import type { Lang, RoundResult } from "@/lib/types";
import { getScenario } from "@/scenarios";
import { Icon } from "./icons";
import { outcome } from "./outcome";
import { outcomes, strings } from "./strings";

/** The newest rounds first, one line each. */
export function Rounds({ results, lang }: { results: RoundResult[]; lang: Lang }) {
  return (
    <div className="card">
      <h2>{strings.lastRounds[lang]}</h2>
      <ul className="rounds">
        {results.slice(-8).reverse().map((round) => {
          const good = round.trust === "calibrated";
          return (
            <li key={round.finishedAt}>
              <span className={good ? "good" : "learn"}><Icon name={good ? "check" : "retry"} /></span>
              <div>
                <strong>{outcomes[outcome(round)].family[lang]}</strong>
                <small>
                  {strings[getScenario(round.scenarioId)?.channel === "call" ? "call" : "chat"][lang]} ·{" "}
                  {new Date(round.finishedAt).toLocaleString(lang === "hi" ? "hi-IN" : "en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}
                </small>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
