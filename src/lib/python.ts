"use client";

import { asset } from "@/lib/site";
import { useSyncExternalStore } from "react";

export type Phase = "idle" | "runtime" | "packages" | "ready" | "error";

export type FileProgress = { file: string; loaded: number; done: boolean };

export type LoaderState = {
  phase: Phase;
  /** What Python is doing right now, for example "Loading numpy, matplotlib". */
  text: string;
  /** Files downloaded in the current loading session. */
  files: FileProgress[];
  /** When the current loading session started (ms since epoch). */
  startedAt: number | null;
  /** Runs started by the student that have not finished yet. */
  waiting: number;
  /** auto: show while a run waits for loading; open: shown on request; closed: hidden until the next run. */
  panel: "auto" | "open" | "closed";
};

type WorkerMessage =
  | { type: "stage"; phase: Phase; text: string }
  | { type: "download"; file: string; loaded: number; done: boolean }
  | { id: number; type: "status" | "stdout" | "stderr" | "error"; text: string }
  | { id: number; type: "done"; result?: string; images: string[] };

export type RunCallbacks = {
  onStdout?: (text: string) => void;
  onStderr?: (text: string) => void;
  onStatus?: (text: string) => void;
};

export type RunResult = { ok: boolean; result?: string; images: string[]; error?: string };

type Pending = RunCallbacks & { resolve: (r: RunResult) => void };

const initial: LoaderState = { phase: "idle", text: "", files: [], startedAt: null, waiting: 0, panel: "auto" };

let state = initial;
const listeners = new Set<() => void>();

function update(patch: Partial<LoaderState>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function useLoader() {
  return useSyncExternalStore(subscribe, () => state, () => initial);
}

export const isLoading = (p: Phase) => p === "runtime" || p === "packages";

export function openLoaderDetails() {
  update({ panel: "open" });
}

export function closeLoaderDetails() {
  update({ panel: "closed" });
}

let worker: Worker | null = null;
let nextId = 1;
const pending = new Map<number, Pending>();

function failAll(message: string) {
  pending.forEach((p) => p.resolve({ ok: false, images: [], error: message }));
  pending.clear();
  update({ waiting: 0 });
}

function onStage(phase: Phase, text: string) {
  // A new loading session starts with an empty file list and a fresh timer.
  const starting = isLoading(phase) && !isLoading(state.phase);
  update({
    phase,
    text,
    ...(starting ? { files: [], startedAt: Date.now() } : {}),
  });
}

function onDownload(file: string, loaded: number, done: boolean) {
  const files = state.files.slice();
  const i = files.findIndex((f) => f.file === file);
  const entry = { file, loaded, done };
  if (i >= 0) files[i] = entry;
  else files.push(entry);
  update({ files });
}

function getWorker() {
  if (worker) return worker;
  worker = new Worker(asset("/pyodide-worker.mjs"), { type: "module" });
  worker.onerror = (e) => {
    const msg = `Python could not start${e.message ? `: ${e.message}` : "."} Check your internet connection and reload the page.`;
    onStage("error", msg);
    failAll(msg);
  };
  worker.onmessage = (e: MessageEvent<WorkerMessage>) => {
    const msg = e.data;
    if (msg.type === "stage") {
      onStage(msg.phase, msg.text);
      return;
    }
    if (msg.type === "download") {
      onDownload(msg.file, msg.loaded, msg.done);
      return;
    }
    const p = pending.get(msg.id);
    if (!p) return;
    switch (msg.type) {
      case "status":
        p.onStatus?.(msg.text);
        break;
      case "stdout":
        p.onStdout?.(msg.text);
        break;
      case "stderr":
        p.onStderr?.(msg.text);
        break;
      case "error":
      case "done":
        pending.delete(msg.id);
        update({ waiting: pending.size });
        p.resolve(
          msg.type === "done"
            ? { ok: true, result: msg.result, images: msg.images }
            : { ok: false, images: [], error: msg.text },
        );
        break;
    }
  };
  return worker;
}

/**
 * Starts downloading Python, and the packages this code imports, in the background,
 * for example when a code cell scrolls into view.
 */
export function preloadPython(code?: string) {
  const w = getWorker();
  if (code) w.postMessage({ type: "preload", code });
}

export function isPythonReady() {
  return state.phase === "ready";
}

export function runPython(code: string, callbacks: RunCallbacks = {}): Promise<RunResult> {
  // After a failed start (for example no network), try again with a fresh interpreter.
  if (state.phase === "error") {
    worker?.terminate();
    worker = null;
    update({ ...initial });
  }
  const w = getWorker();
  const id = nextId++;
  return new Promise((resolve) => {
    pending.set(id, { ...callbacks, resolve });
    update({ waiting: pending.size, panel: state.panel === "closed" ? "auto" : state.panel });
    w.postMessage({ type: "run", id, code });
  });
}

/** Kills the interpreter (stops infinite loops). Variables from earlier cells are lost. */
export function restartPython() {
  worker?.terminate();
  worker = null;
  failAll("Stopped. Python was restarted, so earlier variables are gone.");
  update({ ...initial });
}
