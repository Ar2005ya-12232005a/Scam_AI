"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { weakestTactic } from "@/lib/engine";
import { getFamilySummary, stopSharing } from "@/lib/family";
import type { FamilySummary, Lang } from "@/lib/types";
import { Icon } from "./icons";
import { useIsSharing } from "./invite";
import { Progress } from "./Progress";
import { Rounds } from "./Rounds";
import { strings, tips } from "./strings";

const demo = !process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** Parent: what is shared, and how to stop. */
function Sharing({ lang, onStopped }: { lang: Lang; onStopped: () => void }) {
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  return (
    <div className="card">
      <h2>{strings.sharingOn[lang]}</h2>
      <ul className="facts">
        <li><Icon name="eye" />{strings.canSee[lang]}</li>
        <li><Icon name="lock" />{strings.cannotSee[lang]}</li>
      </ul>
      {confirm ? (
        <>
          <p>{strings.confirmStop[lang]}</p>
          <button className="danger" disabled={busy} onClick={() => { setBusy(true); onStopped(); }}>{strings.revoke[lang]}</button>
          <button className="secondary" disabled={busy} onClick={() => setConfirm(false)}>{strings.cancel[lang]}</button>
        </>
      ) : (
        <button className="quiet stop" onClick={() => setConfirm(true)}>{strings.revoke[lang]}</button>
      )}
    </div>
  );
}

export function FamilyView({ lang }: { lang: Lang }) {
  const sharing = useIsSharing();
  const [stopping, setStopping] = useState<"no" | "failed" | "done">("no");
  const [summary, setSummary] = useState<FamilySummary | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(true);

  async function load() {
    try {
      setSummary(await getFamilySummary());
      setFailed(false);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    let current = true;
    getFamilySummary()
      .then((found) => { if (current) setSummary(found); }, () => { if (current) setFailed(true); })
      .finally(() => { if (current) setBusy(false); });
    return () => { current = false; };
  }, []);

  async function stop() {
    try {
      await stopSharing();
      setStopping("done");
    } catch {
      setStopping("failed");
    }
  }

  const results = summary?.results ?? [];
  const tactic = weakestTactic(results);
  const asParent = sharing || stopping !== "no";
  return (
    <main lang={lang} className="page family">
      <div className="hero good wide">
        <Icon name="family" />
        <h1>{strings.familyTitle[lang]}</h1>
        <p>{strings[asParent ? "familyParent" : "familyIntro"][lang]}</p>
      </div>
      {demo && <strong className="sample">{strings.sample[lang]}</strong>}

      {sharing && <Sharing lang={lang} onStopped={stop} />}
      {stopping === "done" && <p className="status" role="status">{strings.stopped[lang]}</p>}
      {stopping === "failed" && (
        <div className="card">
          <p role="status">{strings.stopFailed[lang]}</p>
          <button className="danger" onClick={stop}>{strings.revoke[lang]}</button>
        </div>
      )}

      {results.length > 0 && !(demo && asParent) && (
        <>
          <Progress history={results} lang={lang} title={strings.theirProgress[lang]} />
          {tactic && (
            <div className="card tip">
              <h2>{strings.talkAbout[lang]}</h2>
              <p>{tips[tactic][lang]}</p>
            </div>
          )}
          <Rounds results={results} lang={lang} />
        </>
      )}
      {!asParent && (
        <>
          <div className="refresh">
            {results.length === 0 && <p role="status">{strings[busy ? "working" : failed ? "failed" : "empty"][lang]}</p>}
            {results.length > 0 && failed && <p role="status">{strings.failed[lang]}</p>}
            <button className="quiet" disabled={busy} onClick={() => { setBusy(true); void load(); }}>{strings.refresh[lang]}</button>
          </div>
        </>
      )}
      <Link className="secondary" href={`/?lang=${lang}`}>{strings[asParent ? "home" : "setUp"][lang]}</Link>
    </main>
  );
}
