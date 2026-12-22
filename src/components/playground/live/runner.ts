// Talks to the detector worker. If the worker cannot start, the same code runs on the page.
import type { Detected, Loaded, Progress } from "./engine";

type Pending = { resolve: (v: unknown) => void; reject: (e: Error) => void; onProgress?: (p: Progress) => void };
type Reply = { id: number; done?: unknown; error?: string; progress?: Progress };

export class DetectorRunner {
  private worker: Worker | null = null;
  private nextId = 1;
  private pending = new Map<number, Pending>();
  /** "worker" or "page", for the note under the timings. */
  where: "worker" | "page" = "worker";

  constructor() {
    try {
      this.worker = new Worker(new URL("./detector.worker.ts", import.meta.url), { type: "module" });
      this.worker.onmessage = (e: MessageEvent<Reply>) => {
        const p = this.pending.get(e.data.id);
        if (!p) return;
        if (e.data.progress) {
          p.onProgress?.(e.data.progress);
          return;
        }
        this.pending.delete(e.data.id);
        if (e.data.error) p.reject(new Error(e.data.error));
        else p.resolve(e.data.done);
      };
      this.worker.onerror = (e) => {
        e.preventDefault();
        this.fallBack(new Error(e.message || "The detector worker stopped"));
      };
    } catch {
      this.worker = null;
      this.where = "page";
    }
  }

  private fallBack(err: Error) {
    this.worker?.terminate();
    this.worker = null;
    this.where = "page";
    for (const p of this.pending.values()) p.reject(err);
    this.pending.clear();
  }

  private ask<T>(msg: object, transfer: Transferable[] = [], onProgress?: (p: Progress) => void): Promise<T> {
    const worker = this.worker;
    if (!worker) return Promise.reject(new Error("no worker"));
    const id = this.nextId++;
    return new Promise<T>((resolve, reject) => {
      this.pending.set(id, { resolve: resolve as (v: unknown) => void, reject, onProgress });
      worker.postMessage({ id, ...msg }, transfer);
    });
  }

  /** Loads the runtime and a model; loading another model frees the previous one. hint is the input size to use if the model does not say. */
  async load(url: string, hint: number, onProgress: (p: Progress) => void): Promise<Loaded> {
    if (this.worker) {
      try {
        return await this.ask<Loaded>({ type: "load", url, hint }, [], onProgress);
      } catch (e) {
        if (this.worker) throw e;
      }
    }
    const engine = await import("./engine");
    return engine.loadDetector(url, hint, onProgress);
  }

  /** Runs the model on a square RGBA picture of the model's input size. The pixel buffer is handed over to the worker. */
  async detect(rgba: Uint8ClampedArray): Promise<Detected> {
    if (this.worker) return this.ask<Detected>({ type: "detect", rgba }, [rgba.buffer]);
    const engine = await import("./engine");
    return engine.detect(rgba);
  }

  stop() {
    this.fallBack(new Error("stopped"));
  }
}
