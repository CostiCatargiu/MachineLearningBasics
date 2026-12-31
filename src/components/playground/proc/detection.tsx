"use client";

import { useRef } from "react";
import { AMBER, BoxR, CYAN, Car, Cells, GREEN, Outline, PINK, Person, T, VIOLET, py, svgPoint } from "./kit";
import type { B } from "./kit";
import { ask, define, f2, f3, num, short } from "./types";
import type { Frame } from "./types";

const area = (b: B) => Math.max(0, b[2] - b[0]) * Math.max(0, b[3] - b[1]);
const inter = (a: B, b: B): B => [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])];
const iouOf = (a: B, b: B) => {
  const i = area(inter(a, b));
  return i / (area(a) + area(b) - i);
};
const PY_IOU = `def iou(a, b):
    w = min(a[2], b[2]) - max(a[0], b[0])
    h = min(a[3], b[3]) - max(a[1], b[1])
    inter = max(0, w) * max(0, h)
    area = lambda r: (r[2] - r[0]) * (r[3] - r[1])
    return inter / (area(a) + area(b) - inter)`;
const pyBoxes = (bs: B[]) => py(bs as unknown as number[][]);

// ---------- sliding window ----------
const TEMPLATE = [[0, 1, 0], [1, 1, 1], [1, 0, 1]];
const SCENE = [
  [0, 0, 1, 0, 0, 0, 0, 0, 0],
  [0, 1, 1, 1, 0, 0, 0, 1, 0],
  [0, 1, 0, 1, 0, 0, 1, 1, 1],
  [0, 0, 0, 0, 0, 0, 1, 0, 0],
  [1, 0, 0, 1, 1, 0, 0, 0, 0],
  [0, 0, 0, 1, 0, 0, 0, 0, 1],
];
type WinS = { score: (number | null)[][]; i: number; j: number; stride: number; thr: number; found: [number, number, number][] };
export const sliding = define<WinS>({
  id: "sliding-window",
  input: "Image and a scorer",
  output: "Candidate boxes",
  use: "Template matching in OpenCV, classic HOG and Haar detectors, and running any model over tiles of a huge image.",
  remember: ["Positions across = (width − window) / stride + 1, and the same down.", "One window size finds one object size, so classic detectors repeat the search on smaller copies of the image.", "Good windows come in groups around each object. NMS removes the extras."],
  bug: "A stride larger than a quarter of the window: the best position falls between two stops and the object is missed.",
  defaults: { thr: 0.85, stride: 1 },
  controls: [
    { kind: "range", id: "thr", label: "Keep scores from", min: 0.5, max: 1, step: 0.05 },
    { kind: "choice", id: "stride", label: "Stride", options: [[1, "1"], [2, "2"], [3, "3"]] },
  ],
  tries: [
    { label: "Find both objects", set: { thr: 0.85, stride: 1 }, look: "One window matches 9 of 9 cells, the other 8 of 9 because one pixel is missing." },
    { label: "Demand a perfect match", set: { thr: 1, stride: 1 }, look: "The damaged object is lost. Real objects never match perfectly, so thresholds stay below 1." },
    { label: "Go faster with stride 2", set: { thr: 0.85, stride: 2 }, look: "8 windows instead of 28, and both objects are missed: their best positions fall between two stops." },
    { label: "Lower the threshold too far", set: { thr: 0.55, stride: 1 }, look: "Background patches with a few matching pixels become false alarms." },
  ],
  code: (p) => `import numpy as np

image = np.array(
    ${py(SCENE)})
template = np.array(
    ${py(TEMPLATE)})
threshold, stride = ${p.thr}, ${p.stride}

H, W = image.shape
k = len(template)
found = []
for y in range(0, H - k + 1, stride):  #@size
    for x in range(0, W - k + 1, stride):
        window = image[y:y+k, x:x+k]
        score = np.mean(window == template)  #@score
        if score >= threshold:
            found.append((x, y, round(score, 2)))  #@keep
print(found)  #@done`,
  check: "np.array(found).ravel()",
  thumb: 0.32,
  run: (p) => {
    const st = num(p, "stride");
    const thr = num(p, "thr");
    const nx = Math.floor((9 - 3) / st) + 1;
    const ny = Math.floor((6 - 3) / st) + 1;
    let score: (number | null)[][] = Array.from({ length: ny }, () => Array(nx).fill(null));
    let found: [number, number, number][] = [];
    const base = { stride: st, thr };
    const frames: Frame<WinS>[] = [{ at: "size", note: `The window stops at ${nx} positions across and ${ny} down: **${nx * ny} windows** to score.`, vars: [["windows", nx * ny]], s: { ...base, score, found, i: -1, j: -1 } }];
    for (let i = 0; i < ny; i++)
      for (let j = 0; j < nx; j++) {
        let m = 0;
        for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) if (SCENE[i * st + a][j * st + b] === TEMPLATE[a][b]) m++;
        const v = m / 9;
        const keep = v >= thr - 1e-9;
        score = score.map((r, y) => r.map((o, z) => (y === i && z === j ? v : o)));
        if (keep) found = [...found, [j * st, i * st, v]];
        frames.push({
          at: keep ? "keep" : "score",
          note: `${m} of 9 cells match: score **${f2(v)}**. ${keep ? "Above the threshold, so this box is **kept**." : "Below the threshold: move on."}`,
          vars: [["x, y", `${j * st}, ${i * st}`], ["score", f2(v)], ["found", found.length]],
          s: { ...base, score, found, i, j },
          ask: (keep && found.length < 3) || i * nx + j === 4 ? ask(`${m} of the 9 cells match the template and the threshold is ${thr}. What happens to this window?`, keep ? "It is kept" : "It is dropped", ["It is kept", "It is dropped"]) : undefined,
        });
      }
    frames.push({ at: "done", note: `**${found.length} window${found.length === 1 ? "" : "s"} kept** out of ${nx * ny}. ${found.length === 2 ? "Both objects are found." : found.length < 2 ? "At least one object was missed." : "Some of them are background."}`, vars: [["found", found.map((q) => `(${q[0]}, ${q[1]}, ${f2(q[2])})`).join(" ") || "[]"]], s: { ...base, score, found, i: -1, j: -1 } });
    return { frames, result: found.flatMap((q) => [q[0], q[1], Number(q[2].toFixed(2))]) };
  },
  View: ({ s }) => {
    const c = 36;
    const n = s.score[0].length;
    const m = s.score.length;
    return (
      <svg viewBox="0 0 650 300" className="h-auto w-full">
        <Cells g={SCENE} x={10} y={36} c={c} title="Image 6 × 9" fmt={() => ""} cell={(r, q) => ({ fill: SCENE[r][q] ? VIOLET : "currentColor", k: SCENE[r][q] ? 0.6 : 0.04 })} />
        {s.found.map((q) => (
          <rect key={`${q[0]}-${q[1]}`} x={8 + q[0] * c} y={34 + q[1] * c} width={3 * c + 2} height={3 * c + 2} rx={7} fill="none" stroke={GREEN} strokeWidth={3.5} />
        ))}
        {s.i >= 0 && <Outline x={10} y={36} c={c} r={s.i * s.stride} q={s.j * s.stride} h={3} w={3} />}
        <Cells g={TEMPLATE} x={366} y={36} c={26} title="Looking for" fmt={() => ""} cell={(r, q) => ({ fill: VIOLET, k: TEMPLATE[r][q] ? 0.6 : 0.05 })} />
        <Cells g={s.score} x={366} y={148} c={n > 4 ? 38 : 40} title={`Score at each of ${n * m} positions`} fmt={(v) => v.toFixed(2).replace("0.", ".").replace("1.00", "1")} cell={(r, q) => ({ fill: (s.score[r][q] ?? 0) >= s.thr - 1e-9 ? GREEN : CYAN, k: 0.04 + (s.score[r][q] ?? 0) ** 3 * 0.6, ring: r === s.i && q === s.j ? AMBER : undefined })} />
        <T x={10} y={278} size={13.5} o={0.75}>
          Amber: the window now. Green: kept.
        </T>
      </svg>
    );
  },
});

// ---------- region proposals ----------
type Reg = { n: string; c: number; b: B; s: number };
const REGIONS: Reg[] = ([
  ["sky", 0.92, [0, 0, 300, 90]],
  ["road", 0.35, [0, 90, 300, 200]],
  ["car body", 0.6, [60, 95, 180, 135]],
  ["window", 0.72, [85, 72, 150, 97]],
  ["wheel 1", 0.12, [75, 125, 100, 150]],
  ["wheel 2", 0.12, [140, 125, 165, 150]],
  ["head", 0.82, [232, 58, 252, 80]],
  ["shirt", 0.68, [224, 80, 260, 128]],
] as [string, number, B][]).map(([n, c, b]) => ({ n, c, b, s: area(b) }));
const CAR: B = [60, 72, 180, 150];
const PERSON: B = [224, 58, 260, 128];
const touch = (a: B, b: B) => a[0] <= b[2] && b[0] <= a[2] && a[1] <= b[3] && b[1] <= a[3];
type PropS = { regs: Reg[]; all: B[]; pair?: [Reg, Reg]; now?: B; best?: boolean };
export const proposals = define<PropS>({
  id: "region-proposals",
  input: "Image cut into small regions",
  output: "Boxes that may hold an object",
  use: "Selective search, the first stage of R-CNN and Fast R-CNN. Faster R-CNN replaced it with a small network, the RPN.",
  remember: ["n starting regions give 2n − 1 proposals: the n originals and one for every merge.", "Proposals should miss nothing. Being wrong is fine, because the classifier throws the bad ones away.", "About 2,000 proposals replace the tens of thousands of a sliding window."],
  bug: "Merging by colour alone: large regions such as the road swallow everything around them.",
  defaults: { size: "yes" },
  controls: [{ kind: "choice", id: "size", label: "Compare regions by", options: [["yes", "Colour and size"], ["no", "Colour only"]] }],
  tries: [
    { label: "Follow the car", set: { size: "yes" }, look: "Window, body and wheels join one by one. The merge with the first wheel already covers the whole car: IoU 1.00." },
    { label: "Colour only", set: { size: "no" }, look: "The head has the colour of the sky and disappears into it. No proposal fits the car or the person well." },
  ],
  code: (p) => `S = 300 * 200                      # image size
# colour, box, number of pixels
regions = [
${REGIONS.map((r) => `    (${r.c}, (${r.b.join(", ")}), ${r.s}),`).join("\n")}
]
proposals = [r[1] for r in regions]  #@start

def touch(a, b):
    return (a[0] <= b[2] and b[0] <= a[2]
            and a[1] <= b[3] and b[1] <= a[3])

def similar(p, q):
    colour = 1 - abs(p[0] - q[0])
    small = 1 - (p[2] + q[2]) / S  # small ones first
    return colour${p.size === "yes" ? " + small" : ""}

while len(regions) > 1:
    pairs = [(p, q) for i, p in enumerate(regions)
             for q in regions[i+1:] if touch(p[1], q[1])]
    p, q = max(pairs, key=lambda t: similar(*t))  #@pick
    n = p[2] + q[2]
    c = (p[0] * p[2] + q[0] * q[2]) / n
    a, b = p[1], q[1]
    box = (min(a[0], b[0]), min(a[1], b[1]),
           max(a[2], b[2]), max(a[3], b[3]))
    regions.remove(p); regions.remove(q)
    regions.append((c, box, n))  #@merge
    proposals.append(box)
print(len(proposals), "proposals")  #@done`,
  check: "[v for b in proposals for v in b]",
  thumb: 0.55,
  run: (p) => {
    const useSize = p.size === "yes";
    let regs = REGIONS;
    let all = regs.map((r) => r.b);
    const frames: Frame<PropS>[] = [{ at: "start", note: "The image is cut into **8 regions** of even colour. Each one is already a proposal, but no single region is a whole car or person.", vars: [["proposals", 8]], s: { regs, all } }];
    let k = 0;
    while (regs.length > 1) {
      let best: [number, Reg, Reg] | null = null;
      regs.forEach((a, i) =>
        regs.slice(i + 1).forEach((b) => {
          if (!touch(a.b, b.b)) return;
          const v = 1 - Math.abs(a.c - b.c) + (useSize ? 1 - (a.s + b.s) / 60000 : 0);
          if (!best || v > best[0]) best = [v, a, b];
        }),
      );
      const [v, a, b] = best!;
      const names = (r: Reg) => (r.n.length > 24 ? "a large region" : r.n);
      k++;
      frames.push({
        at: "pick",
        note: `The most similar neighbours are **${names(a)}** and **${names(b)}**, with similarity ${f2(v)}.`,
        vars: [["regions left", regs.length], ["similarity", f2(v)]],
        s: { regs, all, pair: [a, b] },
        ask: k === 1 ? ask("Which two regions will be merged first?", `${a.n} + ${b.n}`, ["sky + road", "wheel 1 + road", "car body + shirt"]) : undefined,
      });
      const box: B = [Math.min(a.b[0], b.b[0]), Math.min(a.b[1], b.b[1]), Math.max(a.b[2], b.b[2]), Math.max(a.b[3], b.b[3])];
      const m: Reg = { n: `${a.n} + ${b.n}`, c: (a.c * a.s + b.c * b.s) / (a.s + b.s), s: a.s + b.s, b: box };
      regs = [...regs.filter((r) => r !== a && r !== b), m];
      all = [...all, box];
      const ic = iouOf(box, CAR);
      const ip = iouOf(box, PERSON);
      const hit = ic > 0.7 ? `It fits the **car** with IoU ${f2(ic)}.` : ip > 0.7 ? `It fits the **person** with IoU ${f2(ip)}.` : "It matches no object, and that is fine.";
      frames.push({ at: "merge", note: `Merge them and save the box around both as a new proposal. ${hit}`, vars: [["regions left", regs.length], ["proposals", all.length], ["box", `(${box.join(", ")})`]], s: { regs, all, now: box, best: ic > 0.7 || ip > 0.7 } });
    }
    const bc = Math.max(...all.map((b) => iouOf(b, CAR)));
    const bp = Math.max(...all.map((b) => iouOf(b, PERSON)));
    frames.push({
      at: "done",
      note: `Everything has merged into one region. The **${all.length} proposals** made on the way contain a box with IoU ${f2(bc)} for the car and ${f2(bp)} for the person.`,
      vars: [["proposals", all.length], ["best for car", f2(bc)], ["best for person", f2(bp)]],
      s: { regs, all },
      ask: ask("8 regions were merged into 1. How many proposals did that make?", String(all.length), ["8", "7", "16"]),
    });
    return { frames, result: all.flat() };
  },
  View: ({ s }) => {
    const g = (c: number) => `rgb(${Math.round(c * 235)},${Math.round(c * 235)},${Math.round(c * 245)})`;
    const inPair = (r: Reg) => s.pair && (s.pair[0] === r || s.pair[1] === r);
    return (
      <svg viewBox="0 0 650 300" className="h-auto w-full">
        <T x={16} y={24} size={14} b>
          Regions left: {s.regs.length}
        </T>
        <g transform="translate(16 36) scale(1.22)">
          {REGIONS.map((r) => (
            <rect key={r.n} x={r.b[0]} y={r.b[1]} width={r.b[2] - r.b[0]} height={r.b[3] - r.b[1]} rx={r.n.startsWith("wheel") ? 13 : r.n === "head" ? 10 : 2} fill={g(r.c)} />
          ))}
          {s.regs.map((r) => (
            <rect key={r.n} x={r.b[0] + 1} y={r.b[1] + 1} width={r.b[2] - r.b[0] - 2} height={r.b[3] - r.b[1] - 2} rx={3} fill={inPair(r) ? AMBER : "none"} fillOpacity={0.35} stroke={inPair(r) ? AMBER : CYAN} strokeWidth={inPair(r) ? 4 : 1.6} />
          ))}
          {s.now && <rect x={s.now[0] + 2} y={s.now[1] + 2} width={s.now[2] - s.now[0] - 4} height={s.now[3] - s.now[1] - 4} rx={4} fill="none" stroke={s.best ? GREEN : PINK} strokeWidth={5} />}
        </g>
        <T x={412} y={24} size={14} b>
          Proposals saved: {s.all.length}
        </T>
        <g transform="translate(412 36) scale(0.74)">
          <rect width={300} height={200} fill="currentColor" fillOpacity={0.05} />
          <Car b={CAR} />
          <Person b={PERSON} />
          {s.all.map((b, i) => (
            <rect key={i} x={b[0]} y={b[1]} width={b[2] - b[0]} height={b[3] - b[1]} fill="none" stroke={iouOf(b, CAR) > 0.7 || iouOf(b, PERSON) > 0.7 ? GREEN : CYAN} strokeWidth={iouOf(b, CAR) > 0.7 || iouOf(b, PERSON) > 0.7 ? 4 : 1.3} strokeOpacity={iouOf(b, CAR) > 0.7 || iouOf(b, PERSON) > 0.7 ? 1 : 0.7} />
          ))}
        </g>
        <T x={412} y={212} size={13.5} o={0.8}>
          Green: fits the car or the
        </T>
        <T x={412} y={230} size={13.5} o={0.8}>
          person with IoU above 0.7
        </T>
      </svg>
    );
  },
});

// ---------- IoU ----------
const BOX_A: B = [80, 60, 240, 180];
type IouS = { a: B; b: B; stage: number };
export const iou = define<IouS>({
  id: "iou",
  input: "Two boxes",
  output: "A number from 0 to 1",
  use: "Matching predictions to true boxes, NMS, labelling anchors, AP, and the box losses of YOLO.",
  remember: ["1 means identical boxes, 0 means they do not touch.", "0.5 is the classic limit for a correct detection; 0.75 asks for a tight box.", "Subtract the intersection once from the sum of the areas, or it is counted twice."],
  bug: "Forgetting max(0, …): two boxes that do not touch give two negative sides, and their product is a positive, wrong intersection.",
  defaults: { x: 150, y: 100, w: 160, h: 120 },
  live: true,
  thumb: 1,
  controls: [
    { kind: "range", id: "x", label: "Blue box x", min: 0, max: 400, step: 5 },
    { kind: "range", id: "y", label: "Blue box y", min: 0, max: 180, step: 5 },
    { kind: "range", id: "w", label: "Width", min: 20, max: 240, step: 10 },
    { kind: "range", id: "h", label: "Height", min: 20, max: 180, step: 10 },
  ],
  tries: [
    { label: "Not good enough", set: { x: 120, y: 75, w: 160, h: 120 }, look: "A shift of 40 and 15 pixels on a 160 × 120 box already brings the IoU down to about 0.49, just below the classic limit." },
    { label: "Right centre, half the size", set: { x: 120, y: 90, w: 80, h: 60 }, look: "The box is fully inside the object, but the IoU is only 0.25. IoU punishes a wrong size too." },
    { label: "No contact", set: { x: 300, y: 60, w: 100, h: 100 }, look: "IoU is 0, whether the boxes are 1 or 1,000 pixels apart. GIoU was invented to fix that for training." },
    { label: "A perfect match", set: { x: 80, y: 60, w: 160, h: 120 }, look: "The two boxes are the same, so the intersection equals the union: IoU 1." },
  ],
  code: (p) => {
    const b = [num(p, "x"), num(p, "y"), num(p, "x") + num(p, "w"), num(p, "y") + num(p, "h")];
    return `# boxes as x1, y1, x2, y2 (y points down)
a = (${BOX_A.join(", ")})
b = (${b.join(", ")})

x1, y1 = max(a[0], b[0]), max(a[1], b[1])  #@tl
x2, y2 = min(a[2], b[2]), min(a[3], b[3])  #@br
inter = max(0, x2 - x1) * max(0, y2 - y1)  #@inter

area_a = (a[2] - a[0]) * (a[3] - a[1])
area_b = (b[2] - b[0]) * (b[3] - b[1])
union = area_a + area_b - inter  #@union
iou = inter / union  #@iou
print(round(iou, 3))`;
  },
  check: "[inter, union, iou]",
  run: (p) => {
    const a = BOX_A;
    const b: B = [num(p, "x"), num(p, "y"), num(p, "x") + num(p, "w"), num(p, "y") + num(p, "h")];
    const q = inter(a, b);
    const i = area(q);
    const u = area(a) + area(b) - i;
    const v = i / u;
    const s = (stage: number): IouS => ({ a, b, stage });
    return {
      result: [i, u, v],
      frames: [
        { at: "tl", note: `Top-left corner of the overlap: the **larger** x1 and the **larger** y1, here (${q[0]}, ${q[1]}).`, vars: [["x1, y1", `${q[0]}, ${q[1]}`]], s: s(0) },
        { at: "br", note: `Bottom-right corner: the **smaller** x2 and the **smaller** y2, here (${q[2]}, ${q[3]}).`, vars: [["x1, y1", `${q[0]}, ${q[1]}`], ["x2, y2", `${q[2]}, ${q[3]}`]], s: s(1), ask: ask("The overlap starts at the larger x1 and y1. Where does it end?", "At the smaller x2 and y2", ["At the larger x2 and y2", "At the average of x2 and y2"]) },
        { at: "inter", note: i ? `Intersection: ${q[2] - q[0]} × ${q[3] - q[1]} = **${i.toLocaleString("en-US")}** pixels.` : `A side of the overlap is negative, so the boxes do not touch. max(0, …) turns the intersection into **0**.`, vars: [["inter", i]], s: s(2) },
        { at: "union", note: `Union: ${area(a).toLocaleString("en-US")} + ${area(b).toLocaleString("en-US")} − ${i.toLocaleString("en-US")} = **${u.toLocaleString("en-US")}**. The shared part is in both areas, so subtract it once.`, vars: [["area_a", area(a)], ["area_b", area(b)], ["union", u]], s: s(3) },
        { at: "iou", note: `IoU = ${i.toLocaleString("en-US")} / ${u.toLocaleString("en-US")} = **${f3(v)}**. ${v >= 0.75 ? "A tight match." : v >= 0.5 ? "It counts as correct at the classic limit of 0.5." : "Too low to count as correct at 0.5."} Drag the blue box to change it.`, vars: [["iou", f3(v)]], s: s(4), ask: ask(`The intersection is ${i.toLocaleString("en-US")} and the union ${u.toLocaleString("en-US")}. What is the IoU, roughly?`, f2(v), [f2(Math.min(1, i / area(a) + 0.01)), f2(Math.min(0.99, v * 2 + 0.1)), f2(v / 2 + 0.03)]) },
      ],
    };
  },
  View: function IouView({ s, set }) {
    const drag = useRef<{ dx: number; dy: number } | null>(null);
    const q = inter(s.a, s.b);
    const has = area(q) > 0;
    const v = iouOf(s.a, s.b);
    return (
      <svg
        viewBox="0 0 650 300"
        className={`h-auto w-full ${set ? "cursor-grab touch-none active:cursor-grabbing" : ""}`}
        onPointerDown={
          set &&
          ((e) => {
            const m = svgPoint(e);
            if (m.x < s.b[0] || m.x > s.b[2] || m.y < s.b[1] || m.y > s.b[3]) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = { dx: m.x - s.b[0], dy: m.y - s.b[1] };
          })
        }
        onPointerMove={
          set &&
          ((e) => {
            if (!drag.current) return;
            const m = svgPoint(e);
            const clamp = (n: number, hi: number) => Math.max(0, Math.min(hi, Math.round(n / 5) * 5));
            set({ x: clamp(m.x - drag.current.dx, 400), y: clamp(m.y - drag.current.dy, 180) });
          })
        }
        onPointerUp={() => (drag.current = null)}
      >
        <Car b={[s.a[0] + 4, s.a[1] + 14, s.a[2] - 4, s.a[3] - 2]} o={0.22} />
        <BoxR b={s.a} color={GREEN} label="a: true box" w={3} fill={s.stage === 3 ? 0.35 : 0.06} />
        <BoxR b={s.b} color={CYAN} label="b" w={3} fill={s.stage === 3 ? 0.35 : 0.06} below />
        {has && s.stage >= 2 && <rect x={q[0]} y={q[1]} width={q[2] - q[0]} height={q[3] - q[1]} fill={VIOLET} fillOpacity={0.5} />}
        {has && <circle cx={q[0]} cy={q[1]} r={8} fill={AMBER} />}
        {has && s.stage >= 1 && <circle cx={q[2]} cy={q[3]} r={8} fill={AMBER} />}
        <g opacity={s.stage >= 4 ? 1 : 0.12}>
          <T x={560} y={52} a="middle" size={14} b>
            IoU
          </T>
          <T x={560} y={92} a="middle" size={34} b>
            {f2(v)}
          </T>
          <rect x={490} y={108} width={140} height={12} rx={6} fill="currentColor" fillOpacity={0.1} />
          <rect x={490} y={108} width={140 * v} height={12} rx={6} fill={v >= 0.5 ? GREEN : PINK} />
          <line x1={560} x2={560} y1={103} y2={125} stroke="currentColor" strokeWidth={2} />
          <T x={560} y={143} a="middle" size={13} o={0.7}>
            0.5
          </T>
        </g>
        {has && s.stage >= 2 && (
          <T x={(q[0] + q[2]) / 2} y={(q[1] + q[3]) / 2 + 5} a="middle" b>
            {q[2] - q[0]} × {q[3] - q[1]}
          </T>
        )}
      </svg>
    );
  },
});

// ---------- anchor matching ----------
const GT: B[] = [[40, 80, 200, 170], [250, 60, 290, 180]];
const ANCH: B[] = [[30, 70, 190, 160], [60, 60, 150, 150], [100, 90, 260, 180], [230, 70, 290, 130], [245, 90, 285, 200], [10, 10, 70, 70]];
type AncS = { ious: (number | null)[][]; lab: (string | null)[]; i: number; best?: number };
export const anchors = define<AncS>({
  id: "anchor-matching",
  input: "Anchors and true boxes",
  output: "A training label per anchor",
  use: "Preparing the training targets of Faster R-CNN, SSD and RetinaNet. YOLO versions use the same idea with other rules.",
  remember: ["High IoU: positive. Low IoU: negative. In between: ignored.", "The best anchor of every object is positive even if its IoU is low, so no object is left without a teacher.", "Most anchors are background, so training samples a balanced set or uses focal loss."],
  bug: "Leaving out the best-anchor rule: small or unusually shaped objects then get no positive anchor and are never learned.",
  defaults: { hi: 0.7, lo: 0.3 },
  thumb: 1,
  controls: [
    { kind: "range", id: "hi", label: "Positive from IoU", min: 0.4, max: 0.8, step: 0.05 },
    { kind: "range", id: "lo", label: "Negative below IoU", min: 0.1, max: 0.4, step: 0.05 },
  ],
  tries: [
    { label: "The rule of Faster R-CNN", set: { hi: 0.7, lo: 0.3 }, look: "Only one anchor reaches 0.7. The person is saved by the best-anchor rule, with an IoU of 0.52." },
    { label: "The rule of RetinaNet", set: { hi: 0.5, lo: 0.4 }, look: "With 0.5 the person's anchor passes by itself, and fewer anchors are ignored." },
  ],
  code: (p) => `import numpy as np

objects = ${pyBoxes(GT)}
anchors = ${pyBoxes(ANCH)}
high, low = ${p.hi}, ${p.lo}

${PY_IOU}

table = np.array([[iou(a, o) for o in objects]
                  for a in anchors])  #@table
best = table.max(axis=1)
label = np.full(len(anchors), -1)   # -1: ignore
label[best < low] = 0               # background  #@low
label[best >= high] = 1             # object  #@high
label[table.argmax(axis=0)] = 1     # best per object  #@best
print(label)  #@done`,
  check: "label",
  run: (p) => {
    const hi = num(p, "hi");
    const lo = num(p, "lo");
    const full = ANCH.map((a) => GT.map((o) => iouOf(a, o)));
    let ious: (number | null)[][] = ANCH.map(() => [null, null]);
    let lab: (string | null)[] = ANCH.map(() => null);
    const frames: Frame<AncS>[] = [];
    ANCH.forEach((_, i) => {
      ious = ious.map((r, k) => (k === i ? full[i] : r));
      frames.push({ at: "table", note: `Anchor ${i + 1}: IoU **${f2(full[i][0])}** with the car and **${f2(full[i][1])}** with the person.`, vars: [[`table[${i}]`, `[${full[i].map(f2).join(" ")}]`]], s: { ious, lab, i } });
    });
    const best = full.map((r) => Math.max(...r));
    lab = best.map((b) => (b < lo ? "background" : "ignore"));
    frames.push({ at: "low", note: `Best IoU below ${lo}: **background**. Everything else is set to "ignore" for now.`, vars: [["best", `[${best.map(f2).join(" ")}]`]], s: { ious, lab, i: -1 } });
    const hiN = best.filter((b) => b >= hi - 1e-9).length;
    lab = lab.map((l, i) => (best[i] >= hi - 1e-9 ? "object" : l));
    frames.push({ at: "high", note: `Best IoU of ${hi} or more: **object**. That gives ${hiN} positive anchor${hiN === 1 ? "" : "s"}.`, s: { ious, lab, i: -1 }, ask: ask(`How many anchors have an IoU of ${hi} or more with some object?`, String(hiN), ["0", "1", "2", "3"]) });
    const arg = [0, 1].map((o) => full.map((r) => r[o]).reduce((m, v, i, all) => (v > all[m] ? i : m), 0));
    lab = lab.map((l, i) => (arg.includes(i) ? "object" : l));
    frames.push({ at: "best", note: `Every object also gets its best anchor: anchor ${arg[0] + 1} for the car, anchor ${arg[1] + 1} for the person (IoU ${f2(full[arg[1]][1])}).`, vars: [["argmax", `[${arg.join(" ")}]`]], s: { ious, lab, i: -1, best: 1 }, ask: ask("What if an object has no anchor above the limit?", "Its best anchor becomes positive anyway", ["The object is skipped", "The limit is lowered for all anchors", "All its anchors become positive"]) });
    const cnt = (k: string) => lab.filter((l) => l === k).length;
    frames.push({ at: "done", note: `Result: **${cnt("object")} object**, **${cnt("background")} background**, **${cnt("ignore")} ignored**. Only the first two groups count in the loss.`, vars: [["label", `[${lab.map((l) => (l === "object" ? 1 : l === "ignore" ? -1 : 0)).join(" ")}]`]], s: { ious, lab, i: -1 } });
    return { frames, result: lab.map((l) => (l === "object" ? 1 : l === "ignore" ? -1 : 0)) };
  },
  View: ({ s }) => {
    const col = (l: string | null) => (l === "object" ? GREEN : l === "background" ? PINK : l === "ignore" ? "currentColor" : CYAN);
    return (
      <svg viewBox="0 0 650 300" className="h-auto w-full">
        <g transform="translate(6 24) scale(1.12)">
          <Car b={GT[0]} />
          <Person b={GT[1]} />
          {ANCH.map((a, i) => (
            <g key={i} opacity={s.i >= 0 && s.i !== i ? 0.25 : s.lab[i] === "ignore" ? 0.45 : 1}>
              <BoxR b={a} color={col(s.lab[i])} w={s.i === i || s.lab[i] === "object" ? 4 : 2} dash={s.lab[i] !== "object"} fill={0.05} />
              <circle cx={a[0]} cy={a[1]} r={9.5} fill={s.lab[i] === "ignore" ? AMBER : col(s.lab[i])} />
              <text x={a[0]} y={a[1] + 4.5} textAnchor="middle" fontSize={12.5} fontWeight={700} fill="#0b1020">
                {i + 1}
              </text>
            </g>
          ))}
        </g>
        <g>
          {["anchor", "car", "person", "label"].map((h, i) => (
            <T key={h} x={[362, 440, 494, 560][i]} y={34} size={13.5} b o={0.8}>
              {h}
            </T>
          ))}
          {ANCH.map((_, i) => (
            <g key={i}>
              <rect x={352} y={44 + i * 38} width={290} height={33} rx={7} fill={s.lab[i] ? col(s.lab[i]) : "currentColor"} fillOpacity={s.i === i ? 0.2 : s.lab[i] && s.lab[i] !== "ignore" ? 0.15 : 0.04} stroke={s.i === i ? AMBER : "none"} strokeWidth={2.5} />
              <T x={378} y={66 + i * 38} a="middle" b>
                {i + 1}
              </T>
              {[0, 1].map((o) => (
                <T key={o} x={[440, 494][o]} y={66 + i * 38} b={(s.ious[i][o] ?? 0) > 0.5}>
                  {s.ious[i][o] === null ? "" : f2(s.ious[i][o]!)}
                </T>
              ))}
              <T x={560} y={66 + i * 38} b>
                {s.lab[i] ?? ""}
              </T>
            </g>
          ))}
        </g>
      </svg>
    );
  },
});

// ---------- box decoding ----------
type DecS = { a: B; c: B; stage: number };
export const decode = define<DecS>({
  id: "box-decoding",
  input: "Anchor and offsets tx, ty, tw, th",
  output: "Box x1, y1, x2, y2",
  use: "The last step of Faster R-CNN, SSD, RetinaNet and the anchor-based YOLO versions, before NMS.",
  remember: ["Shifts are measured in anchor widths and heights, so they mean the same for small and large anchors.", "Sizes go through exp(), so a predicted size can never be negative.", "All four offsets 0 give back the anchor itself."],
  bug: "Mixing up corner and centre format: the box appears shifted by half its size.",
  defaults: { tx: 0.25, ty: -0.1, tw: 0.4, th: -0.2 },
  live: true,
  thumb: 1,
  controls: [
    { kind: "range", id: "tx", label: "tx: move right", min: -1, max: 1, step: 0.05 },
    { kind: "range", id: "ty", label: "ty: move down", min: -0.5, max: 0.5, step: 0.05 },
    { kind: "range", id: "tw", label: "tw: width", min: -1, max: 1, step: 0.1 },
    { kind: "range", id: "th", label: "th: height", min: -1, max: 0.6, step: 0.1 },
  ],
  tries: [
    { label: "The example of lesson 17", set: { tx: 0.25, ty: -0.1, tw: 0.4, th: -0.2 }, look: "Centre (232, 137.2), about 191 × 105 pixels." },
    { label: "All zeros", set: { tx: 0, ty: 0, tw: 0, th: 0 }, look: "The box is the anchor. A network that predicts nothing keeps its starting guess." },
    { label: "Double the width", set: { tx: 0, ty: 0, tw: 0.7, th: 0 }, look: "exp(0.7) is about 2.01. Offsets of +0.7 and −0.7 double and halve a side." },
  ],
  code: (p) => `import numpy as np

# anchor: centre and size, in pixels
xa, ya, wa, ha = 200, 150, 128, 128
# predicted by the network
tx, ty, tw, th = ${p.tx}, ${p.ty}, ${p.tw}, ${p.th}

x = xa + tx * wa  #@cx
y = ya + ty * ha  #@cy
w = wa * np.exp(tw)  #@w
h = ha * np.exp(th)  #@h
box = np.array([x - w/2, y - h/2, x + w/2, y + h/2])  #@box
print(box.round(1))`,
  check: "box",
  run: (p) => {
    const [tx, ty, tw, th] = ["tx", "ty", "tw", "th"].map((k) => num(p, k));
    const x = 200 + tx * 128;
    const y = 150 + ty * 128;
    const w = 128 * Math.exp(tw);
    const h = 128 * Math.exp(th);
    const mk = (cx: number, cy: number, ww: number, hh: number): B => [cx - ww / 2, cy - hh / 2, cx + ww / 2, cy + hh / 2];
    const a = mk(200, 150, 128, 128);
    const out = mk(x, y, w, h);
    return {
      result: out,
      frames: [
        { at: "cx", note: `Move the centre sideways by tx anchor widths: 200 + ${tx} · 128 = **${short(x, 1)}**.`, vars: [["x", short(x, 1)]], s: { a, c: mk(x, 150, 128, 128), stage: 0 } },
        { at: "cy", note: `Move it down by ty anchor heights: 150 + ${ty < 0 ? `(${ty})` : ty} · 128 = **${short(y, 1)}**. y points down, so a negative value moves up.`, vars: [["x, y", `${short(x, 1)}, ${short(y, 1)}`]], s: { a, c: mk(x, y, 128, 128), stage: 1 }, ask: ask(`ty is ${ty}. Which way does the box move?`, ty > 0 ? "Down" : ty < 0 ? "Up" : "It stays", ["Down", "Up", "It stays"]) },
        { at: "w", note: `Width: 128 · exp(${tw}) = 128 · ${f2(Math.exp(tw))} = **${short(w, 1)}**.`, vars: [["w", short(w, 1)]], s: { a, c: mk(x, y, w, 128), stage: 2 }, ask: ask(`tw is ${tw}. What happens to the width?`, tw > 0 ? "It grows" : tw < 0 ? "It shrinks" : "It stays 128", ["It grows", "It shrinks", "It stays 128", "It becomes negative"]) },
        { at: "h", note: `Height: 128 · exp(${th}) = 128 · ${f2(Math.exp(th))} = **${short(h, 1)}**.`, vars: [["w, h", `${short(w, 1)}, ${short(h, 1)}`]], s: { a, c: out, stage: 3 } },
        { at: "box", note: `From centre and size to corners: half the size to each side. The box is (${out.map((v) => short(v, 1)).join(", ")}).`, vars: [["box", `[${out.map((v) => short(v, 1)).join(" ")}]`]], s: { a, c: out, stage: 4 } },
      ],
    };
  },
  View: ({ s }) => {
    const c = [(s.c[0] + s.c[2]) / 2, (s.c[1] + s.c[3]) / 2];
    return (
      <svg viewBox="0 -20 650 330" className="h-auto w-full">
        <Car b={[138, 92, 328, 184]} o={0.2} />
        <BoxR b={s.a} color={AMBER} dash label="anchor" fill={0.04} />
        <circle cx={200} cy={150} r={5} fill={AMBER} />
        <BoxR b={s.c} color={VIOLET} w={4} fill={0.14} label="box" below />
        <line x1={200} y1={150} x2={c[0]} y2={c[1]} stroke={VIOLET} strokeWidth={2.5} strokeDasharray="5 4" />
        <circle cx={c[0]} cy={c[1]} r={6} fill={VIOLET} />
        {(["centre x", "centre y", "width", "height"] as const).map((n, i) => (
          <g key={n} opacity={s.stage >= i ? 1 : 0.2}>
            <rect x={470} y={20 + i * 56} width={168} height={44} rx={9} fill={VIOLET} fillOpacity={s.stage === i ? 0.28 : 0.08} />
            <T x={484} y={48 + i * 56} o={0.85}>
              {n}
            </T>
            <T x={626} y={48 + i * 56} a="end" size={17} b>
              {short([c[0], c[1], s.c[2] - s.c[0], s.c[3] - s.c[1]][i], 1)}
            </T>
          </g>
        ))}
      </svg>
    );
  },
});

// ---------- RoI pooling / RoIAlign ----------
const FM = Array.from({ length: 8 }, (_, r) => Array.from({ length: 8 }, (_, c) => (r * 5 + c * 3 + ((r * c) % 4) * 2) % 10));
type RoiS = { raw: B; used: B; bins: B[]; out: (number | null)[][]; b: number; mode: string; stage: number; pts: [number, number][] };
export const roi = define<RoiS>({
  id: "roi-pooling",
  input: "Feature map and a proposal",
  output: "Always 2 × 2 (7 × 7 in practice)",
  use: "The second stage of Fast, Faster and Mask R-CNN: dense layers need the same input size for every proposal.",
  remember: ["Divide the box by the stride to go from image pixels to feature-map cells.", "RoI pooling rounds to whole cells, which can move an edge by up to half a stride.", "RoIAlign reads between the cells, so nothing is rounded. Masks need that."],
  bug: "Using the box in image pixels on the feature map without dividing by the stride.",
  defaults: { mode: "pool", x1: 20, y1: 36 },
  live: true,
  thumb: 0.5,
  controls: [
    { kind: "choice", id: "mode", label: "Method", options: [["pool", "RoI pooling"], ["align", "RoIAlign"]] },
    { kind: "range", id: "x1", label: "Proposal x1 (px)", min: 0, max: 44, step: 4 },
    { kind: "range", id: "y1", label: "Proposal y1 (px)", min: 0, max: 60, step: 4 },
  ],
  tries: [
    { label: "See the rounding", set: { mode: "pool", x1: 24, y1: 36 }, look: "The pink box is the real proposal, the amber one is what RoI pooling uses." },
    { label: "Move 4 pixels: pooling", set: { mode: "pool", x1: 28, y1: 36 }, look: "Compared with 24, the rounded cells are the same, so the output does not change at all." },
    { label: "Move 4 pixels: align", set: { mode: "align", x1: 28, y1: 36 }, look: "RoIAlign reacts to the 4 pixels: every value changes a little. That is what a precise mask needs." },
  ],
  code: (p) => {
    const head = `import numpy as np

fmap = np.array(
    ${py(FM)})
box = np.array([${p.x1}, ${p.y1}, ${num(p, "x1") + 80}, ${num(p, "y1") + 64}])  # pixels
stride, size = 16, 2

x1, y1, x2, y2 = box / stride  #@cells
`;
    return p.mode === "pool"
      ? `${head}x1, y1, x2, y2 = [int(v + 0.5)
                  for v in (x1, y1, x2, y2)]  #@round
out = np.zeros((size, size))
for i in range(size):
    for j in range(size):
        r0 = y1 + (y2 - y1) * i // size
        r1 = y1 - (-(y2 - y1) * (i + 1) // size)
        c0 = x1 + (x2 - x1) * j // size
        c1 = x1 - (-(x2 - x1) * (j + 1) // size)
        out[i, j] = fmap[r0:r1, c0:c1].max()  #@bin
print(out)  #@done`
      : `${head}
def bilinear(y, x):
    y, x = y - 0.5, x - 0.5     # cell centres
    r, c = int(y), int(x)
    a, b = y - r, x - c
    return ((1-a)*(1-b)*fmap[r, c] + (1-a)*b*fmap[r, c+1]
            + a*(1-b)*fmap[r+1, c] + a*b*fmap[r+1, c+1])

out = np.zeros((size, size))
for i in range(size):
    for j in range(size):   # one sample per bin
        y = y1 + (i + 0.5) * (y2 - y1) / size
        x = x1 + (j + 0.5) * (x2 - x1) / size
        out[i, j] = bilinear(y, x)  #@bin
print(out.round(2))  #@done`;
  },
  check: "out.ravel()",
  run: (p) => {
    const px: B = [num(p, "x1"), num(p, "y1"), num(p, "x1") + 80, num(p, "y1") + 64];
    const raw = px.map((v) => v / 16) as B;
    const isPool = p.mode === "pool";
    const used = isPool ? (raw.map((v) => Math.floor(v + 0.5)) as B) : raw;
    let out: (number | null)[][] = [[null, null], [null, null]];
    const bins: B[] = [];
    const pts: [number, number][] = [];
    const frames: Frame<RoiS>[] = [];
    const st = (b: number, stage: number): RoiS => ({ raw, used, bins, out, b, mode: String(p.mode), stage, pts });
    const cells = raw.map((v) => short(v)).join(", ");
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 2; j++) {
        const W = used[2] - used[0];
        const H = used[3] - used[1];
        bins.push(isPool ? [used[0] + Math.floor((W * j) / 2), used[1] + Math.floor((H * i) / 2), used[0] + Math.ceil((W * (j + 1)) / 2), used[1] + Math.ceil((H * (i + 1)) / 2)] : [used[0] + (W * j) / 2, used[1] + (H * i) / 2, used[0] + (W * (j + 1)) / 2, used[1] + (H * (i + 1)) / 2]);
        if (!isPool) pts.push([used[0] + ((j + 0.5) * W) / 2, used[1] + ((i + 0.5) * H) / 2]);
      }
    frames.push({ at: "cells", note: `The proposal is in pixels. Divided by the stride 16 it covers cells **(${cells})**: the edges fall inside cells.`, vars: [["x1, y1, x2, y2", cells]], s: st(-1, 0) });
    if (isPool) frames.push({ at: "round", note: `RoI pooling **rounds** every edge to a whole cell: (${used.join(", ")}). The amber region is no longer exactly the proposal.`, vars: [["x1, y1, x2, y2", used.join(", ")]], s: st(-1, 1), ask: ask(`The left edge is at ${short(raw[0])} cells. Where does RoI pooling put it?`, String(used[0]), [short(raw[0]), String(used[0] + 1), String(Math.max(0, used[0] - 1))]) });
    bins.forEach((b, k) => {
      const i = Math.floor(k / 2);
      const j = k % 2;
      let v: number;
      let note: string;
      if (isPool) {
        const vals: number[] = [];
        for (let r = b[1]; r < b[3]; r++) for (let c = b[0]; c < b[2]; c++) vals.push(FM[r][c]);
        v = Math.max(...vals);
        note = `Bin ${k + 1} covers ${b[3] - b[1]} × ${b[2] - b[0]} cells: ${vals.join(", ")}. The largest is **${v}**.`;
      } else {
        const y = pts[k][1] - 0.5;
        const x = pts[k][0] - 0.5;
        const r = Math.floor(y);
        const c = Math.floor(x);
        const a = y - r;
        const q = x - c;
        v = (1 - a) * (1 - q) * FM[r][c] + (1 - a) * q * FM[r][c + 1] + a * (1 - q) * FM[r + 1][c] + a * q * FM[r + 1][c + 1];
        note = `Bin ${k + 1} is read at its middle, between the cells ${FM[r][c]}, ${FM[r][c + 1]}, ${FM[r + 1][c]} and ${FM[r + 1][c + 1]}. Their weighted mean is **${f2(v)}**.`;
      }
      out = out.map((rw, y) => rw.map((o, x) => (y === i && x === j ? v : o)));
      frames.push({ at: "bin", note, vars: [[`out[${i}, ${j}]`, short(v)]], s: st(k, 2), ask: k === 3 && isPool ? ask("What does RoI pooling keep from the last bin?", "Its largest value", ["Its average", "Its middle value", "All its values"]) : undefined });
    });
    frames.push({ at: "done", note: "Four numbers, whatever the size of the proposal. Every channel of the map gets the same treatment, and the result goes to the classifier head.", vars: [["out", out.flat().map((v) => short(v!)).join(" ")]], s: st(-1, 3) });
    return { frames, result: out.flat() as number[] };
  },
  View: ({ s }) => {
    const c = 32;
    const box = (b: B): B => [16 + b[0] * c, 34 + b[1] * c, 16 + b[2] * c, 34 + b[3] * c];
    return (
      <svg viewBox="0 0 650 306" className="h-auto w-full">
        <Cells g={FM} x={17} y={35} c={c} title="Feature map 8 × 8, stride 16" cell={(r, q) => ({ fill: VIOLET, k: 0.04 + FM[r][q] * 0.045 })} />
        {s.stage >= 1 && s.mode === "pool" && <BoxR b={box(s.used)} color={AMBER} w={4} fill={0.06} />}
        {s.stage >= 2 && s.bins.map((b, i) => <BoxR key={i} b={box(b)} color={s.mode === "pool" ? AMBER : GREEN} w={i === s.b ? 4.5 : 1.5} fill={i === s.b ? 0.25 : 0} />)}
        <BoxR b={box(s.raw)} color={PINK} w={3} dash fill={0} />
        {s.mode === "align" && s.stage >= 2 && s.pts.map((q, i) => <circle key={i} cx={16 + q[0] * c} cy={34 + q[1] * c} r={6} fill={GREEN} />)}
        <path d="M300 162 h64 m-10 -8 l10 8 l-10 8" fill="none" stroke="currentColor" strokeWidth={2.5} opacity={0.6} />
        <Cells g={s.out} x={398} y={98} c={66} title={s.mode === "pool" ? "Output: max of each bin" : "Output: value at each point"} fmt={(v) => short(v)} cell={(r, q) => ({ fill: CYAN, k: s.out[r][q] === null ? 0.04 : 0.28, ring: s.b === r * 2 + q ? AMBER : undefined })} />
        <T x={398} y={258} size={13.5} o={0.8}>
          {s.mode === "pool" ? "Pink: the proposal. Amber: rounded." : "Pink: the proposal. Dots: read here."}
        </T>
      </svg>
    );
  },
});

// ---------- NMS ----------
const DET: { b: B; s: number }[] = [
  { b: [50, 100, 210, 200], s: 0.95 },
  { b: [64, 108, 224, 206], s: 0.88 },
  { b: [130, 96, 300, 200], s: 0.8 },
  { b: [40, 90, 196, 208], s: 0.72 },
  { b: [380, 60, 440, 220], s: 0.66 },
  { b: [386, 70, 446, 226], s: 0.55 },
];
type NmsS = { score: number[]; state: string[]; keep: number; cmp: number; v?: number };
export const nms = define<NmsS>({
  id: "nms",
  input: "Boxes with scores",
  output: "One box per object",
  use: "The last step of almost every detector. DETR, YOLOv10 and YOLO26 are built to work without it.",
  remember: ["Sort by score, take the best, remove what overlaps it too much, repeat.", "Run it per class: a person in front of a car is not a duplicate of the car.", "The IoU limit is a trade: low removes real neighbours, high leaves duplicates."],
  bug: "Running NMS over all classes together, or before the score threshold: it is slow, and boxes of different classes delete each other.",
  defaults: { thr: 0.5, method: "hard" },
  thumb: 1,
  controls: [
    { kind: "choice", id: "method", label: "Method", options: [["hard", "NMS"], ["soft", "Soft-NMS"]] },
    { kind: "range", id: "thr", label: "IoU limit", min: 0.2, max: 0.9, step: 0.05 },
  ],
  tries: [
    { label: "The usual setting", set: { method: "hard", thr: 0.5 }, look: "Six boxes, three objects: two parked cars and a person. Three boxes survive." },
    { label: "Limit too low", set: { method: "hard", thr: 0.3 }, look: "The second car overlaps the first by 0.31 and is deleted. This happens in crowds." },
    { label: "Limit too high", set: { method: "hard", thr: 0.8 }, look: "No pair overlaps by more than 0.8, so nothing is removed and three objects are counted as six." },
    { label: "Soft-NMS", set: { method: "soft", thr: 0.3 }, look: "Nothing is deleted. Overlapping boxes lose score instead, and the second car keeps 0.55." },
  ],
  code: (p) => `boxes = ${pyBoxes(DET.map((d) => d.b))}
scores = [${DET.map((d) => d.s).join(", ")}]
limit = ${p.thr}

${PY_IOU}

left = sorted(range(len(boxes)), key=lambda i: -scores[i])  #@sort
keep = []
while left:
    best = left.pop(0)
    keep.append(best)  #@keep
    for i in list(left):
        v = iou(boxes[best], boxes[i])
        if v > limit:
${p.method === "hard" ? "            left.remove(i)  #@cmp" : "            scores[i] *= 1 - v  #@cmp\n    left.sort(key=lambda i: -scores[i])"}
print(keep${p.method === "soft" ? ", [round(s, 2) for s in scores]" : ""})  #@done`,
  check: "keep + scores",
  run: (p) => {
    const thr = num(p, "thr");
    const soft = p.method === "soft";
    let score = DET.map((d) => d.s);
    let state = DET.map(() => "wait");
    let left = DET.map((_, i) => i).sort((a, b) => score[b] - score[a]);
    const keep: number[] = [];
    const N = "ABCDEF";
    const names = (l: number[]) => l.map((i) => N[i]).join(" ") || "none";
    const frames: Frame<NmsS>[] = [{ at: "sort", note: "Six boxes, sorted by score. Three objects are in the scene, so three boxes are too many.", vars: [["left", names(left)]], s: { score, state, keep: -1, cmp: -1 } }];
    while (left.length) {
      const [best, ...rest] = left;
      left = rest;
      keep.push(best);
      state = state.map((v, i) => (i === best ? "keep" : v));
      frames.push({ at: "keep", note: `**${N[best]}** has the highest score left, ${f2(score[best])}, so it is kept.`, vars: [["keep", names(keep)], ["left", names(left)]], s: { score, state, keep: best, cmp: -1 }, ask: keep.length === 2 ? ask("Which box is kept next?", N[best], left.map((i) => N[i]).concat("A", "B")) : undefined });
      for (const i of [...left]) {
        const v = iouOf(DET[best].b, DET[i].b);
        const over = v > thr;
        if (over && !soft) {
          left = left.filter((k) => k !== i);
          state = state.map((q, k) => (k === i ? "gone" : q));
        }
        if (over && soft) score = score.map((q, k) => (k === i ? q * (1 - v) : q));
        const what = !over ? `at most ${thr}, so **${N[i]} stays**` : soft ? `above ${thr}, so its score drops to **${f2(score[i])}**` : `above ${thr}, so **${N[i]} is removed**`;
        frames.push({
          at: "cmp",
          note: `IoU of ${N[best]} and ${N[i]} is ${f2(v)}: ${what}.`,
          vars: [["v", f2(v)], ["keep", names(keep)], ["left", names(left)]],
          s: { score, state, keep: best, cmp: i, v },
          ask: !soft && (i === 1 || i === 2) && best === 0 ? ask(`${N[best]} and ${N[i]} overlap with IoU ${f2(v)}. The limit is ${thr}. What happens to ${N[i]}?`, over ? "Removed" : "It stays", ["Removed", "It stays"]) : undefined,
        });
      }
      if (soft) left = [...left].sort((a, b) => score[b] - score[a]);
    }
    const ok = !soft && keep.join() === "0,2,4";
    frames.push({ at: "done", note: soft ? `All boxes are still there, with new scores. A score threshold now decides: from 0.5, **${score.filter((v) => v >= 0.5).length} boxes** are left.` : `**${keep.length} boxes** are left. ${ok ? "One for each object." : keep.length > 3 ? "Some objects still have duplicates." : "A real object was deleted."}`, vars: [["keep", names(keep)]], s: { score, state, keep: -1, cmp: -1 } });
    return { frames, result: [...keep, ...score] };
  },
  View: ({ s }) => (
    <svg viewBox="0 0 650 300" className="h-auto w-full">
      <Car b={[56, 112, 212, 198]} o={0.3} />
      <Car b={[142, 104, 296, 196]} o={0.18} />
      <Person b={[384, 66, 440, 222]} o={0.3} />
      {[...DET.keys()].reverse().map((i) => {
        const st = s.state[i];
        const col = st === "keep" ? GREEN : i === s.cmp ? PINK : AMBER;
        return (
          <g key={i} opacity={st === "gone" && i !== s.cmp ? 0.1 : 1}>
            <BoxR b={DET[i].b} color={col} w={i === s.keep || i === s.cmp ? 4.5 : 2} fill={i === s.keep || i === s.cmp ? 0.16 : 0.02} dash={st === "gone"} />
          </g>
        );
      })}
      {s.keep >= 0 && s.cmp >= 0 && (s.v ?? 0) > 0 && (() => {
        const q = inter(DET[s.keep].b, DET[s.cmp].b);
        return <rect x={q[0]} y={q[1]} width={q[2] - q[0]} height={q[3] - q[1]} fill={VIOLET} fillOpacity={0.3} />;
      })()}
      {DET.map((d, i) => (
        <g key={i} opacity={s.state[i] === "gone" ? 0.35 : 1}>
          <rect x={480} y={26 + i * 40} width={162} height={34} rx={8} fill={s.state[i] === "keep" ? GREEN : i === s.cmp ? PINK : "currentColor"} fillOpacity={s.state[i] === "keep" ? 0.22 : i === s.cmp ? 0.25 : 0.05} stroke={i === s.keep ? GREEN : i === s.cmp ? PINK : "none"} strokeWidth={2.5} />
          <T x={492} y={48 + i * 40} b>
            {"ABCDEF"[i]}
          </T>
          <T x={514} y={48 + i * 40}>{f2(s.score[i])}</T>
          <T x={632} y={48 + i * 40} a="end" size={13.5} o={0.85}>
            {{ wait: "left", keep: "kept", gone: "removed" }[s.state[i]]}
          </T>
        </g>
      ))}
      {DET.map((d, i) => {
        const at = [[d.b[0] + 8, d.b[1] + 18], [d.b[0] + 14, d.b[3] - 8], [d.b[2] - 18, d.b[1] + 18], [d.b[0] + 6, d.b[3] - 4], [d.b[0] + 6, d.b[1] + 18], [d.b[2] - 16, d.b[3] - 8]][i];
        return (
          <T key={i} x={at[0]} y={at[1]} b size={15} o={s.state[i] === "gone" ? 0.25 : 1}>
            {"ABCDEF"[i]}
          </T>
        );
      })}
    </svg>
  ),
});

// ---------- average precision ----------
const RANKS: Record<string, number[]> = { lesson: [1, 1, 0, 1, 0, 0, 1, 0], good: [1, 1, 1, 1, 0, 0, 0, 0], bad: [0, 0, 0, 0, 1, 1, 1, 1] };
type ApS = { hits: number[]; n: number; pts: { r: number; p: number }[]; env: boolean; ap?: number };
export const ap = define<ApS>({
  id: "average-precision",
  input: "Detections ranked by score, right or wrong",
  output: "AP, from 0 to 1",
  use: "Every detector comparison. The mean over the classes is mAP; COCO also averages over ten IoU limits.",
  remember: ["Precision: how many of the boxes so far are right. Recall: how many of the objects are found.", "AP looks at the ranking: the same boxes in a better order give a higher AP.", "Objects that are never found cap the recall, and with it the AP."],
  bug: "Computing AP only on the boxes above a score threshold: the end of the curve is missing and the AP comes out too low.",
  defaults: { rank: "lesson" },
  thumb: 1,
  controls: [{ kind: "choice", id: "rank", label: "Detector", options: [["lesson", "Lesson 20"], ["good", "Best order"], ["bad", "Worst order"]] }],
  tries: [
    { label: "The example of lesson 20", set: { rank: "lesson" }, look: "4 right and 4 wrong boxes for 5 cars: AP 0.664." },
    { label: "Same boxes, best order", set: { rank: "good" }, look: "The right boxes come first: AP 0.8. It cannot reach 1, because one car is never found." },
    { label: "Same boxes, worst order", set: { rank: "bad" }, look: "The wrong boxes have the highest scores: AP 0.4, with the same 4 hits." },
  ],
  code: (p) => `import numpy as np

# 1: right, 0: wrong, sorted by score
hit = np.array([${RANKS[p.rank].join(", ")}])
objects = 5

tp = np.cumsum(hit)  #@rank
precision = tp / np.arange(1, len(hit) + 1)
recall = tp / objects

# best precision at this recall or later
env = np.maximum.accumulate(precision[::-1])[::-1]  #@env
steps = np.diff(recall, prepend=0)
ap = np.sum(steps * env)  #@area
print(round(ap, 3))`,
  check: "np.append(env, ap)",
  run: (p) => {
    const hits = RANKS[p.rank];
    const pts: { r: number; p: number }[] = [];
    const frames: Frame<ApS>[] = [];
    let tp = 0;
    hits.forEach((h, i) => {
      tp += h;
      pts.push({ r: tp / 5, p: tp / (i + 1) });
      frames.push({
        at: "rank",
        note: `Box ${i + 1} is **${h ? "right" : "wrong"}**: precision ${tp}/${i + 1} = ${f2(tp / (i + 1))}, recall ${tp}/5 = ${short(tp / 5)}. ${h ? "Recall moves right." : "Recall stays, precision drops."}`,
        vars: [["tp", tp], ["precision", f3(tp / (i + 1))], ["recall", short(tp / 5)]],
        s: { hits, n: i + 1, pts: [...pts], env: false },
        ask: i === 2 || i === 4 ? ask(`${tp} of the first ${i + 1} boxes are right, and there are 5 objects. What is the precision?`, f2(tp / (i + 1)), [f2(tp / 5), f2(i / 8), f2((i + 1) / 8)]) : undefined,
      });
    });
    const env = pts.map((_, i) => Math.max(...pts.slice(i).map((q) => q.p)));
    let area_ = 0;
    pts.forEach((q, i) => (area_ += (q.r - (pts[i - 1]?.r ?? 0)) * env[i]));
    frames.push({ at: "env", note: "The curve zigzags. For each recall, take the **best precision at this recall or later**: the zigzag becomes a staircase.", vars: [["env", env.map(f2).join(" ")]], s: { hits, n: 8, pts, env: true } });
    frames.push({ at: "area", note: `The area under the staircase is **AP = ${f3(area_)}**.`, vars: [["ap", f3(area_)]], s: { hits, n: 8, pts, env: true, ap: area_ }, ask: ask("One of the 5 objects was never found. What is the highest AP this detector could reach?", "0.8", ["1.0", "0.5", "0.2"]) });
    return { frames, result: [...env, area_] };
  },
  View: ({ s }) => {
    const X = (r: number) => 330 + r * 290;
    const Y = (v: number) => 250 - v * 205;
    const env = s.pts.map((_, i) => Math.max(...s.pts.slice(i).map((q) => q.p)));
    return (
      <svg viewBox="0 0 650 300" className="h-auto w-full">
        <T x={14} y={26} size={13.5} b o={0.8}>
          Boxes, best score first
        </T>
        {s.hits.map((h, i) => (
          <g key={i} opacity={i < s.n ? 1 : 0.2}>
            <rect x={14} y={36 + i * 31} width={240} height={27} rx={6} fill={h ? GREEN : PINK} fillOpacity={0.2} stroke={i === s.n - 1 && !s.env ? AMBER : "none"} strokeWidth={3} />
            <T x={26} y={54 + i * 31} b>
              {i + 1}
            </T>
            <T x={50} y={54 + i * 31}>{h ? "right" : "wrong"}</T>
            <T x={244} y={54 + i * 31} a="end" size={13.5}>
              {i < s.n ? `P ${f2(s.pts[i].p)}   R ${short(s.pts[i].r)}` : ""}
            </T>
          </g>
        ))}
        <path d={`M${X(0)} ${Y(1)} V${Y(0)} H${X(1)}`} fill="none" stroke="currentColor" strokeOpacity={0.5} />
        {[0, 0.5, 1].map((v) => (
          <g key={v}>
            <T x={X(0) - 8} y={Y(v) + 5} a="end" size={13} o={0.65}>
              {v}
            </T>
            <T x={X(v)} y={Y(0) + 18} a="middle" size={13} o={0.65}>
              {v}
            </T>
          </g>
        ))}
        <T x={X(0) + 4} y={26} size={13.5} b o={0.8}>
          precision
        </T>
        <T x={X(1)} y={288} a="end" size={13.5} b o={0.8}>
          recall
        </T>
        {s.env &&
          s.pts.map((q, i) => {
            const r0 = s.pts[i - 1]?.r ?? 0;
            return q.r > r0 ? <rect key={i} x={X(r0)} y={Y(env[i])} width={X(q.r) - X(r0)} height={Y(0) - Y(env[i])} fill={VIOLET} fillOpacity={s.ap === undefined ? 0.16 : 0.36} stroke={VIOLET} strokeWidth={2} /> : null;
          })}
        <polyline points={s.pts.map((q) => `${X(q.r)},${Y(q.p)}`).join(" ")} fill="none" stroke={CYAN} strokeWidth={2.5} strokeOpacity={s.env ? 0.5 : 1} />
        {s.pts.map((q, i) => (
          <circle key={i} cx={X(q.r)} cy={Y(q.p)} r={i === s.n - 1 && !s.env ? 8 : 5} fill={s.hits[i] ? GREEN : PINK} />
        ))}
        {s.ap !== undefined && (
          <T x={X(0.38)} y={Y(0.3)} a="middle" size={22} b>
            AP {f3(s.ap)}
          </T>
        )}
      </svg>
    );
  },
});
