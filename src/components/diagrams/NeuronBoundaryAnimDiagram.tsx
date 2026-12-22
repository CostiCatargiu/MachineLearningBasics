"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

// Lesson 6: the boundary w₁x₁ + w₂x₂ + b = 0 of one neuron, for several weights and biases.
type Setting = { w: [number, number]; b: number; z: string };
const settings: Setting[] = [
  { w: [1, 1], b: -4, z: "z = x₁ + x₂ − 4" },
  { w: [1, 1], b: -2, z: "z = x₁ + x₂ − 2" },
  { w: [1, 1], b: -6, z: "z = x₁ + x₂ − 6" },
  { w: [2, 2], b: -8, z: "z = 2x₁ + 2x₂ − 8" },
  { w: [1, 0], b: -3, z: "z = x₁ − 3" },
  { w: [0, 1], b: -2, z: "z = x₂ − 2" },
  { w: [-1, -1], b: 4, z: "z = −x₁ − x₂ + 4" },
];

const LN9 = Math.log(9);
const r2 = (v: number) => Math.round(v * 100) / 100;
const fmt = (v: number) => {
  const s = String(r2(v));
  return s === "-0" ? "0" : s.replace("-", "\u2212");
};
const norm = (w: [number, number]) => Math.hypot(w[0], w[1]);
const dist = (s: Setting) => Math.abs(s.b) / norm(s.w);
const band = (s: Setting) => (2 * LN9) / norm(s.w);

const [s0, s1, s2, s3] = settings;
const steps: AnimStep[] = [
  { label: `w = (1, 1), b = −4: the boundary is the line x₁ + x₂ = 4, where z = 0. The arrow w points to the side where z is positive, class 1.`, ms: 3000 },
  { label: `Raise b to −2: the line keeps its direction and moves closer to the origin, to distance |b| / |w| = 2 / ${fmt(norm(s1.w))} = ${fmt(dist(s1))}.`, ms: 2800 },
  { label: `Lower b to −6: the line moves out to distance 6 / ${fmt(norm(s2.w))} = ${fmt(dist(s2))}. The bias only shifts the line.`, ms: 2800 },
  { label: `Double both: w = (2, 2), b = −8. Same line, but z changes twice as fast, so the grey band where σ is between 0.1 and 0.9 shrinks from ${fmt(band(s0))} to ${fmt(band(s3))} wide.`, ms: 3400 },
  { label: `w = (1, 0), b = −3: x₂ no longer counts, so the line stands upright at x₁ = 3. The weights set the direction.`, ms: 2800 },
  { label: `w = (0, 1), b = −2: only x₂ counts, and the line lies flat at x₂ = 2.`, ms: 2600 },
  { label: `Flip every sign: w = (−1, −1), b = 4. The line is x₁ + x₂ = 4 again, but w points the other way, so the two classes swap sides.`, ms: 3200 },
];

const CYAN = "#22d3ee";
const VIOLET = "#7c5cff";
const AMBER = "#fbbf24";

// Plot: x₁ and x₂ from −1 to 7, 36 px per unit.
const U = 36;
const P = { left: 24, top: 14, size: 8 * U };
const px = (x: number) => r2(P.left + (x + 1) * U);
const py = (y: number) => r2(P.top + P.size - (y + 1) * U);
const L = 420;
const BAND_H = 50;

function geometry(s: Setting) {
  const n = norm(s.w);
  const k = -s.b / (n * n);
  const c = { x: px(s.w[0] * k), y: py(s.w[1] * k) };
  const theta = r2((Math.atan2(s.w[0], s.w[1]) * 180) / Math.PI);
  const ux = s.w[0] / n;
  const uy = -s.w[1] / n;
  const label = { x: r2(c.x + ux * 62), y: r2(c.y + uy * 62) };
  return { c, theta, label, bandScale: r2((band(s) * U) / 2 / BAND_H) };
}

/** The boundary of one neuron moves with the bias and turns with the weights; scaling both keeps the line but sharpens the sigmoid. */
export function NeuronBoundaryAnimDiagram() {
  return (
    <AnimatedDiagram
      title="What the weights and the bias do to the line"
      size="md"
      steps={steps}
      ariaLabel="Animation of the decision boundary of a neuron with two inputs on a grid from −1 to 7. With w = (1, 1) and b = −4 the line is x₁ + x₂ = 4. Changing b to −2 and −6 moves the line in parallel. Doubling w and b keeps the line but narrows the band where the output is between 0.1 and 0.9. w = (1, 0) makes the line vertical at x₁ = 3, w = (0, 1) horizontal at x₂ = 2. Flipping all signs keeps the line and swaps the class sides."
      caption="Cyan: class 1, where z is above 0. Violet: class 0. The arrow is the weight vector w; it is always at right angles to the line."
    >
      {(step) => {
        const s = settings[step];
        const g = geometry(s);
        const tf = { transform: `translate(${g.c.x}px, ${g.c.y}px) rotate(${g.theta}deg)`, transformOrigin: "center" };
        return (
          <div className="mx-auto flex max-w-2xl flex-col items-center gap-4 sm:flex-row sm:items-start">
          <svg viewBox="0 0 322 330" className="h-auto w-full max-w-[22rem] shrink-0">
            <defs>
              <clipPath id="nb-clip">
                <rect x={P.left} y={P.top} width={P.size} height={P.size} />
              </clipPath>
              <marker id="nb-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M0 0 L10 5 L0 10 z" fill={AMBER} />
              </marker>
            </defs>

            <g clipPath="url(#nb-clip)">
              <g style={tf}>
                <rect x={-L} y={-L} width={2 * L} height={L} fill={CYAN} fillOpacity={0.2} />
                <rect x={-L} y={0} width={2 * L} height={L} fill={VIOLET} fillOpacity={0.14} />
                <rect x={-L} y={-BAND_H} width={2 * L} height={2 * BAND_H} fill="currentColor" fillOpacity={0.1} style={{ transform: `scale(1, ${g.bandScale})`, transformOrigin: "center" }} />
                <line x1={-L} x2={L} y1={0} y2={0} stroke="currentColor" strokeWidth={2.5} strokeDasharray="7 5" />
                <line x1={0} x2={0} y1={0} y2={-52} stroke={AMBER} strokeWidth={3} markerEnd="url(#nb-arrow)" />
              </g>
            </g>

            {/* grid and axes */}
            <g stroke="currentColor" strokeOpacity={0.12}>
              {Array.from({ length: 9 }, (_, i) => i - 1).map((v) => (
                <g key={v}>
                  <line x1={px(v)} x2={px(v)} y1={P.top} y2={P.top + P.size} />
                  <line x1={P.left} x2={P.left + P.size} y1={py(v)} y2={py(v)} />
                </g>
              ))}
            </g>
            <line x1={px(0)} x2={px(0)} y1={P.top} y2={P.top + P.size} stroke="currentColor" strokeOpacity={0.5} />
            <line x1={P.left} x2={P.left + P.size} y1={py(0)} y2={py(0)} stroke="currentColor" strokeOpacity={0.5} />
            <rect x={P.left} y={P.top} width={P.size} height={P.size} fill="none" stroke="currentColor" strokeOpacity={0.4} />
            <g fontSize={12} fill="currentColor" opacity={0.7} textAnchor="middle">
              {[0, 2, 4, 6].map((v) => (
                <g key={v}>
                  <text x={px(v)} y={P.top + P.size + 15}>{v}</text>
                  <text x={P.left - 9} y={py(v) + 4}>{v}</text>
                </g>
              ))}
            </g>
            <text x={P.left + P.size - 4} y={P.top + P.size + 15} fontSize={13} fill="currentColor" textAnchor="end" fontStyle="italic">
              x₁
            </text>
            <text x={px(0) + 6} y={P.top + 14} fontSize={13} fill="currentColor" fontStyle="italic">
              x₂
            </text>
            <circle cx={0} cy={0} r={5} fill={AMBER} style={{ transform: `translate(${g.c.x}px, ${g.c.y}px)` }} />
            <text x={0} y={0} fontSize={15} fontWeight={700} fill="currentColor" textAnchor="middle" style={{ transform: `translate(${g.label.x}px, ${g.label.y + 5}px)` }}>
              w
            </text>

          </svg>
          <div className="grid w-full grid-cols-2 gap-x-4 gap-y-2 text-sm sm:w-auto sm:grid-cols-1 sm:pt-4">
            <div>
              <div className="text-base font-bold">{`w = (${s.w.map(fmt).join(", ")})`}</div>
              <div className="text-base font-bold">{`b = ${fmt(s.b)}`}</div>
              <div className="mt-1">{s.z}</div>
            </div>
            <div>
              <div className="text-foreground/70">Distance from the origin, |b| / |w|</div>
              <div className="font-bold">{fmt(dist(s))}</div>
            </div>
            <div>
              <div className="text-foreground/70">Width of the grey band, where σ(z) is 0.1 to 0.9</div>
              <div className="font-bold">{fmt(band(s))}</div>
            </div>
            <div className="flex flex-col gap-1">
              <span className="flex items-center gap-2">
                <span className="inline-block h-3.5 w-3.5 rounded-sm border" style={{ background: "rgba(34, 211, 238, 0.4)", borderColor: CYAN }} />
                class 1, z above 0
              </span>
              <span className="flex items-center gap-2">
                <span className="inline-block h-3.5 w-3.5 rounded-sm border" style={{ background: "rgba(124, 92, 255, 0.35)", borderColor: VIOLET }} />
                class 0, z below 0
              </span>
            </div>
          </div>
          </div>
        );
      }}
    </AnimatedDiagram>
  );
}
