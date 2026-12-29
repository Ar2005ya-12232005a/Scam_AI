import { useState } from "react";
import { acceptInvite } from "@/lib/family";
import type { Lang } from "@/lib/types";
import { Header } from "./Header";
import { Icon } from "./icons";
import { strings } from "./strings";

interface Props {
  token: string;
  lang: Lang;
  onLang: (lang: Lang) => void;
  onDone: () => void;
}

/** Shown to a parent who opened a family link. Nothing is shared unless they say yes. */
export function InviteScreen({ token, lang, onLang, onDone }: Props) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<"inviteInvalid" | "inviteOwn" | "failed" | null>(null);
  const dead = problem === "inviteInvalid" || problem === "inviteOwn";

  async function agree() {
    setBusy(true);
    setProblem(null);
    try {
      await acceptInvite(token);
      onDone();
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      setProblem(message === "invalid_invite" ? "inviteInvalid" : message === "own_invite" ? "inviteOwn" : "failed");
      setBusy(false);
    }
  }

  return (
    <section className="page">
      <Header lang={lang} onLang={onLang} />
      <div className="hero good wide">
        <Icon name="family" />
        <h1>{strings.invited[lang]}</h1>
        <p>{strings.invitedWhy[lang]}</p>
      </div>
      {!dead && (
        <ul className="card facts">
          <li><Icon name="eye" />{strings.canSee[lang]}</li>
          <li><Icon name="lock" />{strings.cannotSee[lang]}</li>
          <li><Icon name="warn" />{strings.onlyFamily[lang]}</li>
        </ul>
      )}
      <p className="status" role="status">{busy ? strings.working[lang] : problem && strings[problem][lang]}</p>
      {!dead && <button className="primary" disabled={busy} onClick={agree}>{strings.yesShare[lang]}</button>}
      <button className={dead ? "primary" : "secondary"} disabled={busy} onClick={onDone}>
        {strings[dead ? "justPractise" : "noShare"][lang]}
      </button>
    </section>
  );
}
