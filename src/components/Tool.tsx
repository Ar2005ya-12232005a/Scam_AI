"use client";

import Link from "next/link";
import { useState, type FormEvent, type ReactNode } from "react";
import { cleanPhone, loadTrusted, saveTrusted } from "@/lib/trusted";
import type { Lang, Text } from "@/lib/types";
import { Header } from "./Header";
import { Icon } from "./icons";
import { useIsReady } from "./invite";
import styles from "./tools.module.css";
import { useReader } from "./useReader";

/** The frame around every extra page: language, a way back, one column. */
export function Tool({ initialLang, children }: { initialLang: Lang; children: (lang: Lang) => ReactNode }) {
  const [lang, setLang] = useState(initialLang);
  const ready = useIsReady();
  return (
    <main lang={lang} className={`page ${styles.tool}`}>
      <Header lang={lang} onLang={(next) => {
        setLang(next);
        window.history.replaceState(null, "", `?lang=${next}`);
      }} />
      <Link className={`quiet ${styles.back}`} href={`/?lang=${lang}`}><Icon name="back" />{lang === "hi" ? "वापस" : "Back"}</Link>
      {ready && children(lang)}
    </main>
  );
}

export function ReadAloud({ text, lang }: { text: string; lang: Lang }) {
  const { read, hush, reading, silent } = useReader(lang);
  const hi = lang === "hi";
  return (
    <>
      <button className="quiet" onClick={() => (reading ? hush() : void read(text))}>
        <Icon name="speaker" />{reading ? (hi ? "रोकें" : "Stop") : hi ? "पढ़कर सुनाएँ" : "Read it to me"}
      </button>
      {silent && <p className="hint" role="status">{hi ? "इस फ़ोन में हिंदी आवाज़ नहीं है।" : "This phone has no voice for this language."}</p>}
    </>
  );
}

export function Steps({ steps, lang }: { steps: Text[]; lang: Lang }) {
  return <ol className={`rules ${styles.steps}`}>{steps.map((s) => <li key={s.en}>{s[lang]}</li>)}</ol>;
}

export function Call1930({ lang }: { lang: Lang }) {
  return <a className="danger" href="tel:1930"><Icon name="phone" />{lang === "hi" ? "1930 पर फ़ोन करें" : "Call 1930"}</a>;
}

/** Calls the saved person, or lets someone save one. */
export function TrustedPerson({ lang }: { lang: Lang }) {
  const hi = lang === "hi";
  const [person, setPerson] = useState(loadTrusted);
  const [editing, setEditing] = useState(false);
  const [problem, setProblem] = useState<"" | "phone" | "store">("");

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const phone = cleanPhone(String(form.get("phone")));
    const name = String(form.get("name")).trim().slice(0, 30);
    if (!phone || !name) return setProblem("phone");
    if (!saveTrusted({ name, phone })) return setProblem("store");
    setPerson({ name, phone });
    setEditing(false);
    setProblem("");
  }

  if (person && !editing) return (
    <>
      <a className="secondary" href={`tel:${person.phone}`}><Icon name="phone" />{hi ? `${person.name} को फ़ोन करें` : `Call ${person.name}`}</a>
      <button className="quiet" onClick={() => setEditing(true)}>{hi ? "यह नंबर बदलें" : "Change this number"}</button>
    </>
  );
  if (!editing) return (
    <button className="secondary" onClick={() => setEditing(true)}>
      <Icon name="family" />{hi ? "भरोसे वाले का नंबर रखें" : "Save someone you trust"}
    </button>
  );
  return (
    <form className={`card ${styles.form}`} onSubmit={save}>
      <h2>{hi ? "शक होने पर आप किसे फ़ोन करेंगे?" : "Who will you call when you are unsure?"}</h2>
      <label>{hi ? "नाम" : "Name"}<input name="name" required maxLength={30} autoComplete="off" defaultValue={person?.name} /></label>
      <label>{hi ? "फ़ोन नंबर" : "Phone number"}<input name="phone" required type="tel" inputMode="tel" autoComplete="off" defaultValue={person?.phone} /></label>
      {problem && <p className="status" role="alert">{problem === "phone"
        ? hi ? "कृपया नाम और पूरा फ़ोन नंबर लिखें।" : "Please write a name and a full phone number."
        : hi ? "यह फ़ोन नंबर नहीं रख पाया।" : "This phone could not keep the number."}</p>}
      <button className="primary">{hi ? "नंबर रखें" : "Save"}</button>
      <button type="button" className="quiet" onClick={() => { setEditing(false); setProblem(""); }}>{hi ? "रद्द करें" : "Cancel"}</button>
      {person && <button type="button" className="quiet stop" onClick={() => { if (saveTrusted(null)) { setPerson(null); setEditing(false); } }}>{hi ? "नंबर हटाएँ" : "Remove this number"}</button>}
      <p className="hint">{hi ? "यह नंबर सिर्फ़ इसी फ़ोन में रहता है।" : "This number stays on this phone only."}</p>
    </form>
  );
}

const TOOLS = [
  { path: "help", icon: "warn", title: { en: "I may have been cheated", hi: "शायद मेरे साथ ठगी हुई है" }, note: { en: "What to do right now", hi: "अभी क्या करें" } },
  { path: "check", icon: "eye", title: { en: "Is this call or message a scam?", hi: "क्या यह कॉल या मैसेज ठगी है?" }, note: { en: "Check something real", hi: "असली कॉल या मैसेज जाँचें" } },
  { path: "today", icon: "check", title: { en: "Today's 3 messages", hi: "आज के 3 मैसेज" }, note: { en: "One minute of practice", hi: "एक मिनट का अभ्यास" } },
  { path: "friend", icon: "heart", title: { en: "Save a friend", hi: "दोस्त को बचाएँ" }, note: { en: "Talk them out of a scam", hi: "उन्हें ठगी से रोकें" } },
] as const;

/** The other things someone can do here, one row each. */
export function ToolList({ lang }: { lang: Lang }) {
  return (
    <nav className={styles.list} aria-label={lang === "hi" ? "और मदद" : "More help"}>
      {TOOLS.map(({ path, icon, title, note }) => (
        <Link key={path} href={`/${path}?lang=${lang}`} className={path === "help" ? styles.urgent : undefined}>
          <Icon name={icon} />
          <span><strong>{title[lang]}</strong><small>{note[lang]}</small></span>
        </Link>
      ))}
      <Link className={styles.small} href={`/privacy?lang=${lang}`}>{lang === "hi" ? "आपकी निजी जानकारी" : "Your privacy"}</Link>
    </nav>
  );
}
