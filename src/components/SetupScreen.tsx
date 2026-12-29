import Link from "next/link";
import { useEffect, useState } from "react";
import { createInvite } from "@/lib/family";
import { defaultPlan, ROUNDS, scenariosFor, type Plan } from "@/lib/plan";
import type { FamilyCode, Lang } from "@/lib/types";
import { scenarios } from "@/scenarios";
import { Header } from "./Header";
import { Icon } from "./icons";
import styles from "./Landing.module.css";
import { inviteLink } from "./invite";
import { strings } from "./strings";
import { ToolList } from "./Tool";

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
  const [configure, setConfigure] = useState(false);
  const hi = lang === "hi";
  const [plan, setPlan] = useState<Plan>(defaultPlan);
  const [recipient, setRecipient] = useState<Lang | null>(null);
  const theirs = recipient ?? lang;
  const [invite, setInvite] = useState<FamilyCode | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [clipboard, setClipboard] = useState<{ link: string; copied: boolean } | null>(null);
  const stories = scenariosFor(plan, scenarios).length;
  // The choices live in the link itself, so changing one needs no new token.
  const link = invite ? inviteLink(invite.code, plan, theirs) : "";
  useEffect(() => {
    if (!invite) return;
    const expire = () => {
      if (Date.now() >= Date.parse(invite.expiresAt)) setInvite(null);
    };
    const timer = window.setTimeout(expire, Math.max(0, Date.parse(invite.expiresAt) - Date.now()));
    window.addEventListener("focus", expire);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("focus", expire);
    };
  }, [invite]);

  async function create() {
    setBusy(true);
    setFailed(false);
    setClipboard(null);
    try {
      setInvite(await createInvite());
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setClipboard({ link, copied: true });
    } catch {
      setClipboard({ link, copied: false });
    }
  }

  const tryCall = () => onTry({ ...defaultPlan, channel: "call", rounds: 3 }, lang);
  const results = <Link className="quiet" href={`/family?lang=${lang}`}><Icon name="family" />{strings.seeResults[lang]}</Link>;

  if (!configure) return (
    <section className={`page ${styles.home}`}>
      <Header lang={lang} onLang={onLang} />
      <div className={styles.hero}>
        <div className={styles.copy}>
          <h1>{hi ? "अगर आज आपके माता-पिता को " : "What if your parents got a "}<em>{hi ? "फ़र्ज़ी कॉल" : "scam call"}</em>{hi ? " आए तो?" : " today?"}</h1>
          <p>{hi ? "सुरक्षित माहौल में कॉल और मैसेज का अभ्यास करें। हर बार जानें कि किन बातों पर ध्यान देना चाहिए।" : "Practise with lifelike calls and messages in a safe setting. After each round, see which clues to look for."}</p>
        </div>
        <div className={styles.actions}>
          <button className="primary" onClick={tryCall}>
            <Icon name="phone" />{hi ? "कॉल का अभ्यास करें" : "Try a practice call"}
          </button>
          <button className="secondary" onClick={() => { setRecipient(theirs); setConfigure(true); window.scrollTo(0, 0); }}>
            <Icon name="family" />{hi ? "माता-पिता के लिए अभ्यास बनाएँ" : "Set up practice for my parents"}
          </button>
          {results}
        </div>
        <div className={styles.scene}>
          <div className={styles.phone}>
            <div className={styles.avatar} aria-hidden="true"><Icon name="person" /></div>
            <div className={styles.caller} aria-hidden="true">
              <strong>{hi ? "अनजान नंबर" : "Unknown number"}</strong>
              {hi ? "अभ्यास कॉल" : "Practice call"}
            </div>
            <div className={styles.controls}>
              <span aria-hidden="true"><Icon name="hangup" />{strings.decline[lang]}</span>
              <button type="button" onClick={tryCall} aria-label={hi ? "अभ्यास कॉल उठाएँ" : "Answer practice call"}><Icon name="phone" />{strings.answer[lang]}</button>
            </div>
          </div>
          <svg aria-hidden="true" className={styles.details} viewBox="0 0 500 520" fill="none" strokeLinecap="round">
            <path d="M87 99l-22-16m35-1-8-23m-14 61-25-3" stroke="#d88222" strokeWidth="7"/>
            <path d="M394 144h62q21 0 21 21v26q0 21-21 21h-39l-24 17 2-17q-22 0-22-21v-26q0-21 21-21" fill="white"/>
            {[402,425,448].map(x => <circle key={x} cx={x} cy="178" r="6" fill="#107552"/>)}
            <path d="M101 324l48 18v35q0 37-48 60-48-23-48-60v-35z" fill="#107552" stroke="#fff" strokeWidth="7" strokeLinejoin="round"/>
            <path d="M80 374l14 14 28-32" stroke="white" strokeWidth="10"/>
            <circle cx="425" cy="369" r="10" fill="#83c6a0"/>
            <circle cx="50" cy="252" r="7" fill="#ee9641"/>
          </svg>
        </div>
      </div>
      <ToolList lang={lang} />
    </section>
  );

  return (
    <section className={`page start ${styles.setup}`}>
      <Header lang={lang} onLang={onLang} />
      <button className="quiet" onClick={() => { setConfigure(false); window.scrollTo(0, 0); }}>
        <Icon name="back" />{hi ? "वापस" : "Back"}
      </button>
      <h1>{strings.setupTitle[lang]}</h1>
      <p className="lead">{strings.setupLead[lang]}</p>
      <div className="card">
        <Choose<Lang> title={strings.theirLanguage[lang]} value={theirs} onChange={setRecipient}
          options={[{ id: "en", label: "English" }, { id: "hi", label: "हिंदी" }]} />
        <Choose title={strings.setupChannel[lang]} value={plan.channel} onChange={(channel) => setPlan({ ...plan, channel })}
          options={(["call", "both", "chat"] as const).map((id) => ({ id, label: strings[id === "call" ? "calls" : id === "chat" ? "chats" : "both"][lang] }))} />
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
            <p className="hint">{strings.keepNext[lang]}</p>
          </>
        ) : (
          <button className="primary" disabled={busy} onClick={create}>{strings[busy ? "working" : "createLink"][lang]}</button>
        )}
        <p className="status" role="status">
          {failed ? strings.failed[lang] : clipboard?.link === link && (clipboard.copied ? strings.copied[lang] : link)}
        </p>
      </div>
      {results}
      <button className="quiet" onClick={() => onTry(plan, theirs)}>{strings.tryIt[lang]}</button>
    </section>
  );
}
