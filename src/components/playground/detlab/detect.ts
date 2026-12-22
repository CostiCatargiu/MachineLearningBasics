// Simulated detector output, NMS and matching for the Detection lab. All IoU values and the NMS itself
// come from src/lib/rotated.ts; this file only generates seeded candidates and counts the results.

import { enclosingBox, iouXYXY, nms, rotatedIoU } from "@/lib/rotated";
import type { RBox, XYXY } from "@/lib/rotated";
import { seeded } from "../../demos/ui";
import type { Scene } from "./scenes";

export type BoxType = "upright" | "oriented";

export type Candidate = { id: number; cls: string; score: number; box: RBox; upright: XYXY; /** index of the object it was made from, -1 for a false alarm */ src: number };

const deg = (d: number) => (d * Math.PI) / 180;

/** 2 to 4 noisy detections per object plus a few false alarms, the same every time for a scene. */
export function makeCandidates(scene: Scene, seed = 1): Candidate[] {
  const r = seeded(seed * 7919 + scene.id.length * 131 + scene.objects.length);
  const out: Candidate[] = [];
  const push = (cls: string, score: number, box: RBox, src: number) => out.push({ id: out.length, cls, score: Math.round(score * 100) / 100, box, upright: enclosingBox(box), src });
  scene.objects.forEach((o, i) => {
    const n = 2 + Math.floor(r() * 3);
    const best = 0.55 + r() * 0.4;
    for (let k = 0; k < n; k++) {
      const b = o.box;
      // jitter in the box's own frame: along its width, along its height, then size and angle
      const du = (r() - 0.5) * 0.1 * b.w;
      const dv = (r() - 0.5) * 0.1 * b.h;
      const c = Math.cos(b.angle);
      const s = Math.sin(b.angle);
      const box: RBox = {
        cx: b.cx + du * c - dv * s,
        cy: b.cy + du * s + dv * c,
        w: b.w * (0.95 + r() * 0.1),
        h: b.h * (0.94 + r() * 0.12),
        angle: b.angle + deg((r() - 0.5) * 5),
      };
      push(o.cls, k === 0 ? best : best * (0.5 + r() * 0.45), box, i);
    }
  });
  const classes = [...new Set(scene.objects.map((o) => o.cls))];
  for (let k = 0; k < 4; k++) {
    const like = scene.objects[Math.floor(r() * scene.objects.length)].box;
    const f = 0.7 + r() * 0.4;
    push(
      classes[Math.floor(r() * classes.length)],
      0.06 + r() * 0.4,
      { cx: 40 + r() * 560, cy: 40 + r() * 400, w: like.w * f, h: like.h * f, angle: like.angle === 0 ? 0 : r() * Math.PI },
      -1,
    );
  }
  return out;
}

const iouOf = (type: BoxType) =>
  type === "oriented" ? (a: Candidate, b: Candidate) => rotatedIoU(a.box, b.box) : (a: Candidate, b: Candidate) => iouXYXY(a.upright, b.upright);

export type NmsStep = { kept: number; removed: number[] };

export type NmsResult = {
  /** candidate ids at or above the score threshold, by falling score */
  live: number[];
  kept: number[];
  removed: number[];
  /** one step per kept box, in the order NMS keeps them: the box and the boxes it removes */
  steps: NmsStep[];
};

/** Per-class NMS (as Ultralytics does by default) with nms() from rotated.ts. */
export function runNms(cands: Candidate[], type: BoxType, scoreThr: number, iouThr: number): NmsResult {
  const iou = iouOf(type);
  const live = cands.filter((c) => c.score >= scoreThr).sort((a, b) => b.score - a.score || a.id - b.id);
  const keptSet = new Set<number>();
  const byClass = new Map<string, Candidate[]>();
  for (const c of live) byClass.set(c.cls, [...(byClass.get(c.cls) ?? []), c]);
  for (const group of byClass.values()) {
    const idx = nms(
      group,
      group.map((c) => c.score),
      iouThr,
      iou,
    );
    idx.forEach((i) => keptSet.add(group[i].id));
  }
  const order = new Map(live.map((c, i) => [c.id, i]));
  const kept = live.filter((c) => keptSet.has(c.id));
  const steps: NmsStep[] = kept.map((k) => ({ kept: k.id, removed: [] }));
  const removed: number[] = [];
  for (const c of live) {
    if (keptSet.has(c.id)) continue;
    removed.push(c.id);
    // the box that removed it: the first kept box of its class, ahead of it in the ranking, that overlaps it enough
    const by = kept.findIndex((k) => k.cls === c.cls && order.get(k.id)! < order.get(c.id)! && iou(k, c) > iouThr);
    if (by >= 0) steps[by].removed.push(c.id);
  }
  return { live: live.map((c) => c.id), kept: kept.map((c) => c.id), removed, steps };
}

export type Status = "tp" | "dup" | "fp";

export type Match = {
  /** status of each detection, by candidate id */
  status: Map<number, Status>;
  /** for a true positive or a duplicate: the object it covers */
  object: Map<number, number>;
  /** objects that no detection found */
  missed: number[];
};

/** Greedy matching by falling score: a detection is a true positive if it overlaps a free object of its class by IoU >= 0.5. */
export function match(scene: Scene, cands: Candidate[], ids: number[], type: BoxType, thr = 0.5): Match {
  const dets = ids.map((i) => cands[i]).sort((a, b) => b.score - a.score || a.id - b.id);
  const used = new Set<number>();
  const status = new Map<number, Status>();
  const object = new Map<number, number>();
  for (const d of dets) {
    let best = -1;
    let bestIoU = thr;
    let dupOf = -1;
    scene.objects.forEach((o, i) => {
      if (o.cls !== d.cls) return;
      const v = type === "oriented" ? rotatedIoU(d.box, o.box) : iouXYXY(d.upright, enclosingBox(o.box));
      if (v < thr) return;
      if (used.has(i)) {
        if (dupOf < 0) dupOf = i;
        return;
      }
      if (v >= bestIoU) {
        bestIoU = v;
        best = i;
      }
    });
    if (best >= 0) {
      used.add(best);
      status.set(d.id, "tp");
      object.set(d.id, best);
    } else if (dupOf >= 0) {
      status.set(d.id, "dup");
      object.set(d.id, dupOf);
    } else status.set(d.id, "fp");
  }
  const missed = scene.objects.map((_, i) => i).filter((i) => !used.has(i));
  return { status, object, missed };
}

export type Metrics = {
  type: BoxType;
  tp: number;
  fp: number;
  missed: number;
  precision: number;
  recall: number;
  f1: number;
  /** all-point interpolated AP at IoU 0.5 */
  ap50: number;
  /** recall and precision after each ranked detection */
  curve: { r: number; p: number; score: number }[];
};

/**
 * Precision, recall and F1 at the score threshold, and the precision-recall curve and AP50 over every
 * candidate that survives NMS (no score threshold), ranked by score.
 */
export function metrics(scene: Scene, cands: Candidate[], type: BoxType, scoreThr: number, iouThr: number): Metrics {
  const all = runNms(cands, type, 0, iouThr);
  const m = match(scene, cands, all.kept, type);
  const ranked = all.kept.map((i) => cands[i]).sort((a, b) => b.score - a.score || a.id - b.id);
  const total = scene.objects.length;
  let tp = 0;
  let fp = 0;
  const curve = ranked.map((d) => {
    if (m.status.get(d.id) === "tp") tp++;
    else fp++;
    return { r: tp / total, p: tp / (tp + fp), score: d.score };
  });
  // all-point AP: the area under the precision envelope (the best precision at this recall or higher)
  let ap = 0;
  let prevR = 0;
  for (let i = 0; i < curve.length; i++) {
    if (curve[i].r <= prevR) continue;
    let env = 0;
    for (let j = i; j < curve.length; j++) env = Math.max(env, curve[j].p);
    ap += (curve[i].r - prevR) * env;
    prevR = curve[i].r;
  }
  const at = ranked.filter((d) => d.score >= scoreThr);
  const tpAt = at.filter((d) => m.status.get(d.id) === "tp").length;
  const fpAt = at.length - tpAt;
  const precision = at.length ? tpAt / at.length : 0;
  const recall = total ? tpAt / total : 0;
  const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;
  return { type, tp: tpAt, fp: fpAt, missed: total - tpAt, precision, recall, f1, ap50: ap, curve };
}
