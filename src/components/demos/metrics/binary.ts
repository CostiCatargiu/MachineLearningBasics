// Binary classification metrics for the confusion matrix demo: a seeded dataset, counts at a threshold, PR and ROC curves.
import { seeded, gaussian } from "../ui";

export type Item = { id: number; label: 0 | 1; score: number; emoji: string };
export type Counts = { tp: number; fp: number; fn: number; tn: number };
export type Outcome = "tp" | "fp" | "fn" | "tn";

const NEG_EMOJI = ["🐶", "🦊", "🐰", "🐻", "🐼", "🐭"];
const N = 40;
const clip = (v: number) => Math.min(0.98, Math.max(0.02, v));
const r2 = (v: number) => Math.round(v * 100) / 100;

// The noise of every item is drawn once, so switching the model moves the same items.
const rand = seeded(14);
const POS_NOISE = Array.from({ length: 20 }, () => gaussian(rand));
const NEG_NOISE = Array.from({ length: 36 }, () => gaussian(rand));

export function makeDataset(rare: boolean, strong: boolean): Item[] {
  const nPos = rare ? 4 : 20;
  const [mp, mn, sd] = strong ? [0.68, 0.34, 0.16] : [0.6, 0.42, 0.19];
  const items: Item[] = [];
  for (let i = 0; i < nPos; i++) items.push({ id: i, label: 1, score: r2(clip(mp + sd * POS_NOISE[i])), emoji: "🐱" });
  for (let i = 0; i < N - nPos; i++)
    items.push({ id: 100 + i, label: 0, score: r2(clip(mn + sd * NEG_NOISE[i])), emoji: NEG_EMOJI[i % NEG_EMOJI.length] });
  return items;
}

export const outcome = (it: Item, t: number): Outcome =>
  it.score >= t ? (it.label ? "tp" : "fp") : it.label ? "fn" : "tn";

export function countAt(items: Item[], t: number): Counts {
  const c: Counts = { tp: 0, fp: 0, fn: 0, tn: 0 };
  for (const it of items) c[outcome(it, t)]++;
  return c;
}

/** A ratio that is defined as 0 when the denominator is 0. */
export const safe = (a: number, b: number) => (b > 0 ? a / b : 0);

export function metrics(c: Counts) {
  const n = c.tp + c.fp + c.fn + c.tn;
  const precision = safe(c.tp, c.tp + c.fp);
  const recall = safe(c.tp, c.tp + c.fn);
  return {
    accuracy: safe(c.tp + c.tn, n),
    precision,
    recall,
    specificity: safe(c.tn, c.tn + c.fp),
    fpr: safe(c.fp, c.fp + c.tn),
    f1: safe(2 * precision * recall, precision + recall),
  };
}

/** One point per distinct score used as the threshold, from the highest score down. */
export function curves(items: Item[]) {
  const ths = [...new Set(items.map((i) => i.score))].sort((a, b) => b - a);
  const roc = [{ x: 0, y: 0 }];
  const pr: { x: number; y: number }[] = [];
  let ap = 0;
  let prevR = 0;
  for (const t of ths) {
    const m = metrics(countAt(items, t));
    roc.push({ x: m.fpr, y: m.recall });
    pr.push({ x: m.recall, y: m.precision });
    ap += (m.recall - prevR) * m.precision;
    prevR = m.recall;
  }
  let auc = 0;
  for (let i = 1; i < roc.length; i++) auc += ((roc[i].x - roc[i - 1].x) * (roc[i].y + roc[i - 1].y)) / 2;
  return { roc, pr, auc, ap };
}
