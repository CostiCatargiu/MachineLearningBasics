"use client";

import { AMBER, BoxR, CYAN, Cells, GREEN, PINK, T, VIOLET } from "./kit";
import type { B } from "./kit";
import { ask, define, f2, f3, num, short } from "./types";
import type { Frame } from "./types";

const list = (a: number[], f: (v: number) => string = f2) => `[${a.map(f).join(" ")}]`;

// ---------- which cells learn which object ----------
const N = 6;
const ST = 8;
const OBJ: { name: string; b: B; color: string }[] = [
  { name: "A", b: [4, 6, 30, 40], color: CYAN },
  { name: "B", b: [24, 14, 42, 30], color: PINK },
];
type AsS = { boxes: B[]; t: number[]; at: number; mark: number[]; both: number[] };
export const assignCells = define<AsS>({
  id: "yolo-assign",
  input: "Labelled boxes and a grid",
  output: "For each cell: its object, or background",
  use: "The first step of the loss of every anchor-free detector. YOLOX and YOLOv8 add a ranking on top of a rule like this one.",
  remember: ["Without this step there is no loss: a cell must know what it should have said.", "Most cells are background, even in a full picture.", "More cells per object means faster learning, but also double boxes, which NMS has to remove."],
  bug: "Assigning the small object first. The large one then overwrites its cells, and small objects are never learned.",
  defaults: { x: 33, reach: 8 },
  thumb: 0.9,
  controls: [
    { kind: "range", id: "x", label: "Centre of box B", min: 9, max: 39, step: 2 },
    { kind: "choice", id: "reach", label: "Cells per object", options: [[1, "only the nearest"], [8, "up to four"], [12, "up to nine"]] },
  ],
  tries: [
    { label: "One cell each", set: { x: 33, reach: 1 }, look: "2 of 36 cells learn an object. The classic YOLOv1 rule: the cell with the centre is responsible." },
    { label: "Two objects, one place", set: { x: 17, reach: 8 }, look: "Both objects want the same cells. The smaller one gets them, because the large one has others." },
    { label: "Many positives", set: { x: 37, reach: 12 }, look: "Now many more cells learn an object. The network will find it several times, so it needs NMS." },
  ],
  code: (p) => `import numpy as np

stride, reach = 8, ${p.reach}
boxes = [(4, 6, 30, 40), (${num(p, "x") - 9}, 14, ${num(p, "x") + 9}, 30)]
target = np.full((6, 6), -1)          # -1: background  #@start
middle = (np.arange(6) + 0.5) * stride
area = [(x2 - x1) * (y2 - y1) for x1, y1, x2, y2 in boxes]

for j in np.argsort(area)[::-1]:      # the largest object first
    x1, y1, x2, y2 = boxes[j]
    cx, cy = (x1 + x2) / 2, (y1 + y2) / 2  #@centre
    near_x = abs(middle - cx) < reach
    near_y = abs(middle - cy) < reach
    target[np.ix_(near_y, near_x)] = j  #@mark
    target[int(cy // stride), int(cx // stride)] = j  #@own

print(target)
print((target >= 0).sum(), "of 36 cells learn an object")  #@out`,
  check: "target",
  run: (p) => {
    const cxB = num(p, "x");
    const reach = num(p, "reach");
    const boxes: B[] = [OBJ[0].b, [cxB - 9, 14, cxB + 9, 30]];
    const t = Array<number>(N * N).fill(-1);
    const frames: Frame<AsS>[] = [{ at: "start", note: "36 cells of 8 × 8 pixels and two labelled boxes. At first, every cell is **background** (−1).", vars: [["target", "all −1"]], s: { boxes, t: [...t], at: -1, mark: [], both: [] } }];
    [0, 1].forEach((j) => {
      const b = boxes[j];
      const cx = (b[0] + b[2]) / 2;
      const cy = (b[1] + b[3]) / 2;
      const own = Math.floor(cy / ST) * N + Math.floor(cx / ST);
      frames.push({ at: "centre", note: `Object **${OBJ[j].name}** ${j ? "is smaller, so it comes last and may take cells away" : "is the larger one, so it goes first"}. Its centre is (${short(cx)}, ${short(cy)}).`, vars: [["j", j], ["cx, cy", `${short(cx)}, ${short(cy)}`]], s: { boxes, t: [...t], at: j, mark: [], both: [] } });
      const mark: number[] = [];
      for (let i = 0; i < N * N; i++) if (Math.abs(((i % N) + 0.5) * ST - cx) < reach && Math.abs((Math.floor(i / N) + 0.5) * ST - cy) < reach) mark.push(i);
      const both = mark.filter((i) => t[i] >= 0);
      mark.forEach((i) => (t[i] = j));
      frames.push({
        at: "mark",
        note: mark.length ? `Cells whose middle is less than ${reach} pixels away, both sideways and up or down: **${mark.length}**.${both.length ? ` ${both.length} of them belonged to A before.` : ""}` : `No middle of a cell is less than ${reach} pixel away, so this rule finds **no** cell.`,
        vars: [["cells", mark.length]],
        s: { boxes, t: [...t], at: j, mark, both },
        ask: j === 0 ? ask("Which cells should learn to find object A?", "The ones near its centre", ["All cells inside its box", "All 36 cells", "The one in the top-left corner of the box"]) : undefined,
      });
      t[own] = j;
      frames.push({ at: "own", note: `The cell that holds the centre (row ${Math.floor(own / N)}, column ${own % N}) always belongs to ${OBJ[j].name}, so no object is left without a teacher.`, vars: [["row, column", `${Math.floor(own / N)}, ${own % N}`]], s: { boxes, t: [...t], at: j, mark: [own], both: [] } });
    });
    const n = t.filter((v) => v >= 0).length;
    frames.push({ at: "out", note: `**${n}** cells learn a class and a box. The other ${36 - n} learn one thing only: “nothing here”.`, vars: [["positives", n]], s: { boxes, t: [...t], at: 2, mark: [], both: [] }, ask: ask("What do the cells without an object learn?", "To say that nothing is there", ["Nothing, they are ignored", "The class of the nearest object", "A box around the whole picture"]) });
    return { frames, result: t };
  },
  View: ({ s }) => {
    const k = 46 / ST;
    const box = (b: B): B => [20 + b[0] * k, 14 + b[1] * k, 20 + b[2] * k, 14 + b[3] * k];
    return (
      <svg viewBox="0 0 650 306" className="h-auto w-full">
        <Cells
          g={Array.from({ length: N }, (_, r) => s.t.slice(r * N, r * N + N))}
          x={20}
          y={14}
          c={46}
          cell={(r, q) => {
            const i = r * N + q;
            const v = s.t[i];
            return { text: v < 0 ? "" : OBJ[v].name, fill: v < 0 ? "currentColor" : OBJ[v].color, k: v < 0 ? 0.04 : 0.4, ring: s.mark.includes(i) ? AMBER : undefined };
          }}
        />
        {s.boxes.map((b, j) => (
          <g key={j} opacity={s.at === 2 || s.at === j || s.at < 0 ? 1 : 0.4}>
            <BoxR b={box(b)} color={OBJ[j].color} fill={0} w={3.5} />
            <circle cx={(box(b)[0] + box(b)[2]) / 2} cy={(box(b)[1] + box(b)[3]) / 2} r={5} fill={OBJ[j].color} stroke="currentColor" />
          </g>
        ))}
        <T x={330} y={40} b>
          What each cell must learn
        </T>
        {OBJ.map((o, j) => (
          <g key={o.name}>
            <rect x={330} y={60 + j * 34} width={24} height={24} rx={5} fill={o.color} fillOpacity={0.4} stroke={o.color} />
            <T x={364} y={77 + j * 34}>
              find object {o.name}: {s.t.filter((v) => v === j).length} cells
            </T>
          </g>
        ))}
        <rect x={330} y={128} width={24} height={24} rx={5} fill="currentColor" fillOpacity={0.04} stroke="currentColor" strokeOpacity={0.3} />
        <T x={364} y={145}>
          say “nothing here”: {s.t.filter((v) => v < 0).length} cells
        </T>
        {s.both.length > 0 && (
          <T x={330} y={186} fill={AMBER} b>
            B takes {s.both.length} {s.both.length > 1 ? "cells" : "cell"} from A
          </T>
        )}
        <T x={330} y={280} size={13} o={0.75}>
          one cell = 8 × 8 pixels; dots: centres
        </T>
      </svg>
    );
  },
});

// ---------- SPPF ----------
const ROW = [1, 0, 2, 0, 7, 0, 1, 3, 0, 1, 0, 9, 2];
type SpS = { rows: number[][]; c: number; r: number; done: number };
export const sppf = define<SpS>({
  id: "sppf",
  input: "A feature map",
  output: "The map with near, wider and widest context",
  use: "At the end of the backbone of YOLOv5, YOLOv8, YOLO11 and YOLO26, where a cell must know what is around it.",
  remember: ["Two poolings of 5 see 9 cells, three see 13. Each one adds 4.", "The poolings have no weights and keep the size of the map.", "All versions are joined, so the original detail is not lost."],
  bug: "Pooling without padding. The maps then shrink from step to step and cannot be joined.",
  defaults: { c: 7, k: 5 },
  thumb: 0.8,
  controls: [
    { kind: "range", id: "c", label: "Look at cell", min: 0, max: 12, step: 1 },
    { kind: "choice", id: "k", label: "Window", options: [[3, "3 cells"], [5, "5 cells"]] },
  ],
  tries: [
    { label: "The 9 comes into reach", set: { c: 7, k: 5 }, look: "The 9 is four cells away from cell 7. One pooling reaches only two cells, so it takes the second one to find it." },
    { label: "A small window", set: { c: 7, k: 3 }, look: "Three poolings with a window of 3 only see 7 cells. The 9 is 4 cells away and stays hidden." },
    { label: "At the border", set: { c: 0, k: 5 }, look: "The window sticks out on the left. Only the cells that exist are used, so the map keeps its length." },
  ],
  code: (p) => `import numpy as np

x = np.array(${JSON.stringify(ROW)})
k, cell = ${p.k}, ${p.c}

def max_pool(v):                    # stride 1, same length
    r = k // 2
    return np.array([v[max(0, i - r):i + r + 1].max()
                     for i in range(len(v))])

p1 = max_pool(x)                    #@one
p2 = max_pool(p1)                   #@two
p3 = max_pool(p2)                   #@three
joined = np.stack([x, p1, p2, p3])  # 4 maps instead of 1  #@join
print(joined)
print("cell", cell, "now knows:", joined[:, cell])  #@out`,
  check: "joined",
  run: (p) => {
    const c = num(p, "c");
    const r = Math.floor(num(p, "k") / 2);
    const pool = (v: number[]) => v.map((_, i) => Math.max(...v.slice(Math.max(0, i - r), i + r + 1)));
    const rows = [ROW];
    for (let i = 0; i < 3; i++) rows.push(pool(rows[i]));
    const frames: Frame<SpS>[] = ["one", "two", "three"].map((at, i) => ({
      at,
      note: `Pooling ${i + 1}: every cell takes the largest value of ${2 * r + 1} cells ${i ? "of the row above" : "around it"}. Cell ${c} gets **${rows[i + 1][c]}**, and it now depends on ${2 * r * (i + 1) + 1} cells of the input${c - r * (i + 1) < 0 || c + r * (i + 1) > 12 ? " (some lie outside)" : ""}.`,
      vars: [[`p${i + 1}[cell]`, rows[i + 1][c]]],
      s: { rows, c, r, done: i + 1 },
      ask: i === 1 ? ask(`One pooling of ${2 * r + 1} sees ${2 * r + 1} cells. How many do two in a row see?`, String(4 * r + 1), [String(2 * (2 * r + 1)), String(2 * r + 1), String((2 * r + 1) ** 2)]) : undefined,
    }));
    frames.push({ at: "join", note: "All four rows are stacked: 4 maps instead of 1. A 1 × 1 convolution then learns how to mix them.", vars: [["joined", "4 × 13"]], s: { rows, c, r, done: 4 } });
    frames.push({ at: "out", note: `Cell ${c} knows its own value and the strongest one near, wider and widest: **${rows.map((q) => q[c]).join(", ")}**.`, vars: [["joined[:, cell]", `[${rows.map((q) => q[c]).join(" ")}]`]], s: { rows, c, r, done: 5 }, ask: ask("How many weights do the three poolings have?", "None", ["25 each", "One per cell", "As many as the map has cells"]) });
    return { frames, result: rows.flat() };
  },
  View: ({ s }) => {
    const w = 38;
    const y = (i: number) => 24 + i * 66;
    const colors = [AMBER, PINK, VIOLET, CYAN];
    return (
      <svg viewBox="0 0 650 306" className="h-auto w-full">
        {s.rows.map((row, i) => (
          <g key={i} opacity={s.done >= i ? 1 : 0.15}>
            <T x={106} y={y(i) + 23} a="end" b={s.done === i}>
              {i ? `pooling ${i}` : "input"}
            </T>
            <Cells
              g={[row]}
              x={120}
              y={y(i)}
              c={w}
              cell={(_, q) => ({ fill: colors[i], k: 0.06 + row[q] * 0.05, ring: q === s.c ? colors[i] : i === s.done - 1 && s.done < 4 && Math.abs(q - s.c) <= s.r ? AMBER : undefined })}
            />
          </g>
        ))}
        {s.done >= 1 && s.done <= 3 && (
          <path d={`M${120 + Math.max(0, s.c - s.r) * w} ${y(s.done - 1) + 40} L${120 + s.c * w} ${y(s.done) - 4} M${120 + Math.min(12, s.c + s.r) * w + w - 2} ${y(s.done - 1) + 40} L${120 + s.c * w + w - 2} ${y(s.done) - 4}`} stroke={AMBER} strokeWidth={2} />
        )}
        {s.done >= 1 && (
          <g>
            <path d={`M${120 + Math.max(0, s.c - s.r * Math.min(3, s.done)) * w} ${y(0) - 8} H${120 + Math.min(12, s.c + s.r * Math.min(3, s.done)) * w + w - 2}`} stroke={GREEN} strokeWidth={5} strokeLinecap="round" />
            <T x={120} y={292} fill={GREEN} b>
              green: the part of the input that cell {s.c} depends on
            </T>
          </g>
        )}
      </svg>
    );
  },
});

// ---------- CIoU ----------
const TRUE: B = [260, 70, 380, 230];
type CiS = { p: B; stage: number; v: { inter: number; union: number; iou: number; d2: number; c2: number; hull: B; shape: number; alpha: number; loss: number } };
export const ciou = define<CiS>({
  id: "ciou",
  input: "A predicted and a true box",
  output: "One loss for overlap, distance and shape",
  use: "The box loss of YOLOv8, YOLO11 and YOLOv12, next to the distribution focal loss.",
  remember: ["1 − IoU alone is flat when the boxes do not touch.", "The distance is divided by the diagonal of the box around both, so it does not depend on the scale.", "The weight alpha makes the shape matter more when the overlap is already good."],
  bug: "Computing the gradient through alpha. It is meant to be a constant; in PyTorch it stands inside torch.no_grad().",
  defaults: { x: 90, w: 140, h: 100 },
  live: true,
  thumb: 0.8,
  controls: [
    { kind: "range", id: "x", label: "Left side", min: 10, max: 400, step: 10 },
    { kind: "range", id: "w", label: "Width", min: 40, max: 220, step: 10 },
    { kind: "range", id: "h", label: "Height", min: 40, max: 220, step: 10 },
  ],
  tries: [
    { label: "Far away", set: { x: 20, w: 140, h: 100 }, look: "The IoU is 0, so 1 − IoU is stuck at 1. The distance term is not: it still tells the box to come closer." },
    { label: "Right place, wrong shape", set: { x: 210, w: 220, h: 80 }, look: "The centre is exactly right, so the distance term is 0. The rest of the loss comes from overlap and shape." },
    { label: "A perfect box", set: { x: 260, w: 120, h: 160 }, look: "All three parts are 0." },
  ],
  code: (p) => {
    const x = num(p, "x");
    const [w, h] = [num(p, "w"), num(p, "h")];
    return `import numpy as np

px1, py1, px2, py2 = ${x}, ${150 - h / 2}, ${x + w}, ${150 + h / 2}   # predicted
tx1, ty1, tx2, ty2 = ${TRUE.join(", ")}   # true
pw, ph, tw, th = px2 - px1, py2 - py1, tx2 - tx1, ty2 - ty1

inter = (max(0, min(px2, tx2) - max(px1, tx1))
         * max(0, min(py2, ty2) - max(py1, ty1)))
iou = inter / (pw * ph + tw * th - inter)  #@iou

# the diagonal of the smallest box around both, squared
c2 = ((max(px2, tx2) - min(px1, tx1)) ** 2
      + (max(py2, ty2) - min(py1, ty1)) ** 2)  #@hull
d2 = ((px1 + px2 - tx1 - tx2) ** 2 + (py1 + py2 - ty1 - ty2) ** 2) / 4
distance = d2 / c2  #@dist

v = 4 / np.pi ** 2 * (np.arctan(tw / th) - np.arctan(pw / ph)) ** 2
alpha = v / (1 - iou + v + 1e-9)
shape = alpha * v  #@shape

loss = 1 - iou + distance + shape  #@loss
print(round(loss, 3))`;
  },
  check: "[iou, distance, shape, loss]",
  run: (q) => {
    const x = num(q, "x");
    const [w, h] = [num(q, "w"), num(q, "h")];
    const p: B = [x, 150 - h / 2, x + w, 150 + h / 2];
    const t = TRUE;
    const [tw, th] = [t[2] - t[0], t[3] - t[1]];
    const inter = Math.max(0, Math.min(p[2], t[2]) - Math.max(p[0], t[0])) * Math.max(0, Math.min(p[3], t[3]) - Math.max(p[1], t[1]));
    const union = w * h + tw * th - inter;
    const iou = inter / union;
    const hull: B = [Math.min(p[0], t[0]), Math.min(p[1], t[1]), Math.max(p[2], t[2]), Math.max(p[3], t[3])];
    const c2 = (hull[2] - hull[0]) ** 2 + (hull[3] - hull[1]) ** 2;
    const d2 = ((p[0] + p[2] - t[0] - t[2]) ** 2 + (p[1] + p[3] - t[1] - t[3]) ** 2) / 4;
    const vv = (4 / Math.PI ** 2) * (Math.atan(tw / th) - Math.atan(w / h)) ** 2;
    const alpha = vv / (1 - iou + vv + 1e-9);
    const shape = alpha * vv;
    const loss = 1 - iou + d2 / c2 + shape;
    const v = { inter, union, iou, d2, c2, hull, shape, alpha, loss };
    const s = (stage: number): CiS => ({ p, stage, v });
    return {
      result: [iou, d2 / c2, shape, loss],
      frames: [
        { at: "iou", note: `Part 1, the overlap: IoU = ${inter.toLocaleString("en-US")} / ${union.toLocaleString("en-US")} = **${f3(iou)}**.${inter ? "" : " The boxes do not touch. With this part alone, the box would not know where to go."}`, vars: [["iou", f3(iou)], ["1 − iou", f3(1 - iou)]], s: s(0) },
        { at: "hull", note: `Draw the smallest box around both. Its diagonal is **${Math.sqrt(c2).toFixed(0)}** pixels long. It serves as the ruler.`, vars: [["c2", c2.toLocaleString("en-US")]], s: s(1) },
        { at: "dist", note: `Part 2, the distance of the centres: ${Math.sqrt(d2).toFixed(0)} pixels. Squared and divided by the squared diagonal: **${f3(d2 / c2)}**.`, vars: [["d2", d2.toLocaleString("en-US")], ["distance", f3(d2 / c2)]], s: s(2), ask: ask("The boxes do not touch. Which part still tells the box where to go?", "The distance of the centres", ["1 − IoU", "The shape", "None of them"]) },
        { at: "shape", note: `Part 3, the shape: width / height is ${f2(w / h)} here and ${f2(tw / th)} in the label. That costs **${f3(shape)}**.`, vars: [["v", f3(vv)], ["alpha", f3(alpha)], ["shape", f3(shape)]], s: s(3) },
        { at: "loss", note: `Together: ${f3(1 - iou)} + ${f3(d2 / c2)} + ${f3(shape)} = **${f3(loss)}**. Training makes this number smaller.`, vars: [["loss", f3(loss)]], s: s(4), ask: ask("What is the CIoU loss of a perfect box?", "0", ["1", "−1", "It depends on the size"]) },
      ],
    };
  },
  View: ({ s }) => {
    const { p, v, stage } = s;
    const c = (b: B) => [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2];
    const [a, b] = [c(p), c(TRUE)];
    const bars = [
      { n: "1 − IoU", v: 1 - v.iou, c: CYAN, on: stage >= 0 },
      { n: "distance", v: v.d2 / v.c2, c: AMBER, on: stage >= 2 },
      { n: "shape", v: v.shape, c: PINK, on: stage >= 3 },
    ];
    return (
      <svg viewBox="0 0 650 306" className="h-auto w-full">
        <g transform="scale(0.72) translate(0 40)">
          {stage >= 1 && <rect x={v.hull[0]} y={v.hull[1]} width={v.hull[2] - v.hull[0]} height={v.hull[3] - v.hull[1]} fill="none" stroke="currentColor" strokeDasharray="7 6" strokeWidth={2} />}
          {stage >= 1 && <line x1={v.hull[0]} y1={v.hull[1]} x2={v.hull[2]} y2={v.hull[3]} stroke="currentColor" strokeOpacity={0.45} strokeWidth={2} />}
          <BoxR b={TRUE} color={GREEN} label="true" w={3.5} />
          <BoxR b={p} color={CYAN} label="predicted" w={3.5} fill={0.18} below />
          {stage >= 2 && <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={AMBER} strokeWidth={5} />}
          {stage >= 2 && [a, b].map((q, i) => <circle key={i} cx={q[0]} cy={q[1]} r={7} fill={AMBER} />)}
        </g>
        <T x={470} y={44} b>
          The loss so far
        </T>
        {bars.map((q, i) => (
          <g key={q.n} opacity={q.on ? 1 : 0.2}>
            <T x={470} y={76 + i * 54}>
              {q.n}: {q.on ? f3(q.v) : ""}
            </T>
            <rect x={470} y={84 + i * 54} width={164} height={14} rx={4} fill="currentColor" fillOpacity={0.08} />
            <rect x={470} y={84 + i * 54} width={q.on ? 164 * Math.min(1, q.v) : 0} height={14} rx={4} fill={q.c} />
          </g>
        ))}
        {stage >= 4 && (
          <T x={470} y={254} size={18} b>
            loss = {f3(v.loss)}
          </T>
        )}
      </svg>
    );
  },
});

// ---------- distribution focal loss ----------
const GUESS: Record<string, { label: string; z: number[] }> = {
  flat: { label: "no idea yet", z: [0, 0, 0, 0, 0, 0, 0, 0] },
  near: { label: "almost right", z: [-1, 0, 2, 3, 1, 0, -1, -2] },
  wrong: { label: "sure, but wrong", z: [-2, -2, -1, 0, 0, 2, 4, 1] },
};
type DfS = { p: number[]; mean: number; d: number; lo: number; stage: number; g: number[] };
export const dfl = define<DfS>({
  id: "dfl",
  input: "One score per distance",
  output: "A distance, and the loss that trains it",
  use: "The four sides of every box in YOLOv8 to YOLOv12. There with 16 distances; here with 8, so everything fits.",
  remember: ["The answer is the average of the distances, weighted by their probabilities.", "The label lies between two whole numbers. Only these two are pulled up, all others go down.", "4 sides × 16 numbers = 64 outputs per cell for the box."],
  bug: "Labels larger than the last bin. With 16 bins and stride 8, a side longer than 120 pixels must be cut or left to a coarser grid.",
  defaults: { guess: "near", d: 3.4 },
  thumb: 0.75,
  controls: [
    { kind: "choice", id: "guess", label: "The network is", options: Object.entries(GUESS).map(([k, v]) => [k, v.label]) },
    { kind: "range", id: "d", label: "True distance (cells)", min: 0.2, max: 6.8, step: 0.2 },
  ],
  tries: [
    { label: "No idea yet", set: { guess: "flat", d: 2.6 }, look: "All distances are equally likely, so the answer is the middle, 3.5. The loss is ln 8 = 2.079." },
    { label: "Almost right", set: { guess: "near", d: 3.4 }, look: "Most of the probability is already at 2, 3 and 4. The step moves a little of it from 2 to 4." },
    { label: "Sure, but wrong", set: { guess: "wrong", d: 1.6 }, look: "A large loss, and a strong push away from 6." },
  ],
  code: (p) => `import numpy as np

z = np.array(${JSON.stringify(GUESS[String(p.guess)].z)})   # one score per distance
d = ${p.d}                                 # the true distance, in cells

p = np.exp(z) / np.exp(z).sum()  #@soft
answer = (p * np.arange(8)).sum()  #@mean

left = int(d)                            # the two neighbours of d
w_left, w_right = left + 1 - d, d - left  #@near
loss = -(w_left * np.log(p[left]) + w_right * np.log(p[left + 1]))  #@loss

goal = np.zeros(8)
goal[left], goal[left + 1] = w_left, w_right
slope = p - goal                         # how the loss reacts to z  #@slope
z_new = z - 1.0 * slope  #@step
print(round(answer, 2), round(loss, 3))`,
  check: "np.r_[p, answer, loss, slope]",
  run: (q) => {
    const z = GUESS[String(q.guess)].z;
    const d = num(q, "d");
    const e = z.map(Math.exp);
    const sum = e.reduce((a, b) => a + b, 0);
    const p = e.map((v) => v / sum);
    const mean = p.reduce((a, v, i) => a + v * i, 0);
    const lo = Math.floor(d);
    const wl = lo + 1 - d;
    const wr = d - lo;
    const loss = -(wl * Math.log(p[lo]) + wr * Math.log(p[lo + 1]));
    const g = p.map((v, i) => v - (i === lo ? wl : i === lo + 1 ? wr : 0));
    const e2 = z.map((v, i) => Math.exp(v - g[i]));
    const s2 = e2.reduce((a, b) => a + b, 0);
    const p2 = e2.map((v) => v / s2);
    const mean2 = p2.reduce((a, v, i) => a + v * i, 0);
    const s = (stage: number): DfS => ({ p: stage >= 5 ? p2 : p, mean: stage >= 5 ? mean2 : mean, d, lo, stage, g });
    return {
      result: [...p, mean, loss, ...g],
      frames: [
        { at: "soft", note: "Softmax turns the 8 scores into probabilities: how likely is it that the side is 0, 1, 2 … cells away?", vars: [["p", list(p)]], s: s(0) },
        { at: "mean", note: `The answer is the average: 0 × ${f2(p[0])} + 1 × ${f2(p[1])} + … = **${f2(mean)}** cells. With stride 8 that is ${(mean * 8).toFixed(0)} pixels.`, vars: [["answer", f2(mean)]], s: s(1), ask: ask("How does the network read one distance out of 8 probabilities?", "It takes their average", ["It takes the largest one", "It adds them up", "It takes the last one"]) },
        { at: "near", note: `The label is ${short(d)}. It lies between **${lo}** and **${lo + 1}**, so they get the weights ${f2(wl)} and ${f2(wr)}.`, vars: [["w_left", f2(wl)], ["w_right", f2(wr)]], s: s(2), ask: wr > 0.02 && wl > 0.02 ? ask(`The label is ${short(d)}. Which two distances should become likely?`, `${lo} and ${lo + 1}`, [`only ${Math.round(d)}`, `${Math.max(0, lo - 1)} and ${lo + 2}`, "all of them"]) : undefined },
        { at: "loss", note: `Cross-entropy with these two weights: the loss is **${f3(loss)}**.`, vars: [["loss", f3(loss)]], s: s(3) },
        { at: "slope", note: "The slopes: positive scores go down, negative ones go up. Only the two neighbours of the label can have a negative slope.", vars: [["slope", list(g)]], s: s(4) },
        { at: "step", note: `After one step the answer is **${f2(mean2)}** instead of ${f2(mean)}. The label says ${short(d)}.`, vars: [["answer before", f2(mean)], ["answer now", f2(mean2)]], s: s(5) },
      ],
    };
  },
  View: ({ s }) => {
    const X = (v: number) => 60 + v * 74;
    const top = Math.max(0.5, ...s.p);
    return (
      <svg viewBox="0 0 650 306" className="h-auto w-full">
        <line x1={24} x2={626} y1={220} y2={220} stroke="currentColor" strokeOpacity={0.5} />
        {s.p.map((v, i) => {
          const near = s.stage >= 2 && (i === s.lo || i === s.lo + 1);
          const h = (v / top) * 150;
          return (
            <g key={i}>
              <rect x={X(i) - 26} y={220 - h} width={52} height={h} rx={4} fill={near ? GREEN : VIOLET} fillOpacity={near ? 0.75 : 0.5} stroke={near ? GREEN : VIOLET} />
              <T x={X(i)} y={212 - h} a="middle" size={13}>
                {f2(v)}
              </T>
              <T x={X(i)} y={240} a="middle" b={near}>
                {i}
              </T>
              {s.stage === 4 && Math.abs(s.g[i]) > 0.02 && (
                <T x={X(i)} y={262} a="middle" b fill={s.g[i] < 0 ? GREEN : PINK}>
                  {s.g[i] < 0 ? "↑ up" : "↓ down"}
                </T>
              )}
            </g>
          );
        })}
        {s.stage >= 1 && (
          <g>
            <line x1={X(s.mean)} x2={X(s.mean)} y1={26} y2={220} stroke={AMBER} strokeWidth={3} strokeDasharray="7 5" />
            <T x={X(s.mean) + (s.mean > 5 ? -7 : 7)} y={34} a={s.mean > 5 ? "end" : "start"} fill={AMBER} b>
              answer {f2(s.mean)}
            </T>
          </g>
        )}
        {s.stage >= 2 && (
          <g>
            <line x1={X(s.d)} x2={X(s.d)} y1={44} y2={220} stroke={GREEN} strokeWidth={3} />
            <T x={X(s.d) + (s.d > 5 ? -7 : 7)} y={54} a={s.d > 5 ? "end" : "start"} fill={GREEN} b>
              label {short(s.d)}
            </T>
          </g>
        )}
        <T x={325} y={290} a="middle" size={13} o={0.75}>
          distance from the cell to the side of the box, in cells
        </T>
      </svg>
    );
  },
});
