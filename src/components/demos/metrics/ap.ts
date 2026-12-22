// Matching detections to ground-truth boxes and computing average precision, for one class.
import { type Box, iou } from "../detection/geometry";

export type GroundTruth = { id: string; img: number; cls: string; box: Box };
export type Detection = { id: string; img: number; cls: string; box: Box; score: number };

export type Reason = "match" | "duplicate" | "low-iou" | "background";

export type MatchRow = {
  det: Detection;
  rank: number;
  /** Highest IoU with any ground-truth box of the same class in the same image. */
  bestIou: number;
  tp: boolean;
  /** The ground-truth box this row matched (TP) or duplicated (FP), if any. */
  gt: GroundTruth | null;
  reason: Reason;
  cumTp: number;
  cumFp: number;
  precision: number;
  recall: number;
};

/** IoU thresholds of COCO: 0.50, 0.55, ..., 0.95. */
export const COCO_THRESHOLDS = Array.from({ length: 10 }, (_, k) => (50 + 5 * k) / 100);

/**
 * Sort detections by score and label each one: TP when its best still-unmatched ground truth has IoU at least
 * `threshold`, otherwise FP (a duplicate when an already matched ground truth would have qualified).
 */
export function matchDetections(dets: Detection[], gts: GroundTruth[], threshold: number) {
  const sorted = dets.map((d, i) => ({ d, i })).sort((a, b) => b.d.score - a.d.score || a.i - b.i);
  const matched = new Set<string>();
  const nGt = gts.length;
  let cumTp = 0;
  let cumFp = 0;
  const rows: MatchRow[] = sorted.map(({ d }, k) => {
    const cands = gts.filter((g) => g.img === d.img && g.cls === d.cls).map((g) => ({ g, v: iou(d.box, g.box) }));
    const bestIou = cands.reduce((m, c) => Math.max(m, c.v), 0);
    const free = cands.filter((c) => !matched.has(c.g.id) && c.v >= threshold).sort((a, b) => b.v - a.v);
    let gt: GroundTruth | null = null;
    let reason: Reason;
    if (free.length) {
      gt = free[0].g;
      matched.add(gt.id);
      reason = "match";
      cumTp++;
    } else {
      const taken = cands.filter((c) => matched.has(c.g.id) && c.v >= threshold).sort((a, b) => b.v - a.v);
      if (taken.length) {
        gt = taken[0].g;
        reason = "duplicate";
      } else reason = bestIou > 0 ? "low-iou" : "background";
      cumFp++;
    }
    return {
      det: d,
      rank: k + 1,
      bestIou,
      tp: reason === "match",
      gt,
      reason,
      cumTp,
      cumFp,
      precision: cumTp / (cumTp + cumFp),
      recall: nGt ? cumTp / nGt : 0,
    };
  });
  return { rows, matched };
}

/** Interpolated precision: the highest precision at this recall or any higher recall. */
export function envelope(rows: { precision: number }[]) {
  const env = rows.map((r) => r.precision);
  for (let i = env.length - 2; i >= 0; i--) env[i] = Math.max(env[i], env[i + 1]);
  return env;
}

/** All-point interpolated AP (PASCAL VOC 2010 and later): one rectangle per step up in recall. */
export function apAllPoint(rows: MatchRow[]) {
  const env = envelope(rows);
  const terms: { r0: number; r1: number; p: number }[] = [];
  let prev = 0;
  rows.forEach((r, i) => {
    if (r.recall > prev) {
      terms.push({ r0: prev, r1: r.recall, p: env[i] });
      prev = r.recall;
    }
  });
  return { ap: terms.reduce((s, t) => s + (t.r1 - t.r0) * t.p, 0), terms, env };
}

/** 11-point interpolated AP (PASCAL VOC 2007): mean of the interpolated precision at recall 0, 0.1, ..., 1. */
export function ap11Point(rows: MatchRow[]) {
  const samples = Array.from({ length: 11 }, (_, k) => {
    const r = k / 10;
    const p = rows.reduce((m, row) => (row.recall >= r ? Math.max(m, row.precision) : m), 0);
    return { r, p };
  });
  return { ap: samples.reduce((s, x) => s + x.p, 0) / 11, samples };
}
