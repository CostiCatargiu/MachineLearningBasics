// The open demo of the gallery lives in the address bar (?tab=gallery&demo=<id>), so a link opens it and a reload keeps it.
import { useSyncExternalStore } from "react";
import { MISSION_BY_ID } from "../missions";
import { URL_EVENT, subscribeUrl } from "../missions/store";
import { ENTRY_BY_ID } from "./catalog";
import type { GalleryEntry } from "./catalog";

function readDemo() {
  const id = new URLSearchParams(window.location.search).get("demo");
  return id && ENTRY_BY_ID[id] ? id : "";
}

// the same rule as the tab strip: ?tab= wins, otherwise the tab of the mission in ?mission=
function readGalleryActive() {
  const q = new URLSearchParams(window.location.search);
  const tab = q.get("tab");
  const missionTab: string | undefined = MISSION_BY_ID[q.get("mission") ?? ""]?.tab;
  return tab ? tab === "gallery" : missionTab === "gallery";
}

/** The entry named in ?demo=, or null. */
export function useOpenDemo(): GalleryEntry | null {
  const id = useSyncExternalStore(subscribeUrl, readDemo, () => "");
  return id ? ENTRY_BY_ID[id] : null;
}

/** True when the gallery tab is the one shown, so a demo is mounted only while it can be seen. */
export function useGalleryActive(): boolean {
  return useSyncExternalStore(subscribeUrl, readGalleryActive, () => false);
}

/** Writes ?tab=gallery and ?demo= without adding a history entry. */
export function writeDemo(id: string | null) {
  const url = new URL(window.location.href);
  url.searchParams.set("tab", "gallery");
  if (id) url.searchParams.set("demo", id);
  else url.searchParams.delete("demo");
  url.hash = "";
  history.replaceState(history.state, "", url);
  window.dispatchEvent(new Event(URL_EVENT));
}
