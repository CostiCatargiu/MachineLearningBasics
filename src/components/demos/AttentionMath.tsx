"use client";

import { useState } from "react";
import { DemoFrame, Button } from "./ui";
import { Tex } from "../content/Tex";

type Vec = [number, number];

const TOKENS = [
  { word: "the", color: "#7c5cff" },
  { word: "cat", color: "#22d3ee" },
  { word: "sleeps", color: "#f472b6" },
];
const Q_COLOR = "#fbbf24";
const OUT_COLOR = "#34d399";

const DEFAULT_Q: Vec = [1.2, 1.2];
const DEFAULT_KEYS: Vec[] = [
  [2, 0.3],
  [-0.5, 1.8],
  [-1.5, -1.2],
];
const DEFAULT_VALUES: Vec[] = [
  [-2, -1],
  [1.5, 2],
  [2, -1.5],
];

const RANGE = 3;
const SIZE = 280;
const LIMIT = 2.8;

const snap = (v: number) => Math.round(Math.min(LIMIT, Math.max(-LIMIT, v)) * 10) / 10;
const px = (x: number) => ((x + RANGE) / (2 * RANGE)) * SIZE;
const py = (y: number) => SIZE - px(y);
const f2 = (v: number) => (Math.abs(v) < 0.005 ? "0.00" : v.toFixed(2));
const paren = (v: number) => (v < 0 ? `(${f2(v)})` : f2(v));

type Arrow = {
  id: string;
  v: Vec;
  color: string;
  label: string;
  draggable: boolean;
  opacity?: number;
  width?: number;
  side?: boolean;
};

function ArrowShape({ a }: { a: Arrow }) {
  const x = px(a.v[0]);
  const y = py(a.v[1]);
  const ox = px(0);
  const oy = py(0);
  const len = Math.hypot(x - ox, y - oy);
  const ux = len > 0 ? (x - ox) / len : 0;
  const uy = len > 0 ? (y - oy) / len : 0;
  const hl = Math.min(11, len);
  const bx = x - ux * hl;
  const by = y - uy * hl;
  const head = `${x},${y} ${bx - uy * 5},${by + ux * 5} ${bx + uy * 5},${by - ux * 5}`;
  // Labels go just beyond the tip; the output label goes beside the tip so it does not cover a value label.
  const lx = a.side ? x - uy * 22 + ux * 4 : x + ux * 14 + (len > 0 ? 0 : 10);
  const ly = (a.side ? y + ux * 22 + uy * 4 : y + uy * 14) + 4;
  return (
    <g opacity={a.opacity ?? 1}>
      <line x1={ox} y1={oy} x2={bx} y2={by} stroke={a.color} strokeWidth={a.width ?? 3} strokeLinecap="round" />
      <polygon points={head} fill={a.color} />
      <text x={lx} y={ly} fontSize={13} fontWeight={700} textAnchor="middle" fill="currentColor">
        {a.label}
      </text>
    </g>
  );
}

function Plane({
  title,
  arrows,
  onMove,
}: {
  title: string;
  arrows: Arrow[];
  onMove: (id: string, v: Vec) => void;
}) {
  const [drag, setDrag] = useState<string | null>(null);
  const ticks = [-2, -1, 1, 2];
  return (
    <div>
      <div className="mb-1 text-sm font-semibold">{title}</div>
      <svg
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        className="w-full touch-none select-none rounded-lg bg-inset text-foreground"
        onPointerMove={(e) => {
          if (!drag) return;
          const r = e.currentTarget.getBoundingClientRect();
          const x = ((e.clientX - r.left) / r.width) * 2 * RANGE - RANGE;
          const y = RANGE - ((e.clientY - r.top) / r.height) * 2 * RANGE;
          onMove(drag, [snap(x), snap(y)]);
        }}
        onPointerUp={() => setDrag(null)}
        onPointerCancel={() => setDrag(null)}
      >
        {ticks.map((t) => (
          <g key={t} stroke="currentColor" strokeOpacity={0.08}>
            <line x1={px(t)} y1={0} x2={px(t)} y2={SIZE} />
            <line x1={0} y1={py(t)} x2={SIZE} y2={py(t)} />
          </g>
        ))}
        <line x1={0} y1={py(0)} x2={SIZE} y2={py(0)} stroke="currentColor" strokeOpacity={0.3} />
        <line x1={px(0)} y1={0} x2={px(0)} y2={SIZE} stroke="currentColor" strokeOpacity={0.3} />
        {ticks.map((t) => (
          <text key={`l${t}`} x={px(t)} y={py(0) + 12} fontSize={9} textAnchor="middle" fill="currentColor" fillOpacity={0.45}>
            {t}
          </text>
        ))}
        {arrows.map((a) => (
          <ArrowShape key={a.id} a={a} />
        ))}
        {arrows
          .filter((a) => a.draggable)
          .map((a) => (
            <g key={`h-${a.id}`}>
              <circle
                cx={px(a.v[0])}
                cy={py(a.v[1])}
                r={18}
                fill="transparent"
                className="cursor-grab outline-none focus-visible:fill-foreground/15"
                role="slider"
                tabIndex={0}
                aria-label={`${a.label}: (${f2(a.v[0])}, ${f2(a.v[1])}). Drag, or use the arrow keys.`}
                aria-valuetext={`(${f2(a.v[0])}, ${f2(a.v[1])})`}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  setDrag(a.id);
                }}
                onKeyDown={(e) => {
                  const d: Record<string, Vec> = {
                    ArrowLeft: [-0.1, 0],
                    ArrowRight: [0.1, 0],
                    ArrowUp: [0, 0.1],
                    ArrowDown: [0, -0.1],
                  };
                  const m = d[e.key];
                  if (!m) return;
                  e.preventDefault();
                  onMove(a.id, [snap(a.v[0] + m[0]), snap(a.v[1] + m[1])]);
                }}
              />
              <circle
                cx={px(a.v[0])}
                cy={py(a.v[1])}
                r={drag === a.id ? 8 : 6}
                fill={a.color}
                stroke="currentColor"
                strokeWidth={1.5}
                pointerEvents="none"
              />
            </g>
          ))}
      </svg>
    </div>
  );
}

export function AttentionMath() {
  const [q, setQ] = useState<Vec>(DEFAULT_Q);
  const [keys, setKeys] = useState<Vec[]>(DEFAULT_KEYS);
  const [values, setValues] = useState<Vec[]>(DEFAULT_VALUES);

  const scores = keys.map((k) => (q[0] * k[0] + q[1] * k[1]) / Math.SQRT2);
  const m = Math.max(...scores);
  const exps = scores.map((s) => Math.exp(s - m));
  const sum = exps.reduce((a, b) => a + b, 0);
  const weights = exps.map((e) => e / sum);
  const out: Vec = [0, 1].map((d) => weights.reduce((acc, w, i) => acc + w * values[i][d], 0)) as Vec;
  const best = weights.indexOf(Math.max(...weights));

  const moveKey = (id: string, v: Vec) => {
    if (id === "q") setQ(v);
    else setKeys((ks) => ks.map((k, i) => (`k${i}` === id ? v : k)));
  };
  const moveValue = (id: string, v: Vec) => setValues((vs) => vs.map((x, i) => (`v${i}` === id ? v : x)));

  const reset = () => {
    setQ(DEFAULT_Q);
    setKeys(DEFAULT_KEYS);
    setValues(DEFAULT_VALUES);
  };
  const focusToken2 = () => {
    setKeys(DEFAULT_KEYS);
    setValues(DEFAULT_VALUES);
    const k = DEFAULT_KEYS[1];
    const len = Math.hypot(k[0], k[1]);
    setQ([snap((k[0] / len) * 2.5), snap((k[1] / len) * 2.5)]);
  };

  const sub = ["\u2081", "\u2082", "\u2083"];
  const keyArrows: Arrow[] = [
    ...keys.map((k, i) => ({ id: `k${i}`, v: k, color: TOKENS[i].color, label: `k${sub[i]}`, draggable: true })),
    { id: "q", v: q, color: Q_COLOR, label: "q", draggable: true, width: 4 },
  ];
  const valueArrows: Arrow[] = [
    ...values.map((v, i) => ({
      id: `v${i}`,
      v,
      color: TOKENS[i].color,
      label: `v${sub[i]}`,
      draggable: true,
      opacity: 0.3 + 0.7 * weights[i],
    })),
    { id: "out", v: out, color: OUT_COLOR, label: "output", draggable: false, width: 4, side: true },
  ];

  return (
    <DemoFrame
      title="Scaled dot-product attention, step by step"
      subtitle="The query asks a question; keys that point the same way as the query get high scores; the output mixes the values of those tokens."
    >
      <div data-demo="attention-math" className="space-y-5">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-foreground/60">Three tokens:</span>
          {TOKENS.map((t, i) => (
            <span key={t.word} className="flex items-center gap-1.5 rounded-md bg-soft-strong px-2 py-0.5">
              <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: t.color }} />
              <span className="font-mono">{t.word}</span>
              <span className="text-xs text-foreground/60">token {i + 1}</span>
            </span>
          ))}
          <span className="text-foreground/60">
            The query <span className="font-semibold text-amber-300">q</span> belongs to{" "}
            <span className="font-mono">sleeps</span>: who is sleeping?
          </span>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <Plane title="Query and keys (drag the dots)" arrows={keyArrows} onMove={moveKey} />
          <Plane title="Values and the output" arrows={valueArrows} onMove={moveValue} />
        </div>

        <div className="flex flex-wrap gap-2">
          <Button onClick={reset}>Reset</Button>
          <Button primary onClick={focusToken2}>
            Make token 2 most relevant
          </Button>
        </div>

        <div className="space-y-4 rounded-lg bg-inset p-4 text-sm">
          <div>
            <div className="mb-1 font-semibold">1. Score each key: how well does it match the query?</div>
            <div className="text-foreground/60">
              Multiply matching numbers and add them (the dot product), then divide by √d. Here d = 2 numbers per
              vector, so √2 ≈ 1.41.
            </div>
            <div className="mt-1 overflow-x-auto">
              {keys.map((k, i) => (
                <div key={i} className="flex items-center gap-2 whitespace-nowrap">
                  <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: TOKENS[i].color }} />
                  <Tex>{`s_${i + 1} = \\dfrac{q \\cdot k_${i + 1}}{\\sqrt{2}} = \\dfrac{${paren(q[0])} \\times ${paren(k[0])} + ${paren(q[1])} \\times ${paren(k[1])}}{1.41} = \\mathbf{${f2(scores[i])}}`}</Tex>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-1 font-semibold">2. Softmax turns the scores into weights that add up to 1</div>
            <div className="overflow-x-auto">
              <Tex>{`a_i = \\dfrac{e^{s_i}}{e^{s_1} + e^{s_2} + e^{s_3}}`}</Tex>
            </div>
            <div className="mt-2 space-y-1.5">
              {weights.map((w, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="w-28 shrink-0">
                    <span className="font-mono">{TOKENS[i].word}</span>{" "}
                    <Tex>{`a_${i + 1}`}</Tex>
                  </span>
                  <div className="h-3 flex-1 overflow-hidden rounded-full bg-soft-strong">
                    <div className="h-full rounded-full" style={{ width: `${(w * 100).toFixed(1)}%`, background: TOKENS[i].color }} />
                  </div>
                  <span className={`w-12 text-right font-mono ${i === best ? "font-bold text-accent-2" : ""}`}>
                    {f2(w)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-1 font-semibold">3. The output is the weighted average of the values</div>
            <div className="overflow-x-auto whitespace-nowrap">
              <Tex>{`\\text{output} = ${f2(weights[0])}\\,v_1 + ${f2(weights[1])}\\,v_2 + ${f2(weights[2])}\\,v_3 = (${f2(out[0])},\\ ${f2(out[1])})`}</Tex>
            </div>
            <div className="mt-1 text-foreground/60">
              The <span className="font-semibold text-emerald-300">green arrow</span> is the output. It sits closest to
              the value of <span className="font-mono">{TOKENS[best].word}</span>, the token with the biggest weight.
            </div>
          </div>
        </div>
      </div>
    </DemoFrame>
  );
}
