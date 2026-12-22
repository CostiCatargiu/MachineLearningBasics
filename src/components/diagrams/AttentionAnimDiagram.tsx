"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

// The hand-worked example of lesson 27: token 1 attends to 3 tokens, d = 2.
const Q1 = [2, 0];
const KEYS = [
  [1, 0],
  [0, 1],
  [-1, 1],
];
const VALUES = [
  [1, 0],
  [0, 1],
  [1, 1],
];
const D = Q1.length;
const SCORES = KEYS.map((k) => Q1[0] * k[0] + Q1[1] * k[1]);
const SCALED = SCORES.map((v) => v / Math.sqrt(D));
const EXPS = SCALED.map(Math.exp);
const SUM = EXPS.reduce((a, b) => a + b, 0);
const W = EXPS.map((e) => e / SUM);
// Running weighted sum of the values: after 0, 1, 2 and 3 terms.
const PARTIAL = [0, 1, 2, 3].map((n) => VALUES.slice(0, n).reduce((acc, v, j) => [acc[0] + W[j] * v[0], acc[1] + W[j] * v[1]], [0, 0]));
const OUT = PARTIAL[3];

const f3 = (v: number) => (Math.abs(v) < 5e-4 ? "0" : v.toFixed(3).replace("-", "−"));
const int = (v: number) => String(v).replace("-", "−");
const vec = (v: number[]) => `(${v.map(int).join(", ")})`;

const steps: AnimStep[] = [
  { label: `Token 1 has the query q₁ = ${vec(Q1)}. It is compared with the key of every token, itself included.`, ms: 2200 },
  ...KEYS.map((k, j) => ({
    label: `Score with token ${j + 1}: q₁ · k${"₁₂₃"[j]} = 2 · ${int(k[0])} + 0 · ${int(k[1])} = ${int(SCORES[j])}.`,
  })),
  { label: `Divide every score by √d = √${D} ≈ ${Math.sqrt(D).toFixed(3)}: ${SCALED.map(f3).join(", ")}.` },
  { label: `Softmax, part 1: exponentiate, ${EXPS.map(f3).join(", ")}. Their sum is ${SUM.toFixed(3)}.` },
  { label: <>Softmax, part 2: divide by the sum. The weights are <b className="text-foreground">{W.map(f3).join(", ")}</b> and add up to 1.</>, ms: 2400 },
  ...VALUES.map((v, j) => ({
    label: `Add ${f3(W[j])} × v${"₁₂₃"[j]} = ${f3(W[j])} × ${vec(v)}: the output is now (${f3(PARTIAL[j + 1][0])}, ${f3(PARTIAL[j + 1][1])}).`,
    ms: 2000,
  })),
  { label: <>The new vector of token 1 is <b className="text-foreground">({f3(OUT[0])}, {f3(OUT[1])})</b>: mostly its own value, a little of token 2 and almost nothing of token 3.</>, ms: 3000 },
];

const VIOLET = "#7c5cff";
const CYAN = "#22d3ee";
const AMBER = "#fbbf24";
const GREEN = "#34d399";
const PINK = "#f472b6";
const TOKEN = [VIOLET, CYAN, PINK];
const MONO = { fontFamily: "var(--font-geist-mono), ui-monospace, monospace" };

const C = { key: 0, score: 132, scaled: 186, exp: 236, bar: 244, w: 334 };
const R0 = 62;
const RH = 40;
const BARW = 40;

/** The score table for one query, 372 × 220. */
function Table({ s }: { s: number }) {
  const show = { score: (j: number) => s >= 1 + j, scaled: s >= 4, exp: s >= 5, w: s >= 6 };
  return (
    <g fill="currentColor" fontSize={13}>
      <rect x={0} y={0} width={150} height={26} rx={6} fill={AMBER} fillOpacity={0.2} stroke={AMBER} />
      <text x={10} y={18} fontWeight={700} style={MONO}>
        q₁ = {vec(Q1)}
      </text>
      <text x={162} y={18} opacity={0.75}>
        Query of token 1
      </text>
      <g fontWeight={600} opacity={0.7} fontSize={13}>
        <text x={C.key} y={R0 - 12}>
          key
        </text>
        <text x={C.score} y={R0 - 12} textAnchor="end">
          q · k
        </text>
        <text x={C.scaled} y={R0 - 12} textAnchor="end">
          ÷ √2
        </text>
        <text x={C.exp} y={R0 - 12} textAnchor="end">
          eˣ
        </text>
        <text x={C.w} y={R0 - 12} textAnchor="end">
          weight
        </text>
      </g>
      {KEYS.map((k, j) => {
        const y = R0 + j * RH;
        const now = s === 1 + j;
        return (
          <g key={j}>
            <rect x={-4} y={y - 4} width={C.w + 8} height={RH - 6} rx={6} fill={TOKEN[j]} fillOpacity={now ? 0.22 : 0.07} />
            <text x={C.key + 4} y={y + 19} style={MONO}>
              k{"₁₂₃"[j]} = {vec(k)}
            </text>
            <text x={C.score} y={y + 19} textAnchor="end" fontWeight={now ? 700 : 400} opacity={show.score(j) ? 1 : 0}>
              {int(SCORES[j])}
            </text>
            <text x={C.scaled} y={y + 19} textAnchor="end" opacity={show.scaled ? 1 : 0}>
              {f3(SCALED[j])}
            </text>
            <text x={C.exp} y={y + 19} textAnchor="end" opacity={show.exp ? 1 : 0}>
              {f3(EXPS[j])}
            </text>
            <rect x={C.bar} y={y + 6} width={BARW} height={16} rx={3} fill="currentColor" fillOpacity={0.08} />
            <rect x={C.bar} y={y + 6} width={BARW * W[j]} height={16} rx={3} fill={TOKEN[j]} opacity={show.w ? 0.85 : 0} />
            <text x={C.w} y={y + 19} textAnchor="end" fontWeight={700} opacity={show.w ? 1 : 0}>
              {f3(W[j])}
            </text>
          </g>
        );
      })}
      <text x={C.exp} y={R0 + 3 * RH + 14} textAnchor="end" fontSize={13} opacity={show.exp ? 0.8 : 0}>
        sum {SUM.toFixed(3)}
      </text>
      <text x={C.w} y={R0 + 3 * RH + 14} textAnchor="end" fontSize={13} opacity={show.w ? 0.8 : 0}>
        sum 1
      </text>
    </g>
  );
}

function Arrow({ from, to, color, width = 2.5, opacity = 1 }: { from: number[]; to: number[]; color: string; width?: number; opacity?: number }) {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const len = Math.hypot(dx, dy);
  if (len < 0.5) return null;
  const ux = dx / len;
  const uy = dy / len;
  const h = Math.min(10, len * 0.6);
  const bx = to[0] - ux * h;
  const by = to[1] - uy * h;
  return (
    <g opacity={opacity}>
      <line x1={from[0]} y1={from[1]} x2={bx} y2={by} stroke={color} strokeWidth={width} />
      <polygon points={`${to[0]},${to[1]} ${bx - uy * h * 0.45},${by + ux * h * 0.45} ${bx + uy * h * 0.45},${by - ux * h * 0.45}`} fill={color} />
    </g>
  );
}

const PS = 150;
const P = (v: number[]) => [30 + v[0] * PS, 20 + (1.1 - v[1]) * PS];

/** The value vectors and the weighted sum, 220 × 220. */
function Plot({ s }: { s: number }) {
  const terms = Math.max(0, Math.min(3, s - 6));
  const done = s >= 7;
  return (
    <g fill="currentColor" fontSize={13}>
      <line x1={P([0, 0])[0]} x2={P([1.25, 0])[0]} y1={P([0, 0])[1]} y2={P([0, 0])[1]} stroke="currentColor" strokeOpacity={0.4} />
      <line x1={P([0, 0])[0]} x2={P([0, 0])[0]} y1={P([0, 0])[1]} y2={P([0, 1.1])[1]} stroke="currentColor" strokeOpacity={0.4} />
      {[0.5, 1].map((t) => (
        <g key={t} opacity={0.6} fontSize={13}>
          <text x={P([t, 0])[0]} y={P([t, 0])[1] + 16} textAnchor="middle">
            {t}
          </text>
          <text x={P([0, t])[0] - 6} y={P([0, t])[1] + 4} textAnchor="end">
            {t}
          </text>
        </g>
      ))}
      {VALUES.map((v, j) => (
        <g key={j}>
          <Arrow from={P([0, 0])} to={P(v)} color={TOKEN[j]} width={1.5} opacity={0.45} />
          <text x={P(v)[0] + (j === 1 ? 8 : 6)} y={P(v)[1] + (j === 0 ? -6 : 4)} fontWeight={600} opacity={0.8}>
            v{"₁₂₃"[j]}
          </text>
        </g>
      ))}
      {VALUES.map((_, j) => (
        <Arrow key={j} from={P(PARTIAL[j])} to={P(PARTIAL[j + 1])} color={TOKEN[j]} width={4} opacity={j < terms ? 1 : 0} />
      ))}
      <g opacity={done ? 1 : 0} style={{ transform: `translate(${P(PARTIAL[terms])[0] - P(OUT)[0]}px, ${P(PARTIAL[terms])[1] - P(OUT)[1]}px)` }}>
        <circle cx={P(OUT)[0]} cy={P(OUT)[1]} r={6} fill={GREEN} stroke="currentColor" strokeWidth={1.2} />
      </g>
      <g fontWeight={700} opacity={s === steps.length - 1 ? 1 : 0}>
        <text x={P(OUT)[0] + 10} y={P(OUT)[1] - 8}>output</text>
        <text x={P(OUT)[0] + 10} y={P(OUT)[1] + 8}>
          ({f3(OUT[0])}, {f3(OUT[1])})
        </text>
      </g>
      <text x={0} y={12} fontWeight={600}>
        Values and the weighted sum
      </text>
    </g>
  );
}

/** One query scoring every key, softmax turning the scores into weights, and the weighted sum of the values. */
export function AttentionAnimDiagram() {
  return (
    <AnimatedDiagram
      title="Attention for token 1, step by step"
      steps={steps}
      ariaLabel={`Animation of the hand-worked example. The query of token 1, (2, 0), is multiplied with the keys (1, 0), (0, 1) and (−1, 1), giving scores 2, 0 and −2. Divided by the square root of 2 they become 1.414, 0 and −1.414. Softmax turns them into the weights ${W.map(f3).join(", ")}, shown as bars. Then the value vectors (1, 0), (0, 1) and (1, 1) are added tip to tail, each scaled by its weight, and the output vector (${f3(OUT[0])}, ${f3(OUT[1])}) appears.`}
      caption="Each color is one token. The bar length is the attention weight, and the thick arrows add up the values, each scaled by its weight."
    >
      {(s) => (
        <div>
          <svg viewBox="0 0 632 230" className="mx-auto hidden h-auto w-full max-w-4xl sm:block">
            <g transform="translate(6 6)">
              <Table s={s} />
            </g>
            <g transform="translate(362 6)">
              <Plot s={s} />
            </g>
          </svg>
          <svg viewBox="0 0 346 470" className="mx-auto block h-auto w-full max-w-sm sm:hidden">
            <g transform="translate(6 6)">
              <Table s={s} />
            </g>
            <g transform="translate(60 240)">
              <Plot s={s} />
            </g>
          </svg>
        </div>
      )}
    </AnimatedDiagram>
  );
}
