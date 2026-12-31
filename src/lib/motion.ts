"use client";

import { useSyncExternalStore } from "react";

/**
 * Whether animations play, for the whole site. The state is on <html data-motion="on | paused">, so CSS and JavaScript
 * read the same thing:
 *  - the reader's own choice, saved in this browser, always wins;
 *  - without a choice, animations play, unless the system asks for less motion. Then they wait, and
 *    <html data-motion-ask> shows a message with a button that starts them (MotionNotice).
 * Never test prefers-reduced-motion anywhere else: an animation that does would stay still after the reader pressed Play.
 */
export type Motion = "on" | "paused";

const KEY = "motion";
const QUERY = "(prefers-reduced-motion: reduce)";
const listeners = new Set<() => void>();
let changes = 0;

/** Runs before the page paints, so nothing flashes. "auto" is what earlier versions of the site saved for "play". */
export const motionScript = `(function(){var c=null;try{c=localStorage.getItem("${KEY}")}catch(e){}if(c==="auto")c="on";if(c!=="on"&&c!=="paused")c=null;var s=matchMedia("${QUERY}").matches,h=document.documentElement;h.dataset.motion=c||(s?"paused":"on");h.toggleAttribute("data-motion-ask",!c&&s)})()`;

function saved(): Motion | null {
  try {
    const v = localStorage.getItem(KEY);
    return v === "paused" ? "paused" : v === "on" || v === "auto" ? "on" : null;
  } catch {
    return null;
  }
}

function show(motion: Motion, ask: boolean) {
  const html = document.documentElement;
  html.dataset.motion = motion;
  html.toggleAttribute("data-motion-ask", ask);
  changes++;
  listeners.forEach((l) => l());
}

/** The reader's choice: remembered in this browser, stronger than the setting of the system. */
export function setMotion(motion: Motion) {
  try {
    localStorage.setItem(KEY, motion);
  } catch {
    // private mode: the choice lasts for this page only
  }
  show(motion, false);
}

export const isMotionPaused = () => document.documentElement.dataset.motion === "paused";

function follow() {
  const choice = saved();
  const reduced = window.matchMedia(QUERY).matches;
  show(choice ?? (reduced ? "paused" : "on"), !choice && reduced);
}
// another tab made a choice (key is null when everything was cleared)
const onStorage = (e: StorageEvent) => {
  if (e.key === KEY || e.key === null) follow();
};
// the system setting changed while the page is open; it only counts without a choice of the reader
const onSystem = () => {
  if (!saved() && document.documentElement.hasAttribute("data-motion-ask") !== window.matchMedia(QUERY).matches) follow();
};

function subscribe(cb: () => void) {
  if (listeners.size === 0) {
    window.addEventListener("storage", onStorage);
    window.matchMedia(QUERY).addEventListener("change", onSystem);
  }
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
    if (listeners.size === 0) {
      window.removeEventListener("storage", onStorage);
      window.matchMedia(QUERY).removeEventListener("change", onSystem);
    }
  };
}

/** True while the animations of the site are paused. */
export function useMotionPaused(): boolean {
  return useSyncExternalStore(subscribe, isMotionPaused, () => false);
}

/** Goes up with every change of the site-wide state, so an animation can forget that it was played or paused by hand. */
export function useMotionChanges(): number {
  return useSyncExternalStore(subscribe, () => changes, () => 0);
}
