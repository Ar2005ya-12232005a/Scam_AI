"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { getFamilyReport, stopSharing, type FamilyReport } from "@/lib/family";
import type { Lang } from "@/lib/types";
import { Icon } from "./icons";
import { useIsReady, useIsSharing, useReportKey } from "./invite";
import { Report } from "./Report";
import { strings } from "./strings";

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
  const ready = useIsReady();
  const opened = useReportKey();
  const [stopping, setStopping] = useState<"no" | "failed" | "done">("no");
  const [report, setReport] = useState<FamilyReport | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(true);
  const latest = useRef(0);

  const load = useCallback(async () => {
    const mine = ++latest.current;
    try {
      const found = await getFamilyReport(opened);
      if (mine !== latest.current) return;
      setReport(found);
      setFailed(false);
    } catch {
      if (mine === latest.current) setFailed(true);
    } finally {
      if (mine === latest.current) setBusy(false);
    }
  }, [opened]);
  useEffect(() => {
    if (!ready) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- it only sets state after the answer comes
    void load();
    return () => { latest.current += 1; };
  }, [ready, load]);

  async function stop() {
    try {
      await stopSharing();
      setStopping("done");
    } catch {
      setStopping("failed");
    }
  }

  // A private report link is always opened by the child, whatever this phone did before.
  const asParent = !opened && (sharing || stopping !== "no");
  const showReport = report && (!asParent || (report.results.length > 0 && !demo));
  return (
    <main lang={lang} className="page family">
      <div className="hero good wide">
        <Icon name="family" />
        <h1>{strings[asParent ? "familyTitle" : "reportTitle"][lang]}</h1>
        <p>{strings[asParent ? "familyParent" : "familyIntro"][lang]}</p>
      </div>
      {demo && <strong className="sample">{strings.sample[lang]}</strong>}

      {sharing && !opened && <Sharing lang={lang} onStopped={stop} />}
      {stopping === "done" && <p className="status" role="status">{strings.stopped[lang]}</p>}
      {stopping === "failed" && (
        <div className="card">
          <p role="status">{strings.stopFailed[lang]}</p>
          <button className="danger" onClick={stop}>{strings.revoke[lang]}</button>
        </div>
      )}

      {showReport && <Report key={opened} report={report} lang={lang} opened={opened} />}
      {!asParent && (
        <div className="refresh">
          {(failed || (busy && !report)) && <p role="status">{strings[failed ? "failed" : "working"][lang]}</p>}
          <button className="quiet" disabled={busy} onClick={() => { setBusy(true); void load(); }}>{strings.refresh[lang]}</button>
        </div>
      )}
      <Link className="secondary" href={`/?lang=${lang}`}>{strings[asParent ? "home" : "setUp"][lang]}</Link>
    </main>
  );
}
