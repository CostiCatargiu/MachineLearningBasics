"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { compute } from "./compute";
import type { Done, Job } from "./compute";

type Request = { channel: string; key: string; job: Job };
export type Result = { key: string; done?: Done; error?: string };

/**
 * Runs lab jobs in a Web Worker, or on the page if a worker cannot start. Each channel ("filter",
 * "pipeline", "thumbs") has at most one job running and one waiting: a newer request replaces the
 * waiting one, so dragging a slider never builds up a queue.
 */
class LabRunner {
  private worker: Worker | null = null;
  private nextId = 1;
  private inFlight = new Map<number, Request>();
  private busy = new Set<string>();
  private pending = new Map<string, Request>();

  constructor(private onResult: (req: Request, done?: Done, error?: string) => void) {
    try {
      this.worker = new Worker(new URL("./lab.worker.ts", import.meta.url));
      this.worker.onmessage = (e: MessageEvent<{ id: number; done?: Done; error?: string }>) => {
        const req = this.inFlight.get(e.data.id);
        if (!req) return;
        this.inFlight.delete(e.data.id);
        this.onResult(req, e.data.done, e.data.error);
        this.next(req.channel);
      };
      this.worker.onerror = () => {
        // the worker failed: run everything on the page from now on
        this.worker?.terminate();
        this.worker = null;
        const lost = [...this.inFlight.values()];
        this.inFlight.clear();
        for (const r of lost) this.start(r);
      };
    } catch {
      this.worker = null;
    }
  }

  run(req: Request) {
    if (this.busy.has(req.channel)) this.pending.set(req.channel, req);
    else this.start(req);
  }

  stop() {
    this.worker?.terminate();
    this.worker = null;
    this.inFlight.clear();
    this.pending.clear();
    this.busy.clear();
  }

  private start(req: Request) {
    this.busy.add(req.channel);
    if (this.worker) {
      const id = this.nextId++;
      this.inFlight.set(id, req);
      this.worker.postMessage({ id, job: req.job });
      return;
    }
    setTimeout(() => {
      try {
        this.onResult(req, compute(req.job));
      } catch (e) {
        this.onResult(req, undefined, e instanceof Error ? e.message : String(e));
      }
      this.next(req.channel);
    }, 0);
  }

  private next(channel: string) {
    this.busy.delete(channel);
    const p = this.pending.get(channel);
    if (p) {
      this.pending.delete(channel);
      this.start(p);
    }
  }
}

export function useLabWorker() {
  const [results, setResults] = useState<Record<string, Result>>({});
  const runner = useRef<LabRunner | null>(null);

  useEffect(
    () => () => {
      runner.current?.stop();
      runner.current = null;
    },
    [],
  );

  /** Asks for a job (call it from effects or handlers); the result appears in results[channel] with the same key. */
  const run = useCallback((channel: string, key: string, job: Job) => {
    if (!runner.current) {
      runner.current = new LabRunner((req, done, error) =>
        setResults((r) => ({ ...r, [req.channel]: { key: req.key, done, error } })),
      );
    }
    runner.current.run({ channel, key, job });
  }, []);

  return { results, run };
}
