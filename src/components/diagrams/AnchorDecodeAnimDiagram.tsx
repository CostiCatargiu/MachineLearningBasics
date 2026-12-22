"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

// The decoding example of lesson 17: the square 128² anchor and the offsets the RPN predicts.
const A = { x: 200, y: 150, w: 128, h: 128 };
const T = { x: 0.25, y: -0.1, w: 0.4, h: -0.2 };
const X = A.x + T.x * A.w;
const Y = A.y + T.y * A.h;
const W = A.w * Math.exp(T.w);
const H = A.h * Math.exp(T.h);
const BOX = { x1: X - W / 2, y1: Y - H / 2, x2: X + W / 2, y2: Y + H / 2 };

const r1 = (v: number) => String(Number(v.toFixed(1)));
const r2 = (v: number) => v.toFixed(2);
const m = (v: number) => String(v).replace("-", "−");

const steps: AnimStep[] = [
  { label: `The anchor: center (${A.x}, ${A.y}), ${A.w} × ${A.h} pixels. The RPN predicts the offsets (tx, ty, tw, th) = (${m(T.x)}, ${m(T.y)}, ${m(T.w)}, ${m(T.h)}).`, ms: 2800 },
  { label: `Move across by tx anchor widths: x = ${A.x} + ${T.x} × ${A.w} = ${A.x} + ${T.x * A.w} = ${r1(X)}.` },
  { label: `Move up or down by ty anchor heights: y = ${A.y} + (${m(T.y)}) × ${A.h} = ${A.y} − ${r1(-T.y * A.h)} = ${r1(Y)}.` },
  { label: `Stretch the width: w = ${A.w} × e^${T.w} = ${A.w} × ${Math.exp(T.w).toFixed(4)} ≈ ${r2(W)}, about ${Math.round((Math.exp(T.w) - 1) * 100)} % wider.`, ms: 2400 },
  { label: `Squeeze the height: h = ${A.h} × e^(${m(T.h)}) = ${A.h} × ${Math.exp(T.h).toFixed(4)} ≈ ${r2(H)}, about ${Math.round((1 - Math.exp(T.h)) * 100)} % shorter.`, ms: 2400 },
  {
    label: (
      <>
        The proposal has the corners <b className="text-foreground">({r2(BOX.x1)}, {r2(BOX.y1)})</b> and <b className="text-foreground">({r2(BOX.x2)}, {r2(BOX.y2)})</b>.
      </>
    ),
    ms: 3000,
  },
];

const VIOLET = "#7c5cff";
const AMBER = "#fbbf24";
const GREEN = "#34d399";
const MONO = { fontFamily: "var(--font-geist-mono), ui-monospace, monospace" };

// Image coordinates 120..350 × 60..220 drawn at scale 1.25.
const S = 1.25;
const px = (v: number) => 12 + (v - 120) * S;
const py = (v: number) => 30 + (v - 60) * S;

/** The anchor turning into the proposal. The box is drawn once and moved with a CSS transform. */
function Picture({ s }: { s: number }) {
  const cx = s >= 1 ? X : A.x;
  const cy = s >= 2 ? Y : A.y;
  const sw = s >= 3 ? W / A.w : 1;
  const sh = s >= 4 ? H / A.h : 1;
  const final = s >= 5;
  return (
    <g fill="currentColor" fontSize={13}>
      <rect x={px(120)} y={py(60)} width={230 * S} height={160 * S} rx={6} fill="currentColor" fillOpacity={0.03} stroke="currentColor" strokeOpacity={0.25} />
      {[150, 200, 250, 300].map((v) => (
        <g key={v} opacity={0.55} fontSize={12}>
          <line x1={px(v)} x2={px(v)} y1={py(60)} y2={py(220)} stroke="currentColor" strokeOpacity={0.12} />
          <text x={px(v)} y={py(60) - 6} textAnchor="middle">
            {v}
          </text>
        </g>
      ))}
      {[100, 150, 200].map((v) => (
        <g key={v} opacity={0.55} fontSize={12}>
          <line x1={px(120)} x2={px(350)} y1={py(v)} y2={py(v)} stroke="currentColor" strokeOpacity={0.12} />
          <text x={px(120) + 4} y={py(v) - 4}>
            {v}
          </text>
        </g>
      ))}

      <rect x={px(A.x - A.w / 2)} y={py(A.y - A.h / 2)} width={A.w * S} height={A.h * S} fill="none" stroke={AMBER} strokeWidth={2} strokeDasharray="7 5" />
      <circle cx={px(A.x)} cy={py(A.y)} r={4} fill={AMBER} />
      <text x={px(A.x - A.w / 2) + 4} y={py(A.y + A.h / 2) - 6} fontWeight={600} opacity={0.85}>
        anchor
      </text>

      <g style={{ transform: `translate(${(cx - A.x) * S}px, ${(cy - A.y) * S}px)` }}>
        <rect
          x={px(A.x - A.w / 2)}
          y={py(A.y - A.h / 2)}
          width={A.w * S}
          height={A.h * S}
          fill={final ? GREEN : VIOLET}
          fillOpacity={0.14}
          stroke={final ? GREEN : VIOLET}
          strokeWidth={3}
          vectorEffect="non-scaling-stroke"
          style={{ transformOrigin: "center", transform: `scale(${sw}, ${sh})` }}
        />
        <circle cx={px(A.x)} cy={py(A.y)} r={5} fill={final ? GREEN : VIOLET} stroke="currentColor" strokeWidth={1} />
      </g>
      <line x1={px(A.x)} y1={py(A.y)} x2={px(X)} y2={py(A.y)} stroke={VIOLET} strokeWidth={2} opacity={s === 1 ? 1 : 0} />
      <line x1={px(X)} y1={py(A.y)} x2={px(X)} y2={py(Y)} stroke={VIOLET} strokeWidth={2} opacity={s === 2 ? 1 : 0} />

      <g opacity={final ? 1 : 0} fontSize={12} fontWeight={600}>
        <circle cx={px(BOX.x1)} cy={py(BOX.y1)} r={4} fill={GREEN} />
        <text x={px(BOX.x1) + 6} y={py(BOX.y1) - 8}>
          ({r1(BOX.x1)}, {r1(BOX.y1)})
        </text>
        <circle cx={px(BOX.x2)} cy={py(BOX.y2)} r={4} fill={GREEN} />
        <text x={px(BOX.x2) - 6} y={py(BOX.y2) - 8} textAnchor="end">
          ({r1(BOX.x2)}, {r1(BOX.y2)})
        </text>
      </g>
    </g>
  );
}

const ROWS = [
  { k: "x", a: A.x, t: `+ ${T.x} · ${A.w}`, v: r1(X), at: 1 },
  { k: "y", a: A.y, t: `− ${-T.y} · ${A.h}`, v: r1(Y), at: 2 },
  { k: "w", a: A.w, t: `· e^${T.w}`, v: r2(W), at: 3 },
  { k: "h", a: A.h, t: `· e^${m(T.h)}`, v: r2(H), at: 4 },
];

/** The four decoded numbers, 230 × 170. */
function Numbers({ s }: { s: number }) {
  return (
    <g fill="currentColor" fontSize={13}>
      <g fontWeight={600} opacity={0.7} fontSize={12}>
        <text x={0} y={12}>
          anchor
        </text>
        <text x={78} y={12}>
          offset
        </text>
        <text x={226} y={12} textAnchor="end">
          box
        </text>
      </g>
      {ROWS.map((r) => {
        const y = 24 + (r.at - 1) * 32;
        const on = s >= r.at;
        const now = s === r.at;
        return (
          <g key={r.k}>
            <rect x={-6} y={y} width={238} height={27} rx={6} fill={VIOLET} fillOpacity={now ? 0.24 : on ? 0.08 : 0.03} />
            <text x={0} y={y + 18} style={MONO}>
              {r.k}ₐ = {r.a}
            </text>
            <text x={78} y={y + 18} style={MONO} opacity={on ? 1 : 0.3}>
              {r.t}
            </text>
            <text x={226} y={y + 18} textAnchor="end" fontWeight={700} style={MONO} opacity={on ? 1 : 0}>
              {r.v}
            </text>
          </g>
        );
      })}
      <text x={0} y={162} fontSize={12} opacity={0.75}>
        Shifts in anchor sizes, sizes on a log scale
      </text>
    </g>
  );
}

/** Decoding one RPN prediction: the anchor moves and stretches into a proposal. */
export function AnchorDecodeAnimDiagram() {
  return (
    <AnimatedDiagram
      size="md"
      title="Decoding the offsets: from anchor to proposal"
      steps={steps}
      ariaLabel={`Animation of the decoding example. The dashed amber anchor is centered at (200, 150) and is 128 by 128 pixels. A violet copy moves 32 pixels right to x = 232, then 12.8 pixels up to y = 137.2, then stretches to a width of ${r2(W)} and shrinks to a height of ${r2(H)}. The final green proposal has the corners (${r2(BOX.x1)}, ${r2(BOX.y1)}) and (${r2(BOX.x2)}, ${r2(BOX.y2)}).`}
      caption="The dashed amber square is the anchor; the violet box follows the decoded numbers one at a time."
    >
      {(s) => (
        <div>
          <svg viewBox="0 0 560 236" className="mx-auto hidden h-auto w-full sm:block">
            <Picture s={s} />
            <g transform="translate(318 40)">
              <Numbers s={s} />
            </g>
          </svg>
          <svg viewBox="0 0 312 420" className="mx-auto block h-auto w-full max-w-sm sm:hidden">
            <Picture s={s} />
            <g transform="translate(40 246)">
              <Numbers s={s} />
            </g>
          </svg>
        </div>
      )}
    </AnimatedDiagram>
  );
}
