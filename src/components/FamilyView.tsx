"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createFamilyCode, getFamilySummary, joinFamily, stopSharing } from "@/lib/family";
import { weakestTactic } from "@/lib/engine";
import type { FamilyCode, FamilySummary, Lang } from "@/lib/types";
import { Icon } from "./icons";
import { Progress } from "./Progress";
import { strings, tips } from "./strings";

const demo = !process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

function Invitation({ invite, lang }: { invite: FamilyCode; lang: Lang }) {
  const [expired, setExpired] = useState(false);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    const timer = window.setTimeout(() => setExpired(true), Math.max(0, Date.parse(invite.expiresAt) - Date.now()));
    return () => clearTimeout(timer);
  }, [invite]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(invite.code);
      setNotice(strings.copied[lang]);
    } catch {
      setNotice(strings.manual[lang]);
    }
  }

  if (expired) return <p role="status">{strings.expired[lang]}</p>;
  return (
    <div className="card code">
      <output>{invite.code}</output>
      <p>{strings.codeHow[lang]}</p>
      <p>{strings.expires[lang]} <strong>{new Date(invite.expiresAt).toLocaleTimeString(lang === "hi" ? "hi-IN" : "en-IN", { hour: "numeric", minute: "2-digit" })}</strong></p>
      <button className="secondary" onClick={copy}>{strings.copy[lang]}</button>
      {notice && <p role="status">{notice}</p>}
    </div>
  );
}

export function FamilyView({ lang }: { lang: Lang }) {
  const [parent, setParent] = useState(true);
  const [consent, setConsent] = useState(false);
  const [invite, setInvite] = useState<FamilyCode | null>(null);
  const [code, setCode] = useState("");
  const [summary, setSummary] = useState<FamilySummary | null>(null);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const tactic = summary && weakestTactic(summary.results);

  async function run(action: "create" | "stop" | "join" | "refresh") {
    if (busy || (action === "create" && !consent)) return;
    setBusy(true);
    setNotice("");
    try {
      if (action === "create") {
        setInvite(await createFamilyCode());
        setConsent(false);
      } else if (action === "stop") {
        await stopSharing();
        setInvite(null);
        setConsent(false);
        setConfirm(false);
        setNotice(strings.stopped[lang]);
      } else {
        setSummary(null);
        if (action === "join") {
          const value = code.trim().toUpperCase();
          if (demo && value !== "SAMPLE") throw new Error("invalid_code");
          await joinFamily(value);
          setCode("");
        }
        setSummary(await getFamilySummary());
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      const key = action === "stop" ? "stopFailed" : message === "invalid_code" ? "invalid"
        : message === "too_many_tries" ? "limit" : "failed";
      setNotice(strings[key][lang]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main lang={lang} className="page family">
      <div className="hero good">
        <Icon name="family" />
        <h1>{strings.familyTitle[lang]}</h1>
        <p>{strings.familyIntro[lang]}</p>
      </div>
      <div className="roles">
        {(["parent", "child"] as const).map(role => (
          <button key={role} disabled={busy} aria-pressed={parent === (role === "parent")}
            onClick={() => {
              setParent(role === "parent");
              setNotice("");
              setConfirm(false);
              setConsent(false);
              setSummary(null);
              setCode("");
            }}><Icon name={role === "parent" ? "share" : "eye"} />{strings[role][lang]}</button>
        ))}
      </div>
      {(demo || summary?.isSample) && <strong className="sample">{strings.sample[lang]}</strong>}
      {parent ? (
        <>
          {invite && <Invitation key={invite.expiresAt} invite={invite} lang={lang} />}
          <div className="card">
            <ul className="facts">
              <li><Icon name="eye" />{strings.canSee[lang]}</li>
              <li><Icon name="lock" />{strings.cannotSee[lang]}</li>
              <li><Icon name="retry" />{strings.howLong[lang]}</li>
            </ul>
            <label className="agree">
              <input type="checkbox" checked={consent} disabled={busy || confirm} onChange={e => setConsent(e.target.checked)} />
              {strings.consent[lang]}
            </label>
            <button className="primary" disabled={!consent || busy || confirm} onClick={() => run("create")}>{strings.generate[lang]}</button>
          </div>
          {confirm ? (
            <div className="card">
              <p>{strings.confirmStop[lang]}</p>
              <button className="danger" disabled={busy} onClick={() => run("stop")}>{strings.revoke[lang]}</button>
              <button className="secondary" disabled={busy} onClick={() => setConfirm(false)}>{strings.cancel[lang]}</button>
            </div>
          ) : (
            <button className="quiet stop" disabled={busy} onClick={() => setConfirm(true)}>{strings.revoke[lang]}</button>
          )}
        </>
      ) : (
        <>
          <form className="card" onSubmit={e => { e.preventDefault(); void run("join"); }}>
            <label htmlFor="family-code">{strings.familyCode[lang]}</label>
            <input id="family-code" autoComplete="off" autoCapitalize="characters" maxLength={20}
              value={code} onChange={e => setCode(e.target.value)} disabled={busy} required />
            <p>{(demo ? strings.demoCode : strings.replace)[lang]}</p>
            <button className="primary" disabled={busy || !code.trim()}>{strings.join[lang]}</button>
            <button className="quiet" type="button" disabled={busy} onClick={() => run("refresh")}>{strings.refresh[lang]}</button>
          </form>
          {summary && (summary.results.length ? (
            <>
              <Progress history={summary.results} lang={lang} />
              <div className="card tip">
                <h2>{strings.focus[lang]}</h2>
                <p>{(tactic ? tips[tactic] : strings.steady)[lang]}</p>
              </div>
            </>
          ) : <p>{strings.empty[lang]}</p>)}
        </>
      )}
      <p className="status" role="status">{busy ? strings.working[lang] : notice}</p>
      <Link className="secondary" href={`/?lang=${lang}`}>{strings.home[lang]}</Link>
    </main>
  );
}
