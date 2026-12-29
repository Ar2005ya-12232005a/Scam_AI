import Link from "next/link";
import { useState } from "react";
import { acceptInvite } from "@/lib/family";
import type { Lang } from "@/lib/types";
import { Icon } from "./icons";
import { Illustration } from "./Illustration";
import { useIsSharing } from "./invite";
import { unlockHelper } from "./speaker";
import { strings } from "./strings";

interface Props {
  lang: Lang;
  /** Whether this practice can begin with a call. */
  calls: boolean;
  /** A family link not answered yet. Starting says yes to it, and the page says so. */
  invite: string | null;
  onLang: (lang: Lang) => void;
  onStart: () => void;
  onPrivate?: () => void;
  onBack?: () => void;
}

/** Parent: a picture and one big button. Everything else is said aloud once they press it. */
export function StartScreen({ lang, calls, invite, onLang, onStart, onPrivate, onBack }: Props) {
  const sharing = useIsSharing();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<"inviteInvalid" | "inviteOwn" | "failed" | null>(null);
  const dead = problem === "inviteInvalid" || problem === "inviteOwn";
  const asking = invite !== null && !dead;
  const other = lang === "hi" ? "en" : "hi";

  async function start() {
    unlockHelper(); // Before anything is awaited, or the phone will not let her speak.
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
    <section className="page start simple">
      <div className="corner">
        {onBack ? <button className="quiet" onClick={onBack}><Icon name="back" />{lang === "hi" ? "वापस" : "Back"}</button> : <span />}
        <button className="quiet" lang={other} onClick={() => onLang(other)}>{other === "hi" ? "हिंदी" : "English"}</button>
      </div>
      <Illustration />
      <h1>{strings[calls ? "welcome" : "welcomeChat"][lang]}</h1>
      <p className="lead">{strings.welcomeLead[lang]}</p>
      {problem && <p className="status" role="status">{strings[problem][lang]}</p>}
      <button className="primary" disabled={busy} onClick={start}>{strings[busy ? "working" : "startBig"][lang]}</button>
      {asking && (
        <p className="consent">{strings.startShares[lang]} <button disabled={busy} onClick={onPrivate}>{strings.noShare[lang]}</button></p>
      )}
      <nav className="foot">
        <Link href={`/help?lang=${lang}`}>{strings.getHelp[lang]}</Link>
        {sharing && <Link href={`/family?lang=${lang}`}>{strings.sharingShort[lang]}</Link>}
      </nav>
    </section>
  );
}
