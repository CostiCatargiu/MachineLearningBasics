"use client";

import { useSyncExternalStore } from "react";
import type { GuideId } from "@/content/pageGuides";

/**
 * Which page guides the reader has closed. Saved in this browser and mirrored on <html data-guides-closed="course history">,
 * so the CSS below hides them before the page paints and nothing jumps on load.
 */
const KEY = "guides-closed";
const EVENT = "guides-closed";
const read = () => document.documentElement.dataset.guidesClosed ?? "";

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  return () => window.removeEventListener(EVENT, cb);
}

export function useGuideClosed(id: GuideId) {
  return useSyncExternalStore(subscribe, () => read().split(" ").includes(id), () => false);
}

export function setGuideClosed(id: GuideId, closed: boolean) {
  const ids = new Set(read().split(" ").filter(Boolean));
  if (closed) ids.add(id);
  else ids.delete(id);
  const value = [...ids].join(" ");
  document.documentElement.dataset.guidesClosed = value;
  try {
    localStorage.setItem(KEY, value);
  } catch {
    // private mode: the choice lasts until the page is closed
  }
  window.dispatchEvent(new Event(EVENT));
}
