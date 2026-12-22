"use client";

import { useEffect, useEffectEvent, useState } from "react";
import type { ReactNode } from "react";
import { compute, jobKey } from "./compute";
import type { Dones, JobOf, OpKind, OpsDone, OpsJob } from "./compute";

type Reply = { key: string; done?: OpsDone; error?: string };
type Request = { key: string; job: OpsJob; replies: ((r: Reply) => void)[] };

/**
 * Runs the image jobs of the Image operations in a Web Worker, or on the page if a worker cannot start.
 * At most one job runs and one waits: a newer request replaces the waiting one, so moving a slider never
 * builds up a queue, and the page ignores every result but the latest.
 */
class OpsRunner {
  private worker: Worker | null = null;
  private failed = false;
  private nextId = 1;
  private inFlight = new Map<number, Request>();
  private busy = false;
  private current: Request | null = null;
  private pending: Request | null = null;
  private users = 0;
  private idle: ReturnType<typeof setTimeout> | null = null;

  /** Keeps the worker alive while an operation is on screen; it stops 20 s after the last one goes. */
  retain() {
    this.users++;
    if (this.idle) clearTimeout(this.idle);
    this.idle = null;
    return () => {
      this.users--;
      if (this.users > 0) return;
      this.idle = setTimeout(() => {
        if (this.users === 0 && !this.busy) this.stop();
      }, 20000);
    };
  }

  run(key: string, job: OpsJob, reply: (r: Reply) => void) {
    // the same job is already being computed (React mounts effects twice in development): share it
    const same = this.current?.key === key ? this.current : this.pending?.key === key ? this.pending : null;
    if (same) {
      same.replies.push(reply);
      if (same === this.current) this.pending = null;
      return;
    }
    const req = { key, job, replies: [reply] };
    if (this.busy) this.pending = req;
    else this.start(req);
  }

  private send(req: Request, r: Reply) {
    for (const f of req.replies) f(r);
  }

  private stop() {
    this.worker?.terminate();
    this.worker = null;
    this.inFlight.clear();
    this.current = null;
  }

  private ensureWorker() {
    if (this.worker || this.failed) return this.worker;
    try {
      this.worker = new Worker(new URL("./ops.worker.ts", import.meta.url), { type: "module" });
      this.worker.onmessage = (e: MessageEvent<{ id: number; done?: OpsDone; error?: string }>) => {
        const req = this.inFlight.get(e.data.id);
        if (!req) return;
        this.inFlight.delete(e.data.id);
        this.send(req, { key: req.key, done: e.data.done, error: e.data.error });
        this.next();
      };
      this.worker.onerror = (e) => {
        // the worker failed: run everything on the page from now on
        e.preventDefault();
        this.worker?.terminate();
        this.worker = null;
        this.failed = true;
        const lost = [...this.inFlight.values()];
        this.inFlight.clear();
        for (const r of lost) this.onPage(r);
      };
    } catch {
      this.worker = null;
      this.failed = true;
    }
    return this.worker;
  }

  private start(req: Request) {
    this.busy = true;
    this.current = req;
    const w = this.ensureWorker();
    if (w) {
      const id = this.nextId++;
      this.inFlight.set(id, req);
      w.postMessage({ id, job: req.job });
      return;
    }
    this.onPage(req);
  }

  private onPage(req: Request) {
    setTimeout(() => {
      try {
        this.send(req, { key: req.key, done: compute(req.job) });
      } catch (e) {
        this.send(req, { key: req.key, error: e instanceof Error ? e.message : String(e) });
      }
      this.next();
    }, 0);
  }

  private next() {
    this.busy = false;
    this.current = null;
    const p = this.pending;
    this.pending = null;
    if (p) this.start(p);
  }
}

let runner: OpsRunner | null = null;
const getRunner = () => (runner ??= new OpsRunner());

export type JobState<T> = { done: T | null; pending: boolean; error: string | null };

/** Asks for the image job and returns its latest result; `pending` is true while a newer one is computed. */
export function useOpsJob<K extends OpKind>(job: JobOf<K>): JobState<Dones[K]> {
  const key = jobKey(job as OpsJob);
  const [res, setRes] = useState<Reply | null>(null);
  const request = useEffectEvent((reply: (r: Reply) => void) => getRunner().run(key, job as OpsJob, reply));
  useEffect(() => {
    let live = true;
    const release = getRunner().retain();
    request((r) => {
      if (live) setRes(r);
    });
    return () => {
      live = false;
      release();
    };
  }, [key]);
  return { done: (res?.done as Dones[K] | undefined) ?? null, pending: res?.key !== key, error: res?.key === key ? (res.error ?? null) : null };
}

/**
 * The output of a job: a placeholder before the first result, then the latest result with a small
 * "Computing..." badge over it while a newer one is on its way, so nothing moves.
 */
export function JobView<T>({ state, children, aspect = "4 / 3", cols = 2 }: { state: JobState<T>; children: (done: T) => ReactNode; aspect?: string; cols?: 1 | 2 | 3 }) {
  if (!state.done)
    return (
      <div className={`grid min-w-0 gap-3 ${cols === 3 ? "sm:grid-cols-3" : cols === 2 ? "sm:grid-cols-2" : ""}`} aria-busy data-pending="">
        {Array.from({ length: cols }, (_, i) => (
          <div
            key={i}
            className={`grid w-full place-items-center rounded-md border border-dashed border-border bg-inset/50 text-sm text-foreground/65 ${i > 0 ? "max-sm:hidden" : ""}`}
            style={{ aspectRatio: aspect }}
          >
            {i === 0 && (state.error ? <span className="text-red-600 dark:text-red-300">{state.error}</span> : "Computing…")}
          </div>
        ))}
      </div>
    );
  return (
    <div className="relative" aria-busy={state.pending} data-pending={state.pending ? "" : undefined}>
      {children(state.done)}
      {state.pending && (
        <span className="pointer-events-none absolute top-1.5 right-1.5 rounded-md border border-border bg-panel/90 px-2 py-0.5 text-xs text-foreground/80 shadow-sm" aria-live="polite">
          Computing…
        </span>
      )}
      {state.error && !state.pending && <p className="mt-1 text-xs text-red-600 dark:text-red-300">{state.error}</p>}
    </div>
  );
}
