// Client state of the Procedures lab: the open procedure (?proc= in the address bar) and the mastered ones (localStorage).
import { useMemo, useSyncExternalStore } from "react";
import { URL_EVENT, subscribeUrl } from "../missions/store";
import { PROC_META } from "./meta";

export const COMPARE = "compare-classifiers";
const known = (id: string | null) => (id && (PROC_META[id] || id === COMPARE) ? id : "");
const read = () => known(new URLSearchParams(window.location.search).get("proc"));

/** The id in ?proc=, or "" for the overview. */
export function useOpenProc() {
  return useSyncExternalStore(subscribeUrl, read, () => "");
}

/** Opens a procedure, or the overview with null. Adds a history entry, so Back returns to where you were. */
export function openProc(id: string | null) {
  const url = new URL(window.location.href);
  url.search = "";
  url.searchParams.set("tab", "proc");
  if (id) url.searchParams.set("proc", id);
  url.hash = "";
  history.pushState(history.state, "", url);
  window.dispatchEvent(new Event(URL_EVENT));
  window.scrollTo({ top: 0 });
}

const KEY = "playground-procedures";
const EVENT = "playground-procedures";
const readDone = () => {
  try {
    return localStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
};
const subscribeDone = (cb: () => void) => {
  window.addEventListener("storage", cb);
  window.addEventListener(EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(EVENT, cb);
  };
};

/** The procedures whose predictions were all right once. */
export function useMastered(): Set<string> {
  const raw = useSyncExternalStore(subscribeDone, readDone, () => "");
  return useMemo(() => new Set(raw.split(",").filter((id) => PROC_META[id])), [raw]);
}
export function setMastered(id: string) {
  const ids = new Set(readDone().split(",").filter(Boolean));
  ids.add(id);
  try {
    localStorage.setItem(KEY, [...ids].join(","));
  } catch {
    // private mode: nothing is kept
  }
  window.dispatchEvent(new Event(EVENT));
}
