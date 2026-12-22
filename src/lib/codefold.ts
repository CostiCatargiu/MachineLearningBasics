"use client";

import { useSyncExternalStore } from "react";

/**
 * Whether code blocks start collapsed on every page. Saved in this browser and mirrored on
 * <html data-code="folded">, so CSS hides the code before the page paints (no flash on load).
 * A single block can still be opened or closed by hand: it then carries data-fold-local="open|closed".
 */
export type CodePref = "open" | "folded";

const KEY = "code";
const listeners = new Set<() => void>();

function read(): CodePref {
  try {
    return localStorage.getItem(KEY) === "folded" ? "folded" : "open";
  } catch {
    return "open";
  }
}

export function setCodePref(pref: CodePref) {
  try {
    localStorage.setItem(KEY, pref);
  } catch {
    // private mode: the choice lasts for this page only
  }
  if (pref === "folded") document.documentElement.dataset.code = "folded";
  else delete document.documentElement.dataset.code;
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

export function useCodePref(): CodePref {
  return useSyncExternalStore(subscribe, read, () => "open");
}

/** Sets data-code on <html> before the page paints. */
export const codeFoldScript = `try{if(localStorage.getItem("code")==="folded")document.documentElement.dataset.code="folded"}catch(e){}`;
