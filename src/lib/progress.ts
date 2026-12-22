"use client";

import { useSyncExternalStore } from "react";
import { currentUser, onSignIn } from "./user";

/**
 * Progress records, keyed "kind:item":
 *   lesson:<slug>                 lesson marked complete
 *   quiz:<slug>/<quiz id>         first answer to a quiz (1 = correct)
 *   exercise:<slug>/<exercise id> best number of tests passed
 *   test:<module id>              best score on the module test
 * Saved in this browser, and on the server when the student is signed in.
 */
export type Kind = "lesson" | "quiz" | "exercise" | "test";
export type Rec = { score: number; total: number; attempts: number };
export type Records = Record<string, Rec>;

const KEY = "ml-course-progress-v2";
const OLD_KEY = "ml-course-progress";
const listeners = new Set<() => void>();
let cacheRaw: string | null | undefined;
let cache: Records = {};

function read(): Records {
  const raw = localStorage.getItem(KEY);
  if (raw === cacheRaw) return cache;
  cacheRaw = raw;
  try {
    cache = raw ? JSON.parse(raw) : migrate();
  } catch {
    cache = {};
  }
  return cache;
}

// The first version stored only a list of completed lesson slugs.
function migrate(): Records {
  try {
    const old: string[] = JSON.parse(localStorage.getItem(OLD_KEY) ?? "[]");
    return Object.fromEntries(old.map((slug) => [`lesson:${slug}`, { score: 1, total: 1, attempts: 1 }]));
  } catch {
    return {};
  }
}

function write(next: Records) {
  localStorage.setItem(KEY, JSON.stringify(next));
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

const empty: Records = {};

export function useRecords() {
  return useSyncExternalStore(subscribe, read, () => empty);
}

async function push(records: { kind: string; item: string; score: number; total: number; mode: "best" | "first" }[]) {
  if (!currentUser() || records.length === 0) return;
  try {
    await fetch("/api/progress", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ records }),
    });
  } catch {
    // Offline: the record is kept locally and sent at the next sign-in.
  }
}

/** Save a result. mode "best" keeps the highest score; "first" keeps the first answer. */
export function record(kind: Kind, item: string, score: number, total: number, mode: "best" | "first" = "best") {
  const all = read();
  const key = `${kind}:${item}`;
  const prev = all[key];
  if (mode === "first" && prev) return;
  write({
    ...all,
    [key]: { score: prev ? Math.max(prev.score, score) : score, total, attempts: (prev?.attempts ?? 0) + 1 },
  });
  void push([{ kind, item, score, total, mode }]);
}

export function unmark(kind: Kind, item: string) {
  const all = { ...read() };
  delete all[`${kind}:${item}`];
  write(all);
  // Un-completing a lesson is stored as score 0, so the server keeps the history of attempts.
  if (kind === "lesson") void push([{ kind, item, score: 0, total: 1, mode: "best" }]);
}

export function clearLocalProgress() {
  write({});
}

// On sign-in: merge the server's records into this browser, then send anything only this browser has.
if (typeof window !== "undefined") {
  onSignIn(async () => {
    try {
      const res = await fetch("/api/progress", { cache: "no-store" });
      if (!res.ok) return;
      const { records } = (await res.json()) as { records: { kind: Kind; item: string; score: number; total: number; attempts: number }[] };
      const local = read();
      const merged: Records = { ...local };
      const server = new Set<string>();
      for (const r of records) {
        const key = `${r.kind}:${r.item}`;
        server.add(key);
        const mine = local[key];
        if (r.kind === "lesson" && r.score < r.total && !mine) continue;
        merged[key] = { score: Math.max(r.score, mine?.score ?? 0), total: r.total, attempts: Math.max(r.attempts, mine?.attempts ?? 0) };
      }
      write(merged);
      const missing = Object.entries(local)
        .filter(([key, rec]) => !server.has(key) || rec.score > (records.find((r) => `${r.kind}:${r.item}` === key)?.score ?? 0))
        .map(([key, rec]) => {
          const [kind, ...rest] = key.split(":");
          return { kind, item: rest.join(":"), score: rec.score, total: rec.total, mode: kind === "quiz" ? ("first" as const) : ("best" as const) };
        });
      await push(missing);
    } catch {
      // Try again at the next sign-in.
    }
  });
}

export const isLessonDone = (r: Records, slug: string) => (r[`lesson:${slug}`]?.score ?? 0) >= 1;
