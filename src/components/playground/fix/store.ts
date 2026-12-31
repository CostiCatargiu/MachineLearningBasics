// Client state of the "Fix the model" lab: the open case (?case= in the address bar) and the stars (localStorage).
import { useMemo, useSyncExternalStore } from "react";
import { URL_EVENT, subscribeUrl } from "../missions/store";
import { CASES, CASE_BY_ID } from "./cases";

const read = () => {
  const id = new URLSearchParams(window.location.search).get("case");
  return id && CASE_BY_ID[id] ? id : CASES[0].id;
};
export function useOpenCase() {
  return useSyncExternalStore(subscribeUrl, read, () => CASES[0].id);
}
export function openCase(id: string) {
  const url = new URL(window.location.href);
  url.search = "";
  url.searchParams.set("tab", "fix");
  url.searchParams.set("case", id);
  url.hash = "";
  history.replaceState(history.state, "", url);
  window.dispatchEvent(new Event(URL_EVENT));
}

const KEY = "playground-cases";
const readStars = () => {
  try {
    return localStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
};
const subscribeStars = (cb: () => void) => {
  window.addEventListener("storage", cb);
  window.addEventListener(KEY, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(KEY, cb);
  };
};
const parse = (raw: string) => new Map(raw.split(",").map((x) => x.split(":")).filter(([id, n]) => CASE_BY_ID[id] && Number(n) > 0).map(([id, n]) => [id, Math.min(3, Number(n))] as const));

/** Best result of each solved case, 1 to 3 stars. */
export function useStars(): Map<string, number> {
  const raw = useSyncExternalStore(subscribeStars, readStars, () => "");
  return useMemo(() => parse(raw), [raw]);
}
export function saveStars(id: string, n: number) {
  const all = parse(readStars());
  all.set(id, Math.max(n, all.get(id) ?? 0));
  try {
    localStorage.setItem(KEY, [...all].map(([k, v]) => `${k}:${v}`).join(","));
  } catch {
    // private mode: nothing is kept
  }
  window.dispatchEvent(new Event(KEY));
}
