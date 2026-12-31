"use client";

import { useState } from "react";
import { DemoFrame, Slider } from "./ui";
import { Choice, Stat } from "./gen/controls";

type Id = "conv" | "bottleneck" | "c3" | "c2f" | "sppf";
/** One box of the drawing: column, row, text, maps going out, weights. */
type Node = { id: string; col: number; row: number; text: string; out: string; kind: "conv" | "op" | "io" };
type Plan = { nodes: Node[]; edges: [string, string, ("skip" | "")?][]; weights: number; note: string };

/** Weights of a convolution without bias plus batch normalisation (a scale and a shift per map). */
const conv = (k: number, a: number, b: number) => k * k * a * b + 2 * b;
const COLORS = { conv: "#7c5cff", op: "#22d3ee", io: "#64748b" };

function plan(id: Id, c: number, n: number): Plan {
  const h = c / 2;
  if (id === "conv")
    return {
      nodes: [
        { id: "in", col: 0, row: 1, text: "input", out: `${c}`, kind: "io" },
        { id: "a", col: 1, row: 1, text: "conv 3 × 3", out: `${c}`, kind: "conv" },
        { id: "b", col: 2, row: 1, text: "batch norm", out: `${c}`, kind: "op" },
        { id: "s", col: 3, row: 1, text: "SiLU", out: `${c}`, kind: "op" },
      ],
      edges: [["in", "a"], ["a", "b"], ["b", "s"]],
      weights: conv(3, c, c),
      note: "The atom of every YOLO since version 2. Batch normalisation keeps the numbers in a good range, and SiLU makes the layer more than a weighted sum.",
    };
  if (id === "bottleneck")
    return {
      nodes: [
        { id: "in", col: 0, row: 1, text: "input", out: `${c}`, kind: "io" },
        { id: "a", col: 1, row: 1, text: "Conv 1 × 1", out: `${h}`, kind: "conv" },
        { id: "b", col: 2, row: 1, text: "Conv 3 × 3", out: `${c}`, kind: "conv" },
        { id: "+", col: 3, row: 1, text: "add", out: `${c}`, kind: "op" },
      ],
      edges: [["in", "a"], ["a", "b"], ["b", "+"], ["in", "+", "skip"]],
      weights: conv(1, c, h) + conv(3, h, c),
      note: "The residual block of YOLOv3. The input takes a short cut around the two convolutions, so the block only has to learn a correction, and the gradient has a free way back.",
    };
  if (id === "sppf")
    return {
      nodes: [
        { id: "in", col: 0, row: 1, text: "input", out: `${c}`, kind: "io" },
        { id: "a", col: 1, row: 1, text: "Conv 1 × 1", out: `${h}`, kind: "conv" },
        { id: "p1", col: 2, row: 0, text: "max pool 5", out: `${h}`, kind: "op" },
        { id: "p2", col: 3, row: 0, text: "max pool 5", out: `${h}`, kind: "op" },
        { id: "p3", col: 4, row: 0, text: "max pool 5", out: `${h}`, kind: "op" },
        { id: "j", col: 4, row: 1, text: "join", out: `${4 * h}`, kind: "op" },
        { id: "z", col: 5, row: 1, text: "Conv 1 × 1", out: `${c}`, kind: "conv" },
      ],
      edges: [["in", "a"], ["a", "p1"], ["p1", "p2"], ["p2", "p3"], ["p3", "j"], ["a", "j"], ["p1", "j"], ["p2", "j"], ["j", "z"]],
      weights: conv(1, c, h) + conv(1, 4 * h, c),
      note: "Poolings have no weights. One after another, they collect the strongest value from 5, 9 and 13 cells around, so the block sees far for a low price.",
    };
  const rows = id === "c3" ? conv(1, h, h) + conv(3, h, h) : 2 * conv(3, h, h);
  const inner = Array.from({ length: Math.min(n, 3) }, (_, i): Node => ({ id: `m${i}`, col: 2 + i, row: 0, text: i === 2 && n > 3 ? `${n - 2} more` : `residual ${i + 1}`, out: `${h}`, kind: "conv" }));
  const lastM = inner[inner.length - 1].id;
  const end = 2 + inner.length;
  if (id === "c3")
    return {
      nodes: [
        { id: "in", col: 0, row: 1, text: "input", out: `${c}`, kind: "io" },
        { id: "a", col: 1, row: 0, text: "Conv 1 × 1", out: `${h}`, kind: "conv" },
        { id: "b", col: 1, row: 2, text: "Conv 1 × 1", out: `${h}`, kind: "conv" },
        ...inner,
        { id: "j", col: end, row: 1, text: "join", out: `${2 * h}`, kind: "op" },
        { id: "z", col: end + 1, row: 1, text: "Conv 1 × 1", out: `${c}`, kind: "conv" },
      ],
      edges: [["in", "a"], ["in", "b"], ["a", "m0"], ...inner.slice(1).map((m, i): [string, string] => [inner[i].id, m.id]), [lastM, "j"], ["b", "j"], ["j", "z"]],
      weights: 2 * conv(1, c, h) + n * rows + conv(1, 2 * h, c),
      note: "The CSP block of YOLOv5. Only half of the maps go through the expensive residual blocks; the other half takes a short way, and both meet at the end.",
    };
  return {
    nodes: [
      { id: "in", col: 0, row: 1, text: "input", out: `${c}`, kind: "io" },
      { id: "a", col: 1, row: 1, text: "Conv + split", out: `2 × ${h}`, kind: "conv" },
      ...inner,
      { id: "j", col: end, row: 1, text: "join", out: `${(2 + n) * h}`, kind: "op" },
      { id: "z", col: end + 1, row: 1, text: "Conv 1 × 1", out: `${c}`, kind: "conv" },
    ],
    edges: [["in", "a"], ["a", "m0"], ...inner.slice(1).map((m, i): [string, string] => [inner[i].id, m.id]), ["a", "j"], ...inner.map((m): [string, string] => [m.id, "j"]), ["j", "z"]],
    weights: conv(1, c, 2 * h) + n * rows + conv(1, (2 + n) * h, c),
    note: "The block of YOLOv8. As in a CSP block, half of the maps stay as they are. New: the result of every residual block goes straight to the end, so each one gets its own short way for the gradient.",
  };
}

const W = 104;
const GAP = 34;
const ROW = 62;
/** The building blocks of YOLO as drawings with the number of maps and the number of weights. */
export function YoloBlocksDemo() {
  const [id, setId] = useState<Id>("c2f");
  const [c, setC] = useState(128);
  const [n, setN] = useState(2);
  const [side, setSide] = useState(40);
  const repeats = id === "c3" || id === "c2f";
  const p = plan(id, c, n);
  // the same number of 3 x 3 steps, without any trick
  const layers = id === "conv" ? 1 : id === "bottleneck" ? 1 : id === "sppf" ? 3 : id === "c3" ? n : 2 * n;
  const plain = layers * conv(3, c, c);
  const cols = Math.max(...p.nodes.map((q) => q.col)) + 1;
  const width = cols * W + (cols - 1) * GAP + 20;
  const pos = (q: Node) => ({ x: 10 + q.col * (W + GAP), y: 34 + q.row * ROW });
  const get = (k: string) => p.nodes.find((q) => q.id === k) ?? p.nodes[0];

  return (
    <DemoFrame title="Build a YOLO block" subtitle="Five blocks that YOLO networks are made of. The numbers on the arrows are the maps that travel there. Change the size and watch the number of weights.">
      <div data-demo="yolo-blocks" data-weights={p.weights} data-plain={plain} className="space-y-4">
        <Choice<Id> label="Block" options={[["conv", "Conv"], ["bottleneck", "Residual block"], ["c3", "CSP block (C3)"], ["c2f", "C2f"], ["sppf", "SPPF"]]} value={id} onChange={setId} />
        <div className="overflow-x-auto rounded-xl bg-inset p-3">
          <svg viewBox={`0 0 ${width} 216`} style={{ minWidth: Math.min(width, 620) }} className="mx-auto h-auto w-full max-w-4xl" role="img" aria-label={`Drawing of the block: ${p.nodes.map((q) => q.text).join(", ")}`}>
            <defs>
              <marker id="yb-tip" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto">
                <path d="M0 0 L8 4 L0 8 z" fill="currentColor" />
              </marker>
            </defs>
            {p.edges.map(([a, b, how]) => {
              const A = get(a);
              const B = get(b);
              const s = pos(A);
              const e = pos(B);
              const same = A.row === B.row;
              const down = A.col === B.col;
              let d: string;
              let tx: number;
              let ty: number;
              if (how === "skip") {
                d = `M${s.x + W / 2} ${s.y + 40} V${s.y + 74} H${e.x + W / 2} V${e.y + 41}`;
                tx = (s.x + e.x + W) / 2;
                ty = s.y + 69;
              } else if (down) {
                d = `M${s.x + W / 2} ${s.y + 40} V${e.y - 1}`;
                tx = s.x + W / 2 + 14;
                ty = (s.y + 40 + e.y) / 2 + 5;
              } else if (same && B.col - A.col > 1) {
                d = `M${s.x + W} ${s.y + 24} C${s.x + W + 40} ${s.y + 52}, ${e.x - 40} ${e.y + 52}, ${e.x - 1} ${e.y + 27}`;
                tx = (s.x + W + e.x) / 2;
                ty = s.y + 64;
              } else {
                d = same ? `M${s.x + W} ${s.y + 20} H${e.x - 1}` : `M${s.x + W} ${s.y + 20} C${s.x + W + GAP * 0.7} ${s.y + 20}, ${e.x - GAP * 0.7} ${e.y + 20}, ${e.x - 1} ${e.y + 20}`;
                tx = s.x + W + GAP / 2;
                ty = same ? s.y + 13 : (s.y + e.y) / 2 + 24;
              }
              const direct = B.col - A.col > 1 || down;
              return (
                <g key={`${a}-${b}`}>
                  <path d={d} fill="none" stroke="currentColor" strokeOpacity={0.65} strokeWidth={1.8} markerEnd="url(#yb-tip)" strokeDasharray={how === "skip" || (direct && !down) ? "6 4" : undefined} />
                  {(same || down || how === "skip") && (
                    <text x={tx} y={ty} fontSize={13} textAnchor="middle" fill="currentColor">
                      {a === "a" && b === "j" && id === "c2f" ? c : A.out}
                    </text>
                  )}
                </g>
              );
            })}
            {p.nodes.map((q) => {
              const { x, y } = pos(q);
              return (
                <g key={q.id}>
                  <rect x={x} y={y} width={W} height={40} rx={9} fill={COLORS[q.kind]} fillOpacity={0.22} stroke={COLORS[q.kind]} strokeWidth={1.8} />
                  <text x={x + W / 2} y={y + 25} fontSize={14} textAnchor="middle" fill="currentColor">
                    {q.text}
                  </text>
                </g>
              );
            })}
            <text x={width - 10} y={16} fontSize={13} textAnchor="end" fill="currentColor" opacity={0.8}>
              out: {c} maps
            </text>
          </svg>
        </div>
        <p className="text-sm">{p.note}</p>
        <div className="grid items-start gap-5 md:grid-cols-2">
          <div className="space-y-3">
            <Slider label="Maps, in and out" value={Math.log2(c)} min={4} max={9} step={1} onChange={(v) => setC(2 ** v)} format={(v) => String(2 ** v)} />
            {repeats && <Slider label="Residual blocks inside" value={n} min={1} max={9} step={1} onChange={setN} format={String} />}
            <Slider label="Side of the maps" value={side} min={10} max={160} step={10} onChange={setSide} format={(v) => `${v} × ${v} cells`} />
          </div>
          <div className="space-y-2 text-sm">
            <div className="grid grid-cols-2 gap-2">
              <Stat label="Weights">{p.weights.toLocaleString("en-US")}</Stat>
              <Stat label="Multiplications">{((p.weights * side * side) / 1e6).toLocaleString("en-US", { maximumFractionDigits: p.weights * side * side < 1e8 ? 1 : 0 })} million</Stat>
            </div>
            {[
              { name: "this block", v: p.weights, color: "#7c5cff" },
              { name: `${layers} plain Conv 3 × 3`, v: plain, color: "#94a3b8" },
            ].map((r) => (
              <div key={r.name} className="grid grid-cols-[8.5rem_minmax(0,1fr)_5.5rem] items-center gap-3">
                <span>{r.name}</span>
                <span className="h-4 overflow-hidden rounded bg-soft-strong">
                  <span className="block h-full rounded" style={{ width: `${(100 * r.v) / Math.max(plain, p.weights)}%`, backgroundColor: r.color }} />
                </span>
                <span className="text-right font-mono tabular-nums">{r.v.toLocaleString("en-US")}</span>
              </div>
            ))}
            <p className="text-foreground/80">{id === "conv" ? "This is the plain layer itself." : id === "sppf" ? "Three plain layers would see 7 cells, this block sees 13." : `Both have ${layers} step${layers > 1 ? "s" : ""} with a 3 × 3 window.`}</p>
          </div>
        </div>
      </div>
    </DemoFrame>
  );
}
