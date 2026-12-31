import type { ReactNode } from "react";
import { PROC_META } from "./meta";
import type { ProcMeta } from "./meta";

/** The settings of a procedure: slider and choice values by id. */
export type Params = Record<string, number | string>;

/** A question about the coming step, asked in Predict mode before the step is shown. */
export type Ask = { q: string; options: string[]; answer: number };

/** One step: the line of code that runs, what it did in words, the variables, and the state the picture draws. */
export type Frame<S> = {
  /** Tag of the code line, written as "#@tag" at the end of that line in code(). */
  at: string;
  /** One or two short sentences. **Bold** is allowed. */
  note: string;
  vars?: [string, string | number][];
  s: S;
  ask?: Ask;
};

export type Control =
  | { kind: "choice"; id: string; label: string; options: [value: string | number, label: string][] }
  | { kind: "range"; id: string; label: string; min: number; max: number; step: number };

/** A useful example: one click sets the values and jumps to the result. */
export type Try = { label: string; set: Params; look: string };

export type GroupId = "cnn" | "detect" | "classify" | "train" | "llm" | "gen" | "yolo";

export type Procedure<S = unknown> = ProcMeta & {
  id: string;
  input: string;
  output: string;
  /** Where an engineer meets it. */
  use: string;
  /** Two or three facts to know by heart. */
  remember: string[];
  /** The mistake people make in code. */
  bug: string;
  defaults: Params;
  controls: Control[];
  tries: Try[];
  /** Runnable Python for the current settings. A line that a step points at ends in "#@tag". */
  code: (p: Params) => string;
  run: (p: Params) => { frames: Frame<S>[]; result: number[] };
  /** A Python expression for the same numbers as `result`; scripts/check-procedures.mjs compares the two. */
  check: string;
  View: (props: { s: S; p: Params; set?: (patch: Params) => void }) => ReactNode;
  /** Which step makes the best small picture, as a share of the run (default 0.6). */
  thumb?: number;
  /** Settings that only move numbers: keep the current step when they change. */
  live?: boolean;
};

export type AnyProcedure = Procedure<never>;
/** Adds the name, group and lesson from meta.ts. */
export const define = <S,>(p: Omit<Procedure<S>, keyof ProcMeta>) => ({ ...PROC_META[p.id], ...p }) as unknown as AnyProcedure;

export const num = (p: Params, k: string) => Number(p[k]);
export const f1 = (v: number) => v.toFixed(1);
export const f2 = (v: number) => v.toFixed(2);
export const f3 = (v: number) => v.toFixed(3);
/** Up to d decimals, without trailing zeros. */
export const short = (v: number, d = 2) => String(Number(v.toFixed(d)));

/** A question with the right answer placed at a position that depends on the question, so it is not always first. */
export function ask(q: string, right: string, wrong: string[], seed = 0): Ask {
  const others = [...new Set(wrong)].filter((w) => w !== right).slice(0, 3);
  let h = seed + q.length * 7;
  for (const c of right) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const answer = h % (others.length + 1);
  return { q, options: [...others.slice(0, answer), right, ...others.slice(answer)], answer };
}

/** The code as shown and run (tags removed), and the line of each tag. */
export function readCode(src: string) {
  const at: Record<string, number> = {};
  const lines = src.split("\n").map((l, i) => {
    const m = /\s*#@(\w+)\s*$/.exec(l);
    if (!m) return l;
    at[m[1]] = i;
    return l.slice(0, m.index);
  });
  return { lines, at, text: lines.join("\n") };
}
