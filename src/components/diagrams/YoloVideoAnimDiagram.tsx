"use client";

import { seeded } from "../demos/ui";
import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

// A simulated 10-frame street video: per-frame detections with scores, track ids that persist
// from frame to frame, and a latency readout. The times are example values, not measurements.

const W = 480;
const H = 300;
const FRAMES = 10;
const BUDGET = 1000 / 30;
const THR = 0.5;

type Kind = "car" | "person" | "bicycle";
type Track = { id: number; kind: Kind; w: number; h: number; pos: (f: number) => [number, number] | null };

const COLORS: Record<Kind, string> = { car: "#22d3ee", person: "#f472b6", bicycle: "#34d399" };

const TRACKS: Track[] = [
  { id: 1, kind: "car", w: 96, h: 42, pos: (f) => [12 + 34 * f, 246] },
  { id: 2, kind: "car", w: 76, h: 34, pos: (f) => [392 - 26 * f, 190] },
  { id: 3, kind: "person", w: 22, h: 56, pos: (f) => [64 + 7 * f, 52] },
  { id: 4, kind: "person", w: 20, h: 52, pos: (f) => [330 - 14 * f, 56] },
  { id: 5, kind: "bicycle", w: 44, h: 38, pos: (f) => (f >= 3 ? [6 + 30 * (f - 3), 134] : null) },
];

// Scores per frame and track; person 4 is partly hidden in frame 7 and scores below the threshold.
const SCORES: number[][] = (() => {
  const r = seeded(11);
  return Array.from({ length: FRAMES }, (_, f) => TRACKS.map((t) => (t.id === 4 && f === 6 ? 0.42 : +(0.72 + 0.24 * r()).toFixed(2))));
})();
const LATENCY: number[] = (() => {
  const r = seeded(3);
  return Array.from({ length: FRAMES }, () => +(11 + 4 * r()).toFixed(1));
})();
const AVG = LATENCY.map((_, f) => LATENCY.slice(0, f + 1).reduce((a, b) => a + b, 0) / (f + 1));
const present = (f: number) => TRACKS.filter((t) => t.pos(f) !== null);
const detected = (f: number) => TRACKS.filter((t, i) => t.pos(f) !== null && SCORES[f][i] >= THR);

const steps: AnimStep[] = Array.from({ length: FRAMES }, (_, f) => {
  const n = detected(f).length;
  const lat = LATENCY[f].toFixed(1);
  const base = `${lat} ms, ${(BUDGET - LATENCY[f]).toFixed(1)} ms to spare in the ${BUDGET.toFixed(1)} ms between frames.`;
  const text =
    f === 0
      ? `Frame 1: one pass finds ${n} objects, each with a box, a class and a score, in ${base}`
      : f === 1
        ? `Frame 2: everything moved. A tracker matches the new boxes to the old ones by IoU, so each object keeps its id. ${lat} ms.`
        : f === 3
          ? `Frame 4: a cyclist rides in from the left and gets a new id, #5. ${n} objects in ${base}`
          : f === 6
            ? `Frame 7: person #4 walks behind a hedge and scores 0.42, below the 0.5 threshold. The tracker keeps its id and predicts where it is (dashed).`
            : f === 7
              ? `Frame 8: person #4 is detected again with the same id. Without the tracker it would have been counted twice.`
              : f === FRAMES - 1
                ? `Frame 10: ${FRAMES} frames in ${(FRAMES / 30).toFixed(2)} s of video, average ${AVG[f].toFixed(1)} ms per frame: every frame processed, 30 FPS.`
                : `Frame ${f + 1}: ${n} objects, ${base}`;
  return { label: text, ms: f === 0 || f === 6 || f === FRAMES - 1 ? 2600 : 1600 };
});

function Shape({ kind, w, h }: { kind: Kind; w: number; h: number }) {
  const f = { fill: "currentColor", fillOpacity: 0.3 } as const;
  if (kind === "car")
    return (
      <g>
        <rect x={0} y={h * 0.38} width={w} height={h * 0.45} rx={7} {...f} />
        <path d={`M${w * 0.18} ${h * 0.4} L${w * 0.32} ${h * 0.05} L${w * 0.7} ${h * 0.05} L${w * 0.84} ${h * 0.4} Z`} fill="currentColor" fillOpacity={0.22} />
        <circle cx={w * 0.22} cy={h * 0.84} r={h * 0.16} fill="currentColor" fillOpacity={0.42} />
        <circle cx={w * 0.78} cy={h * 0.84} r={h * 0.16} fill="currentColor" fillOpacity={0.42} />
      </g>
    );
  if (kind === "person")
    return (
      <g>
        <circle cx={w / 2} cy={h * 0.12} r={w * 0.28} {...f} />
        <rect x={w * 0.2} y={h * 0.25} width={w * 0.6} height={h * 0.42} rx={5} {...f} />
        <rect x={w * 0.22} y={h * 0.64} width={w * 0.24} height={h * 0.36} rx={2} {...f} />
        <rect x={w * 0.54} y={h * 0.64} width={w * 0.24} height={h * 0.36} rx={2} {...f} />
      </g>
    );
  return (
    <g fill="none" stroke="currentColor" strokeOpacity={0.45} strokeWidth={3}>
      <circle cx={w * 0.2} cy={h * 0.78} r={h * 0.2} />
      <circle cx={w * 0.8} cy={h * 0.78} r={h * 0.2} />
      <path d={`M${w * 0.2} ${h * 0.78} L${w * 0.45} ${h * 0.45} L${w * 0.8} ${h * 0.78} M${w * 0.45} ${h * 0.45} L${w * 0.6} ${h * 0.1}`} />
      <circle cx={w * 0.6} cy={h * 0.08} r={4} fill="currentColor" fillOpacity={0.4} stroke="none" />
    </g>
  );
}

function Frame({ s }: { s: number }) {
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto h-auto w-full max-w-3xl">
      <rect x={0} y={0} width={W} height={H} rx={8} fill="currentColor" fillOpacity={0.04} stroke="currentColor" strokeOpacity={0.3} />
      {/* buildings, sidewalk, road */}
      {[0, 70, 150, 250, 330, 400].map((x, i) => (
        <rect key={x} x={x + 4} y={6 + (i % 3) * 6} width={62} height={20 - (i % 3) * 6} fill="currentColor" fillOpacity={0.07} />
      ))}
      <rect x={0} y={26} width={W} height={100} fill="currentColor" fillOpacity={0.03} />
      <rect x={0} y={126} width={W} height={H - 126} fill="currentColor" fillOpacity={0.07} />
      <path d={`M0 128 H${W}`} stroke="currentColor" strokeOpacity={0.25} strokeWidth={2} />
      <path d={`M0 234 H${W}`} stroke="currentColor" strokeOpacity={0.3} strokeWidth={2} strokeDasharray="18 12" />
      {/* trails of past centers */}
      {TRACKS.map((t) =>
        Array.from({ length: s }, (_, f) => {
          const p = t.pos(f);
          return p ? <circle key={`${t.id}-${f}`} cx={p[0] + t.w / 2} cy={p[1] + t.h / 2} r={2.2} fill={COLORS[t.kind]} opacity={0.25 + (0.5 * f) / FRAMES} /> : null;
        }),
      )}
      {TRACKS.map((t) => {
        const p = t.pos(s) ?? t.pos(3) ?? [0, 0];
        return (
          <g key={t.id} style={{ transform: `translate(${p[0]}px, ${p[1]}px)` }} opacity={t.pos(s) !== null ? 1 : 0}>
            <Shape kind={t.kind} w={t.w} h={t.h} />
          </g>
        );
      })}
      {/* a hedge that person #4 walks behind */}
      <rect x={244} y={76} width={24} height={38} rx={10} fill="#34d399" fillOpacity={0.55} />
      {TRACKS.map((t, i) => {
        const p = t.pos(s) ?? t.pos(3) ?? [0, 0];
        const visible = t.pos(s) !== null;
        const score = SCORES[s][i];
        const hit = score >= THR;
        const labelRight = p[0] + t.w > W - 70;
        const label = `#${t.id} ${t.kind === "bicycle" ? "bike" : t.kind} ${hit ? score.toFixed(2) : "tracked"}`;
        const lw = 8 + 7 * label.length;
        return (
          <g key={t.id} style={{ transform: `translate(${p[0]}px, ${p[1]}px)` }} opacity={visible ? 1 : 0}>
            <rect x={-3} y={-3} width={t.w + 6} height={t.h + 6} fill="none" stroke={COLORS[t.kind]} strokeWidth={2.5} strokeDasharray={hit ? undefined : "5 4"} />
            <rect x={labelRight ? t.w + 3 - lw : -3} y={-22} width={lw} height={19} rx={3} fill={COLORS[t.kind]} fillOpacity={0.25} />
            <text x={labelRight ? t.w - 1 : 1} y={-8} textAnchor={labelRight ? "end" : "start"} fontSize={13} fontWeight={700} fill="currentColor">
              {label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function YoloVideoAnimDiagram() {
  return (
    <AnimatedDiagram
      title="Ten frames of a street video, one detection pass each"
      steps={steps}
      size="md"
      ariaLabel="A simulated street video of ten frames. In every frame a detector draws boxes with a class and a score around two cars, two people and a cyclist, and a tracker keeps an id for each object, also when a person is briefly hidden. A readout shows the latency of each frame against the 33.3 ms budget of a 30 FPS camera."
      caption="A simulated video. The scores and times are example values for a small model on a GPU, not measurements."
    >
      {(s) => (
        <div>
          <Frame s={s} />
          <div className="mx-auto mt-3 grid max-w-3xl grid-cols-2 gap-2 text-center text-xs sm:grid-cols-4 sm:text-sm" data-readout>
            <div className="rounded-lg bg-soft px-2 py-1.5">
              <div className="text-foreground/60">frame</div>
              <div className="font-mono">
                {s + 1} / {FRAMES}
              </div>
            </div>
            <div className="rounded-lg bg-soft px-2 py-1.5">
              <div className="text-foreground/60">objects</div>
              <div className="font-mono">
                {detected(s).length} found, {present(s).length} tracked
              </div>
            </div>
            <div className="rounded-lg bg-soft px-2 py-1.5">
              <div className="text-foreground/60">latency</div>
              <div className="font-mono">
                {LATENCY[s].toFixed(1)} ms (avg {AVG[s].toFixed(1)})
              </div>
            </div>
            <div className="rounded-lg bg-soft px-2 py-1.5">
              <div className="text-foreground/60">throughput</div>
              <div className="font-mono">30 FPS, no drops</div>
            </div>
          </div>
          <div className="mx-auto mt-2 h-1.5 max-w-3xl overflow-hidden rounded-full bg-foreground/10">
            <div className="h-full rounded-full bg-emerald-400" style={{ width: `${(LATENCY[s] / BUDGET) * 100}%` }} />
          </div>
          <p className="mx-auto mt-1 max-w-3xl text-xs text-foreground/60">Green bar: the latency of this frame as a share of the {BUDGET.toFixed(1)} ms between frames.</p>
        </div>
      )}
    </AnimatedDiagram>
  );
}
