"use client";

import { useSyncExternalStore } from "react";

/**
 * The reader's motion preference, shared by every animation on the site:
 * "auto" follows the operating system's "reduce motion" setting, "paused" stops every animation
 * until the reader plays one by hand. Saved in this browser.
 */
export type MotionPref = "auto" | "paused";

const KEY = "motion";
const listeners = new Set<() => void>();

function read(): MotionPref {
  try {
    return localStorage.getItem(KEY) === "paused" ? "paused" : "auto";
  } catch {
    return "auto";
  }
}

export function setMotionPref(pref: MotionPref) {
  try {
    localStorage.setItem(KEY, pref);
  } catch {
    // private mode: the choice lasts for this page only
  }
  document.documentElement.dataset.motion = pref;
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => e.key === KEY && cb();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

export function useMotionPref(): MotionPref {
  return useSyncExternalStore(subscribe, read, () => "auto");
}

const reducedQuery = "(prefers-reduced-motion: reduce)";
const subscribeReduced = (cb: () => void) => {
  const mq = window.matchMedia(reducedQuery);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

/** True when animations should start paused: the reader paused all of them, or the system asks for less motion. */
export function useStartPaused(): boolean {
  const pref = useMotionPref();
  const reduced = useSyncExternalStore(subscribeReduced, () => window.matchMedia(reducedQuery).matches, () => false);
  return pref === "paused" || reduced;
}

/** Sets data-motion on <html> before the page paints, so CSS animations stay still from the start. */
export const motionScript = `try{if(localStorage.getItem("motion")==="paused")document.documentElement.dataset.motion="paused"}catch(e){}`;
