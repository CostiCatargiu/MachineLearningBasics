"use client";

import { AMBER, BoxR, CYAN, Car, GREEN, PINK, Person, T } from "./kit";
import type { B } from "./kit";
import { ask, define, f2, num } from "./types";
import type { Frame } from "./types";

const iou = (a: B, b: B) => {
  const i = Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
  return i / ((a[2] - a[0]) * (a[3] - a[1]) + (b[2] - b[0]) * (b[3] - b[1]) - i);
};

// ---------- one picture through two stages ----------
const PRO: { b: B; s: number; p: number[]; t: number[] }[] = [
  { b: [50, 50, 150, 120], s: 0.92, p: [0.04, 0.95, 0.01], t: [-0.05, 0.14, 0.1, 0] },
  { b: [56, 54, 158, 124], s: 0.9, p: [0.06, 0.92, 0.02], t: [-0.12, 0.09, 0.08, 0] },
  { b: [195, 50, 248, 150], s: 0.85, p: [0.09, 0.02, 0.89], t: [-0.03, -0.05, -0.28, 0.1] },
  { b: [30, 70, 170, 140], s: 0.81, p: [0.2, 0.78, 0.02], t: [-0.04, -0.14, -0.24, 0] },
  { b: [255, 110, 310, 190], s: 0.6, p: [0.93, 0.04, 0.03], t: [0, 0, 0, 0] },
  { b: [180, 20, 236, 120], s: 0.55, p: [0.35, 0.02, 0.63], t: [0.2, 0.24, -0.32, 0.1] },
];
const CLASS = ["background", "car", "person"];
const HUE = ["#94a3b8", CYAN, PINK];
const moved = (i: number): B => {
  const { b, t } = PRO[i];
  const [w, h] = [b[2] - b[0], b[3] - b[1]];
  const [x, y] = [(b[0] + b[2]) / 2 + t[0] * w, (b[1] + b[3]) / 2 + t[1] * h];
  const [W, H] = [w * Math.exp(t[2]), h * Math.exp(t[3])];
  return [x - W / 2, y - H / 2, x + W / 2, y + H / 2];
};
type PassS = { stage: number; go: number[]; at: number; seen: number[]; keep: number[]; end: number[] };
export const twoStagePass = define<PassS>({
  id: "two-stage-pass",
  input: "Boxes that may hold an object",
  output: "One box with a class per object",
  use: "The test-time path of Faster R-CNN and Mask R-CNN. A one-stage detector stops after the first list, because its boxes already have a class.",
  remember: ["The first stage knows no classes. It only says “maybe something here”.", "The second stage may say “background”. That is why the first one can afford to be generous.", "An object without a proposal is lost. The second stage cannot find it again."],
  bug: "Keeping too few proposals. The scores look excellent, but objects are missing, and no later step reports it.",
  defaults: { top: 4 },
  thumb: 0.72,
  controls: [{ kind: "range", id: "top", label: "Proposals to keep", min: 1, max: 5, step: 1 }],
  tries: [
    { label: "Only one proposal", set: { top: 1 }, look: "The car is found, the person is lost. The second stage never saw a box around the person." },
    { label: "Two are enough here", set: { top: 2 }, look: "One proposal per object, and both objects are found. More proposals would only cost time in this picture." },
    { label: "Five proposals", set: { top: 5 }, look: "The same two objects at the end, for more than twice the work. One proposal was a bush and is dropped as background." },
  ],
  code: (p) => `import numpy as np

# stage 1 gives boxes and one score each: "maybe an object"
boxes = np.array(${JSON.stringify(PRO.map((q) => q.b)).replaceAll("],[", "],\n                  [")}, float)  #@all
maybe = np.array(${JSON.stringify(PRO.map((q) => q.s))})

def iou(a, b):
    w = min(a[2], b[2]) - max(a[0], b[0])
    h = min(a[3], b[3]) - max(a[1], b[1])
    i = max(0, w) * max(0, h)
    return i / ((a[2]-a[0]) * (a[3]-a[1]) + (b[2]-b[0]) * (b[3]-b[1]) - i)

def nms(boxes, score, limit):
    keep = []
    for i in np.argsort(-score):
        if all(iou(boxes[i], boxes[j]) <= limit for j in keep):
            keep.append(i)
    return keep

go = nms(boxes, maybe, 0.7)  #@merge
go = go[:${p.top}]  #@top

# stage 2 answers for each box: background, car, person, and 4 corrections
# (in a real network these numbers come from the crop of the feature maps)
prob = np.array(${JSON.stringify(PRO.map((q) => q.p)).replaceAll("],[", "],\n                 [")})
fix = np.array(${JSON.stringify(PRO.map((q) => q.t)).replaceAll("],[", "],\n                [")})

new, score, label = [], [], []
for i in go:
    k = prob[i].argmax()  #@look
    if k == 0:
        continue   # background: dropped  #@drop
    x1, y1, x2, y2 = boxes[i]
    w, h = x2 - x1, y2 - y1
    x = (x1 + x2) / 2 + fix[i, 0] * w
    y = (y1 + y2) / 2 + fix[i, 1] * h
    w, h = w * np.exp(fix[i, 2]), h * np.exp(fix[i, 3])
    new.append([x - w/2, y - h/2, x + w/2, y + h/2])  #@move
    score.append(prob[i, k])
    label.append(k)

new, score, label = np.array(new), np.array(score), np.array(label)
final = nms(new + 1000 * label[:, None], score, 0.5)   # per class  #@final
for i in final:
    print(["", "car", "person"][label[i]], new[i].round(), score[i])`,
  check: "np.r_[len(go), len(final), new[final].ravel()]",
  run: (q) => {
    const top = num(q, "top");
    const frames: Frame<PassS>[] = [];
    const all = PRO.map((_, i) => i);
    const s = (o: Partial<PassS>): PassS => ({ stage: 0, go: all, at: -1, seen: [], keep: [], end: [], ...o });
    frames.push({ at: "all", note: "The first stage gives **6** boxes. Each has one score for “maybe an object”, and no class.", vars: [["boxes", 6]], s: s({}) });
    const merged: number[] = [];
    all.forEach((i) => {
      if (merged.every((j) => iou(PRO[i].b, PRO[j].b) <= 0.7)) merged.push(i);
    });
    frames.push({ at: "merge", note: `Boxes with an IoU above 0.7 are almost the same place. The weaker one goes: **${6 - merged.length}** box less.`, vars: [["go", `[${merged.join(", ")}]`]], s: s({ go: merged }), ask: ask("Two proposals overlap with an IoU of 0.8. What happens?", "The one with the lower score is removed", ["Both stay", "They are averaged", "Both are removed"]) });
    const go = merged.slice(0, top);
    frames.push({ at: "top", note: `Only the best **${go.length}** go on. This number sets the cost of the second stage.`, vars: [["go", `[${go.join(", ")}]`]], s: s({ go }) });
    const seen: number[] = [];
    const keep: number[] = [];
    go.forEach((i, n) => {
      const k = PRO[i].p.indexOf(Math.max(...PRO[i].p));
      frames.push({ at: "look", note: `Box ${i}: cut it out of the feature maps and look again. The answer is **${CLASS[k]}**, ${f2(PRO[i].p[k])}.`, vars: [["i", i], ["prob", `[${PRO[i].p.map(f2).join(" ")}]`]], s: s({ stage: 1, go, at: i, seen: [...seen], keep: [...keep] }), ask: n === 0 ? ask("What does the second stage say about each box?", "A class or “background”, and a correction", ["Only a class", "Only whether it is an object", "Where the next object is"]) : undefined });
      seen.push(i);
      if (k) {
        keep.push(i);
        frames.push({ at: "move", note: `The correction moves and stretches the box by ${PRO[i].t.map(f2).join(", ")}.`, vars: [["new", moved(i).map((v) => v.toFixed(0)).join(", ")]], s: s({ stage: 2, go, at: i, seen: [...seen], keep: [...keep] }) });
      } else frames.push({ at: "drop", note: "Background. The box is dropped; it was only a bush.", vars: [["kept so far", keep.length]], s: s({ stage: 2, go, at: i, seen: [...seen], keep: [...keep] }) });
    });
    const label = (i: number) => PRO[i].p.indexOf(Math.max(...PRO[i].p));
    const best = (i: number) => PRO[i].p[label(i)];
    const end: number[] = [];
    [...keep].sort((a, b) => best(b) - best(a)).forEach((i) => {
      if (end.every((j) => label(j) !== label(i) || iou(moved(i), moved(j)) <= 0.5)) end.push(i);
    });
    const people = end.some((i) => label(i) === 2);
    frames.push({ at: "final", note: `A last NMS per class leaves **${end.length}** ${end.length === 1 ? "box" : "boxes"}. ${people ? "Car and person are found." : "The person is lost: no proposal for it went on."}`, vars: [["final", end.length]], s: s({ stage: 3, go, seen, keep, end }), ask: ask("How many objects are in the final list?", String(end.length), ["0", "1", "2", "3"].filter((v) => v !== String(end.length))) });
    return { frames, result: [go.length, end.length, ...end.flatMap(moved)] };
  },
  View: ({ s }) => {
    const k = 1.25;
    const up = (b: B): B => b.map((v, i) => (i % 2 ? 10 + v * k : 10 + v * k)) as B;
    const label = (i: number) => PRO[i].p.indexOf(Math.max(...PRO[i].p));
    const shown = s.stage === 3 ? [] : s.go;
    return (
      <svg viewBox="0 0 650 306" className="h-auto w-full">
        <rect x={10} y={10} width={400} height={250} rx={8} fill="currentColor" fillOpacity={0.05} />
        <Car b={up([40, 60, 150, 130])} />
        <Person b={up([200, 40, 240, 150])} />
        <circle cx={up([282, 0, 0, 0])[0]} cy={up([0, 160, 0, 0])[1]} r={30} fill="currentColor" opacity={0.18} />
        {shown.map((i) => (
          <BoxR key={i} b={up(PRO[i].b)} color={AMBER} dash fill={i === s.at ? 0.16 : 0} w={i === s.at ? 3.5 : 2} o={s.at < 0 || i === s.at ? 1 : 0.35} />
        ))}
        {(s.stage === 3 ? s.end : s.keep).map((i) => (
          <BoxR key={`n${i}`} b={up(moved(i))} color={HUE[label(i)]} w={3.5} fill={s.stage === 3 ? 0.14 : 0} label={s.stage === 3 ? CLASS[label(i)] : undefined} o={s.stage === 3 || i === s.at ? 1 : 0.5} />
        ))}
        <T x={10} y={286} size={13} o={0.8}>
          {s.stage === 3 ? "final boxes" : "dashed: proposals; solid: after the second look"}
        </T>
        <T x={432} y={28} b>
          Box{" "}
        </T>
        <T x={490} y={28} b>
          maybe
        </T>
        <T x={556} y={28} b>
          second look
        </T>
        {PRO.map((p, i) => {
          const y = 56 + i * 36;
          const on = s.go.includes(i);
          const l = label(i);
          return (
            <g key={i} opacity={on ? 1 : 0.28}>
              {i === s.at && <rect x={424} y={y - 21} width={222} height={31} rx={6} fill={AMBER} fillOpacity={0.18} stroke={AMBER} />}
              <T x={438} y={y}>
                {i}
              </T>
              <T x={492} y={y}>
                {f2(p.s)}
              </T>
              <T x={556} y={y} size={13.5} b={s.end.includes(i)} fill={s.end.includes(i) ? GREEN : "currentColor"}>
                {!on ? "removed" : s.seen.includes(i) || s.at === i ? `${l ? CLASS[l] : "backgr."} ${f2(p.p[l])}` : "–"}
              </T>
            </g>
          );
        })}
      </svg>
    );
  },
});

// ---------- the training sample of the second stage ----------
const OVER = [0.82, 0.12, 0.55, 0.03, 0.71, 0.31, 0.08, 0.64, 0.22, 0, 0.49, 0.05, 0.02, 0.17, 0.0, 0.09];
type SamS = { stage: number; pos: number[]; neg: number[]; pick: number[] };
export const roiSampling = define<SamS>({
  id: "roi-sampling",
  input: "Proposals and their IoU with an object",
  output: "A small, balanced training set",
  use: "The training of the second stage in Faster R-CNN: from up to 2,000 proposals, 512 are drawn, at most one in four with an object.",
  remember: ["The second stage chooses what it learns from. A one-stage detector must learn from all places at once.", "The IoU limit decides what counts as an object. 0.5 is the usual value.", "One-stage detectors got the same balance in another way: with the focal loss or with rankings of the best cells."],
  bug: "Using the same IoU limit in training and expecting perfect boxes. A second stage trained at 0.5 accepts loose boxes; Cascade R-CNN raises the limit from stage to stage.",
  defaults: { n: 8, share: 0.25, limit: 0.5 },
  thumb: 0.9,
  controls: [
    { kind: "choice", id: "n", label: "Boxes to draw", options: [[4, "4"], [8, "8"], [12, "12"]] },
    { kind: "choice", id: "share", label: "At most with an object", options: [[0.25, "1 in 4"], [0.5, "1 in 2"]] },
    { kind: "choice", id: "limit", label: "Counts as an object from", options: [[0.5, "IoU 0.5"], [0.6, "IoU 0.6"], [0.7, "IoU 0.7"]] },
  ],
  tries: [
    { label: "The usual rule", set: { n: 8, share: 0.25, limit: 0.5 }, look: "Four boxes hold an object, but only two may be used. The other six places go to background." },
    { label: "A stricter limit", set: { n: 8, share: 0.5, limit: 0.7 }, look: "Only two boxes are good enough. The sample is filled up with background, so the object share falls to 1 in 4." },
    { label: "Half and half", set: { n: 8, share: 0.5, limit: 0.5 }, look: "Four with an object, four without. More to learn from per box, but the network sees less of the background it will meet." },
  ],
  code: (p) => `import numpy as np

# the best IoU of each proposal with any labelled object
overlap = np.array([${OVER.slice(0, 8).join(", ")},
                    ${OVER.slice(8).join(", ")}])  #@start
n, share, limit = ${p.n}, ${p.share}, ${p.limit}

pos = np.where(overlap >= limit)[0]  #@pos
neg = np.where(overlap < limit)[0]  #@neg

# real code draws at random; here the first ones, so it can be repeated
pos_used = pos[:int(n * share)]  #@take
neg_used = neg[:n - len(pos_used)]  #@fill
batch = np.r_[pos_used, neg_used]  #@out
print(len(pos_used), "with an object,", len(neg_used), "without")`,
  check: "np.r_[len(pos), len(neg), batch]",
  run: (q) => {
    const [n, share, limit] = [num(q, "n"), num(q, "share"), num(q, "limit")];
    const pos = OVER.map((_, i) => i).filter((i) => OVER[i] >= limit);
    const neg = OVER.map((_, i) => i).filter((i) => OVER[i] < limit);
    const most = Math.floor(n * share);
    const a = pos.slice(0, most);
    const b = neg.slice(0, n - a.length);
    const s = (stage: number, pick: number[] = []): SamS => ({ stage, pos, neg, pick });
    return {
      result: [pos.length, neg.length, ...a, ...b],
      frames: [
        { at: "start", note: "16 proposals. The number is the best IoU of each one with a labelled object.", vars: [["proposals", 16]], s: s(0) },
        { at: "pos", note: `From an IoU of ${limit} on, a box counts as an object: **${pos.length}** boxes.`, vars: [["pos", pos.length]], s: s(1), ask: ask(`Which box counts as an object if the limit is ${limit}?`, "One with an IoU of 0.82", ["One with an IoU of 0.12", "One with an IoU of 0.31", "Every proposal"]) },
        { at: "neg", note: `The other **${neg.length}** are background. In a real picture they are far more numerous.`, vars: [["neg", neg.length]], s: s(2) },
        { at: "take", note: `At most ${most} of ${n} may hold an object. We take **${a.length}**.`, vars: [["pos_used", `[${a.join(", ")}]`]], s: s(3, a) },
        { at: "fill", note: `Background fills the other **${b.length}** places.`, vars: [["neg_used", `[${b.join(", ")}]`]], s: s(4, [...a, ...b]) },
        { at: "out", note: `The second stage learns from these ${n} boxes: ${a.length} with an object, ${b.length} without. The other ${16 - n} are left out of this step.`, vars: [["share", `${a.length} in ${n}`]], s: s(5, [...a, ...b]), ask: ask("What happens to the boxes that were not drawn?", "They have no influence on this step", ["They count as background", "They count double next time", "They are used for the first stage only"]) },
      ],
    };
  },
  View: ({ s }) => (
    <svg viewBox="0 0 650 306" className="h-auto w-full">
      <T x={14} y={24} b>
        Best IoU of each proposal
      </T>
      {OVER.map((v, i) => {
        const x = 16 + i * 39;
        const pos = s.pos.includes(i);
        const known = s.stage >= (pos ? 1 : 2);
        const used = s.pick.includes(i);
        const color = !known ? "currentColor" : pos ? GREEN : "#94a3b8";
        const left = s.stage >= 4 && !used;
        return (
          <g key={i} opacity={left ? 0.28 : 1}>
            <rect x={x} y={196 - v * 150} width={30} height={Math.max(2, v * 150)} rx={3} fill={color} fillOpacity={known ? 0.75 : 0.35} />
            <T x={x + 15} y={188 - v * 150} size={13} a="middle">
              {v.toFixed(2)}
            </T>
            <T x={x + 15} y={215} size={13} a="middle" o={0.75}>
              {i}
            </T>
            {used && (
              <g>
                <circle cx={x + 15} cy={234} r={9} fill={AMBER} />
                <path d={`M${x + 11} ${234} l3 4 l6 -7`} stroke="#0b1020" strokeWidth={2.2} fill="none" />
              </g>
            )}
          </g>
        );
      })}
      <line x1={14} x2={640} y1={196} y2={196} stroke="currentColor" strokeOpacity={0.4} />
      <T x={14} y={276} size={14}>
        <tspan fill={GREEN} fontWeight={700}>
          green
        </tspan>
        : with an object · grey: background · yellow tick: used for training
      </T>
    </svg>
  ),
});
