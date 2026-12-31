// One opened-up YOLOX-nano for the whole page: when one demo has started it, the others can use it too.
import { useSyncExternalStore } from "react";
import type { Look } from "./xrayEngine";

type State = { status: "off" | "loading" | "ready" | "failed"; loaded: number; total: number };
type Reply = { id: number; done?: unknown; error?: string; loaded?: number; total?: number };
type Wait = { resolve: (v: unknown) => void; reject: (e: Error) => void };

const OFF: State = { status: "off", loaded: 0, total: 0 };
let state: State = OFF;
const listeners = new Set<() => void>();
const set = (s: State) => {
  state = s;
  listeners.forEach((l) => l());
};
let worker: Worker | null = null;
let onPage = false;
let nextId = 1;
const waiting = new Map<number, Wait>();

function ask<T>(msg: object, transfer: Transferable[] = []): Promise<T> {
  if (!worker) {
    worker = new Worker(new URL("./xray.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = (e: MessageEvent<Reply>) => {
      const { id, done, error, loaded, total } = e.data;
      if (loaded !== undefined) return set({ status: "loading", loaded, total: total ?? 0 });
      const w = waiting.get(id);
      waiting.delete(id);
      if (error) w?.reject(new Error(error));
      else w?.resolve(done);
    };
    worker.onerror = (e) => {
      e.preventDefault();
      worker?.terminate();
      worker = null;
      onPage = true;
      waiting.forEach((w) => w.reject(new Error("The worker stopped")));
      waiting.clear();
    };
  }
  const id = nextId++;
  return new Promise<T>((resolve, reject) => {
    waiting.set(id, { resolve: resolve as (v: unknown) => void, reject });
    worker?.postMessage({ id, ...msg }, transfer);
  });
}

export async function startXray() {
  if (state.status === "loading" || state.status === "ready") return;
  set({ status: "loading", loaded: 0, total: 0 });
  try {
    try {
      if (onPage) throw new Error("no worker");
      await ask({ type: "load" });
    } catch (e) {
      if (worker) throw e;
      onPage = true;
      const engine = await import("./xrayEngine");
      await engine.loadXray((loaded, total) => set({ status: "loading", loaded, total }));
    }
    set({ ...state, status: "ready" });
  } catch {
    set({ ...OFF, status: "failed" });
  }
}

/** One pass of the network over a 416 × 416 RGBA picture. */
export async function xrayLook(rgba: Uint8ClampedArray, maps = true): Promise<Look> {
  if (!onPage) return ask<Look>({ type: "look", rgba, maps });
  const engine = await import("./xrayEngine");
  return engine.look(rgba, maps);
}

export function useXray() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
    () => OFF,
  );
}
