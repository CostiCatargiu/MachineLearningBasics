// Client state of the missions: which ones are done (localStorage) and which one is open (the address bar).
import { useMemo, useSyncExternalStore } from "react";
import { MISSION_BY_ID } from "../missions";
import type { Mission, TabId } from "../missions";

const KEY = "playground-missions";
const DONE_EVENT = "playground-missions";
export const URL_EVENT = "playground-tab";

// ---------- done missions ----------
function subscribeDone(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(DONE_EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(DONE_EVENT, cb);
  };
}
function readDone() {
  try {
    return localStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
}

function parse(raw: string): string[] {
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

/** The ids of the missions you finished, kept in this browser. */
export function useDoneMissions(): Set<string> {
  const raw = useSyncExternalStore(subscribeDone, readDone, () => "");
  return useMemo(() => new Set(parse(raw).filter((id) => MISSION_BY_ID[id])), [raw]);
}

export function setMissionDone(id: string, done: boolean) {
  const ids = new Set(parse(readDone()));
  if (done) ids.add(id);
  else ids.delete(id);
  try {
    localStorage.setItem(KEY, JSON.stringify([...ids]));
  } catch {
    // private mode: the tick lasts until the page is closed
  }
  window.dispatchEvent(new Event(DONE_EVENT));
}

// ---------- the open mission and the tab, in the address bar ----------
export function subscribeUrl(cb: () => void) {
  window.addEventListener("popstate", cb);
  window.addEventListener(URL_EVENT, cb);
  return () => {
    window.removeEventListener("popstate", cb);
    window.removeEventListener(URL_EVENT, cb);
  };
}

function readMissionId() {
  const id = new URLSearchParams(window.location.search).get("mission");
  return id && MISSION_BY_ID[id] ? id : "";
}

/** The mission named in ?mission=, or null. */
export function useOpenMission(): Mission | null {
  const id = useSyncExternalStore(subscribeUrl, readMissionId, () => "");
  return id ? MISSION_BY_ID[id] : null;
}

/**
 * Writes ?tab= and ?mission=. The hash belongs to the Python tab only. Moves inside a lab replace the
 * history entry; moves between the hub and a lab add one (push), so Back returns to the hub.
 */
export function writePlaygroundUrl(tab: TabId, mission: string | null, push = false) {
  const url = new URL(window.location.href);
  url.searchParams.set("tab", tab);
  if (mission) url.searchParams.set("mission", mission);
  else url.searchParams.delete("mission");
  if (tab !== "python") url.hash = "";
  if (tab !== "gallery") url.searchParams.delete("demo");
  if (tab !== "fix") url.searchParams.delete("case");
  if (push) history.pushState(history.state, "", url);
  else history.replaceState(history.state, "", url);
  window.dispatchEvent(new Event(URL_EVENT));
}

/** Back to the hub: /playground with no tab, mission, demo or example. Adds a history entry. */
export function writeHubUrl() {
  const url = new URL(window.location.href);
  url.search = "";
  url.hash = "";
  history.pushState(history.state, "", url);
  window.dispatchEvent(new Event(URL_EVENT));
}

// ---------- screen width, for the collapsed mission bar on phones ----------
const WIDE = "(min-width: 640px)";
function subscribeWide(cb: () => void) {
  const mq = window.matchMedia(WIDE);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}
export function useWideScreen() {
  return useSyncExternalStore(subscribeWide, () => window.matchMedia(WIDE).matches, () => true);
}
