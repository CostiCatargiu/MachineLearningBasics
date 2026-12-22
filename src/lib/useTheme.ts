"use client";

import { useSyncExternalStore } from "react";

export type Theme = "dark" | "light";

function read(): Theme {
  return document.documentElement.dataset.theme === "light" ? "light" : "dark";
}

function subscribe(cb: () => void) {
  const observer = new MutationObserver(cb);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}

/**
 * The site theme from data-theme on <html>, for drawings that CSS cannot restyle (2D canvas).
 * The server and the first client render see "dark"; the hook then switches to the real theme.
 */
export function useTheme(): Theme {
  return useSyncExternalStore(subscribe, read, () => "dark");
}
