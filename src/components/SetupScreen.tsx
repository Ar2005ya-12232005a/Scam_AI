import Link from "next/link";
import { useState } from "react";
import { createInvite } from "@/lib/family";
import { defaultPlan, ROUNDS, scenariosFor, type Plan } from "@/lib/plan";
import type { Lang } from "@/lib/types";
import { scenarios } from "@/scenarios";
import { Header } from "./Header";
import { Icon } from "./icons";
import { Illustration } from "./Illustration";
import { inviteLink } from "./invite";
import { strings } from "./strings";

interface Props {
  lang: Lang;
  onLang: (lang: Lang) => void;
  onTry: (plan: Plan, lang: Lang) => void;
}

function Choose<T extends string | number>({ title, value, options, onChange }: {
  title: string; value: T; options: { id: T; label: string }[]; onChange: (value: T) => void;
}) {
  return (
    <fieldset className="choose">
      <legend>{title}</legend>
      <div>
        {options.map(({ id, label }) => (
          <label key={id}>
            <input type="radio" name={title} checked={value === id} onChange={() => onChange(id)} />
            <span>{label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Child: decide what the parent will practise, then send them a link. */
export function SetupScreen({ lang, onLang, onTry }: Props) {
  const [plan, setPlan] = useState<Plan>(defaultPlan);
  const [theirs, setTheirs] = useState<Lang>(lang);
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const stories = scenariosFor(plan, scenarios).length;
  // The choices live in the link itself, so changing one needs no new token.
  const link = token && inviteLink(token, plan, theirs);

  async function create() {
    setBusy(true);
    setNotice("");
    try {
      setToken((await createInvite()).code);
    } catch {
      setNotice(strings.failed[lang]);
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setNotice(strings.copied[lang]);
    } catch {
      setNotice(link);
    }
  }

  return (
    <section className="page start">
      <Header lang={lang} onLang={onLang} />
      <Illustration />
      <h1>{strings.setupTitle[lang]}</h1>
      <p className="lead">{strings.setupLead[lang]}</p>
      <div className="card">
        <Choose title={strings.theirLanguage[lang]} value={theirs} onChange={setTheirs}
          options={[{ id: "en", label: "English" }, { id: "hi", label: "हिंदी" }]} />
        <Choose title={strings.setupChannel[lang]} value={plan.channel} onChange={(channel) => setPlan({ ...plan, channel })}
          options={(["both", "call", "chat"] as const).map((id) => ({ id, label: strings[id === "call" ? "calls" : id === "chat" ? "chats" : "both"][lang] }))} />
        <Choose title={strings.setupKind[lang]} value={plan.kind} onChange={(kind) => setPlan({ ...plan, kind })}
          options={(["mix", "scam", "genuine"] as const).map((id) => ({ id, label: strings[id === "mix" ? "kindMix" : id === "scam" ? "kindScam" : "kindGenuine"][lang] }))} />
        {plan.kind !== "mix" && <p className="hint">{strings.kindAdvice[lang]}</p>}
        <Choose title={strings.setupRounds[lang]} value={plan.rounds} onChange={(rounds) => setPlan({ ...plan, rounds })}
          options={ROUNDS.map((id) => ({ id, label: String(id) }))} />
        {stories < plan.rounds && <p className="hint">{strings.willRepeat[lang].replace("{n}", String(stories))}</p>}
        {link ? (
          <>
            <a className="primary" target="_blank" rel="noreferrer"
              href={"https://wa.me/?text=" + encodeURIComponent(`${strings.invitation[theirs]} ${link}`)}>
              <Icon name="share" />{strings.share[lang]}
            </a>
            <button className="secondary" onClick={copy}>{strings.copy[lang]}</button>
            <p className="hint">{strings.inviteLasts[lang]}</p>
          </>
        ) : (
          <button className="primary" disabled={busy} onClick={create}>{strings[busy ? "working" : "createLink"][lang]}</button>
        )}
        <p className="status" role="status">{notice}</p>
      </div>
      <Link className="secondary" href={`/family?lang=${lang}`}><Icon name="family" />{strings.seeResults[lang]}</Link>
      <button className="quiet" onClick={() => onTry(plan, theirs)}>{strings.tryIt[lang]}</button>
    </section>
  );
}
