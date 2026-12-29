import Link from "next/link";
import { useState } from "react";
import { acceptInvite } from "@/lib/family";
import type { Lang } from "@/lib/types";
import { Header } from "./Header";
import { Icon } from "./icons";
import { Illustration } from "./Illustration";
import { useIsSharing } from "./invite";
import { strings } from "./strings";
import { ToolList } from "./Tool";

interface Props {
  lang: Lang;
  /** Rounds finished, and rounds in this practice. */
  done: number;
  rounds: number;
  /** A family link not answered yet. Starting says yes to it, and the page says so. */
  invite: string | null;
  onLang: (lang: Lang) => void;
  onStart: () => void;
  onPrivate?: () => void;
  onBack?: () => void;
}

/** Parent: one button. Also shown after a declined call, as the "phone at rest". */
export function StartScreen({ lang, done, rounds, invite, onLang, onStart, onPrivate, onBack }: Props) {
  const sharing = useIsSharing();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<"inviteInvalid" | "inviteOwn" | "failed" | null>(null);
  const dead = problem === "inviteInvalid" || problem === "inviteOwn";
  const asking = invite !== null && !dead;

  async function start() {
    if (dead) return onPrivate?.();
    if (!asking) return onStart();
    setBusy(true);
    setProblem(null);
    try {
      await acceptInvite(invite);
      onStart();
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      setProblem(message === "invalid_invite" ? "inviteInvalid" : message === "own_invite" ? "inviteOwn" : "failed");
      setBusy(false);
    }
  }

  return (
    <section className="page start">
      <Header lang={lang} onLang={onLang} />
      <Illustration />
      <h1>{strings.prompt[lang]}</h1>
      <p className="lead">{strings.intro[lang]}</p>
      {asking && <p className="safety shares"><Icon name="family" />{strings.startShares[lang]}</p>}
      {problem && <p className="status" role="status">{strings[problem][lang]}</p>}
      <button className="primary" disabled={busy} onClick={start}>{strings[busy ? "working" : done ? "again" : "start"][lang]}</button>
      {asking && <button className="quiet" disabled={busy} onClick={onPrivate}>{strings.noShare[lang]}</button>}
      {onBack && <button className="quiet" onClick={onBack}><Icon name="back" />{lang === "hi" ? "वापस" : "Back"}</button>}
      <p className="count">{strings.roundOf[lang].replace("{n}", String(done + 1)).replace("{all}", String(rounds))}</p>
      <ul className="card facts">
        <li><Icon name="phone" />{strings.briefing[lang]}</li>
        <li><Icon name="mic" />{strings.briefingVoice[lang]}</li>
        <li><Icon name="lock" />{strings.safety[lang]}</li>
      </ul>
      <ToolList lang={lang} />
      {sharing && <Link className="quiet" href={`/family?lang=${lang}`}>{strings.sharingManage[lang]}</Link>}
    </section>
  );
}
