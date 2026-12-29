import { useState } from "react";
import { createReportKey, savedReportKey, type FamilyReport } from "@/lib/family";
import type { Lang, RoundResult, Tactic } from "@/lib/types";
import { getScenario } from "@/scenarios";
import { Icon } from "./icons";
import { reportLink } from "./invite";
import { outcome } from "./outcome";
import { Progress } from "./Progress";
import { adviceFor, mainAdvice, signs, stories, whatTheyDid } from "./reportWords";
import { outcomes, strings } from "./strings";

const FIRST = 8;
const when = (iso: string, lang: Lang, time = false) => new Date(iso).toLocaleString(lang === "hi" ? "hi-IN" : "en-IN",
  { day: "numeric", month: "short", ...(time && { hour: "numeric", minute: "2-digit" }) });

function Signs({ title, list, lang, missed }: { title: string; list: Tactic[]; lang: Lang; missed?: boolean }) {
  if (!list.length) return null;
  return (
    <div>
      <h3>{title}</h3>
      <ul className="signs">{list.map((t) => <li key={t} className={missed ? "missed" : undefined}>{signs[t][lang]}</li>)}</ul>
    </div>
  );
}

function Round({ round, lang, open }: { round: RoundResult; lang: Lang; open: boolean }) {
  const good = round.trust === "calibrated";
  const chat = getScenario(round.scenarioId)?.channel === "chat";
  return (
    <details className="card round" open={open}>
      <summary>
        <span className={good ? "good" : "learn"}><Icon name={good ? "check" : "retry"} /></span>
        <div>
          <strong>{outcomes[outcome(round)].family[lang]}</strong>
          <small>{strings[chat ? "chat" : "call"][lang]} · {when(round.finishedAt, lang, true)}</small>
        </div>
      </summary>
      <p><b>{strings[round.truth][lang]}{lang === "hi" ? "।" : "."}</b> {stories[round.scenarioId]?.[lang]}</p>
      <p>{whatTheyDid(round, chat)[lang]}</p>
      <Signs title={strings.signsMissed[lang]} list={round.missed} lang={lang} missed />
      <Signs title={strings.signsNoticed[lang]} list={round.seen.filter((t) => !round.missed.includes(t))} lang={lang} />
      <div>
        <h3>{strings.sayToThem[lang]}</h3>
        <p>{adviceFor(round)[lang]}</p>
      </div>
    </details>
  );
}

/** A link of the child's own, since the report otherwise opens only in the browser that sent the invite. */
function KeepLink({ lang, opened }: { lang: Lang; opened: string | null }) {
  const [key, setKey] = useState(() => opened ?? savedReportKey());
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const link = key ? reportLink(key, lang) : "";

  async function make() {
    setBusy(true);
    setNote("");
    try {
      setKey(await createReportKey());
    } catch {
      setNote(strings.failed[lang]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card">
      <h2>{strings.keepTitle[lang]}</h2>
      <p>{strings.keepBody[lang]}</p>
      {link ? (
        <>
          <a className="primary" target="_blank" rel="noreferrer" href={"https://wa.me/?text=" + encodeURIComponent(`${strings.keepMessage[lang]} ${link}`)}>
            <Icon name="share" />{strings.keepSend[lang]}
          </a>
          <button className="secondary" onClick={() => navigator.clipboard.writeText(link).then(() => setNote(strings.copied[lang]), () => setNote(link))}>
            <Icon name="lock" />{strings.keepCopy[lang]}
          </button>
        </>
      ) : <button className="primary" disabled={busy} onClick={make}><Icon name="lock" />{strings[busy ? "working" : "keepMake"][lang]}</button>}
      <p className="status" role="status">{note}</p>
    </div>
  );
}

const waitingFor = { none: "reportNone", waiting: "reportWaiting", expired: "reportExpired", stopped: "reportStopped", invalid: "reportInvalid", joined: "reportJoined", unknown: "empty" } as const;

/** Child: where things stand, what to say, and every practice in detail. */
export function Report({ report, lang, opened }: { report: FamilyReport; lang: Lang; opened: string | null }) {
  const [all, setAll] = useState(false);
  const { results, status, at, total } = report;
  const newest = results.toReversed();
  const last = newest[0];
  const say = last && (mainAdvice(results) ?? adviceFor(last));
  return (
    <>
      <p className="card" role="status">
        {last
          ? strings.reportCount[lang].replace("{n}", String(total)).replace("{date}", when(last.finishedAt, lang))
          : strings[waitingFor[status]][lang].replace("{date}", at ? when(at, lang) : "")}
      </p>
      {last && say && (
        <>
          <div className="card tip"><h2>{strings.sayToThem[lang]}</h2><p>{say[lang]}</p></div>
          <Progress history={results} lang={lang} title={strings.theirProgress[lang]} />
          <h2>{strings.eachRound[lang]}</h2>
          <p className="hint">{strings.eachRoundHint[lang]}</p>
          {(all ? newest : newest.slice(0, FIRST)).map((round, i) => <Round key={round.finishedAt + i} round={round} lang={lang} open={i === 0} />)}
          {!all && newest.length > FIRST && <button className="quiet" onClick={() => setAll(true)}>{strings.older[lang]}</button>}
        </>
      )}
      {status !== "none" && status !== "invalid" && status !== "unknown" && !report.isSample && <KeepLink lang={lang} opened={opened} />}
    </>
  );
}
