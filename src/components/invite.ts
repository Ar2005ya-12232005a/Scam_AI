import { useSyncExternalStore } from "react";
import { hasAccepted, isSharing } from "@/lib/family";
import { readPlan, writePlan, type Plan } from "@/lib/plan";
import type { Lang } from "@/lib/types";

/** The token and plan sit after "#", so browsers never send them to our server. */
export function inviteLink(token: string, plan: Plan, lang: Lang): string {
  return `${window.location.origin}/?lang=${lang}#invite=${token}&plan=${writePlan(plan)}`;
}

function onHashChange(changed: () => void) {
  window.addEventListener("hashchange", changed);
  return () => window.removeEventListener("hashchange", changed);
}

/** The invite in the address bar, if this page was opened from a family link. */
export function useInvite(): { token: string; plan: Plan | null } | null {
  const hash = useSyncExternalStore(onHashChange, () => window.location.hash, () => "");
  const params = new URLSearchParams(hash.slice(1));
  const token = params.get("invite");
  return token && /^[A-Za-z0-9]{6,64}$/.test(token) ? { token, plan: readPlan(params.get("plan")) } : null;
}

export function canShareRound(token: string | undefined, privateSession: boolean) {
  return !privateSession && (token ? hasAccepted(token) : isSharing());
}

function onStorage(changed: () => void) {
  window.addEventListener("storage", changed);
  return () => window.removeEventListener("storage", changed);
}

const never = () => () => {};
/** Whether this phone shares its rounds. Read again on every render. */
export const useIsSharing = () => useSyncExternalStore(onStorage, isSharing, () => false);
/** False on the server and for the first moment, so the wrong first screen never flashes. */
export const useIsReady = () => useSyncExternalStore(never, () => true, () => false);
