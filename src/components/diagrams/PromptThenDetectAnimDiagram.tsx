"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

const NAMES = ["person", "backpack", "forklift"];
const COLORS = ["#7c5cff", "#f472b6", "#34d399"];
const THR = 0.5;

// Example embeddings with 4 readable features: person, bag, vehicle, box-like.
const TEXT = [
  [1.0, 0.1, 0.0, 0.0],
  [0.2, 1.0, 0.0, 0.0],
  [0.0, 0.0, 1.0, 0.3],
];
type Frame = { shift: number; regions: { what: string; emb: number[] }[]; forklift: boolean };
const FRAMES: Frame[] = [
  { shift: 0, forklift: false, regions: [{ what: "person", emb: [0.9, 0.3, 0, 0.1] }, { what: "backpack", emb: [0.3, 0.8, 0, 0.1] }, { what: "crate", emb: [0, 0.1, 0.2, 0.9] }] },
  { shift: 26, forklift: false, regions: [{ what: "person", emb: [0.85, 0.35, 0.05, 0.1] }, { what: "backpack", emb: [0.35, 0.75, 0, 0.15] }, { what: "crate", emb: [0.05, 0.1, 0.15, 0.9] }] },
  { shift: 52, forklift: true, regions: [{ what: "person", emb: [0.9, 0.3, 0, 0.1] }, { what: "backpack", emb: [0.3, 0.8, 0.05, 0.1] }, { what: "forklift", emb: [0, 0, 0.9, 0.4] }] },
];

const cos = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i], 0) / (Math.hypot(...a) * Math.hypot(...b));
const SCORES = FRAMES.map((f) => f.regions.map((r) => TEXT.map((t) => cos(r.emb, t))));
const BEST = SCORES.map((m) => m.map((row) => row.indexOf(Math.max(...row))));
const f2 = (x: number) => x.toFixed(2);

const positions = 80 * 80 + 40 * 40 + 20 * 20;

const describe = (k: number) =>
  FRAMES[k].regions
    .map((r, i) => {
      const b = BEST[k][i];
      const s = SCORES[k][i][b];
      return s >= THR ? `${r.what} → ${NAMES[b]} ${f2(s)}` : `${r.what}: best ${NAMES[b]} ${f2(s)}, below ${THR}`;
    })
    .join("; ");

const steps: AnimStep[] = [
  { label: `You type the vocabulary: ${NAMES.join(", ")}.`, ms: 2000 },
  { label: "The text encoder runs once and turns each name into a text embedding (example values with 4 features).", ms: 2400 },
  { label: "The embeddings are stored with the model; they can even be folded into its weights. The text encoder is no longer needed.", ms: 2600 },
  { label: "Frame 1 goes through the YOLO network, at the same cost as a normal YOLO.", ms: 2000 },
  { label: "Each candidate position gets a region embedding (3 shown, example values).", ms: 2200 },
  { label: `3 regions × 3 names = 9 cosine scores. Frame 1: ${describe(0)}.`, ms: 4200 },
  { label: `Frame 2: the person moved. Same network, same stored embeddings; the text encoder still ran only once. ${describe(1)}.`, ms: 4200 },
  { label: `Frame 3: a forklift drives in. ${describe(2)}.`, ms: 3800 },
  {
    label: `At 640 × 640 a YOLOv8 head has 80² + 40² + 20² = ${positions.toLocaleString("en-US")} positions, so 3 names give ${(positions * 3).toLocaleString("en-US")} scores per frame: one matrix product. Grounding DINO instead runs its text and fusion layers again for every image.`,
    ms: 5200,
  },
];

const BOX = { person: { x: 18, y: 26, w: 34, h: 96 }, backpack: { x: 46, y: 46, w: 18, h: 34 }, crate: { x: 130, y: 84, w: 36, h: 36 }, forklift: { x: 112, y: 64, w: 60, h: 58 } } as const;

/** YOLO-World's prompt-then-detect: the vocabulary is encoded once, then every frame only runs the detector and a few dot products. */
export function PromptThenDetectAnimDiagram() {
  return (
    <AnimatedDiagram
      phoneScroll
      title="Prompt-then-detect: encode the names once, detect in every frame"
      steps={steps}
      ariaLabel={`Animation: the names ${NAMES.join(", ")} go through a text encoder once and their embeddings are stored. Then three video frames each go through a YOLO network; each frame's region embeddings are compared with the stored text embeddings by cosine similarity, and regions scoring at least ${THR} get a box. The text encoder runs once in total.`}
      caption="Example embeddings and scores, computed by cosine similarity. A box is drawn when a region's best score is at least 0.5."
    >
      {(s) => {
        const encoded = s >= 1;
        const stored = s >= 2;
        const fi = s >= 7 ? 2 : s >= 6 ? 1 : 0;
        const inFrames = s >= 3;
        const showRegions = s >= 4;
        const showScores = s >= 5;
        const frame = FRAMES[fi];
        const frameNo = s >= 3 ? Math.min(fi + 1, 3) : 0;
        return (
          <svg viewBox="0 0 760 370" className="mx-auto h-auto w-full max-w-4xl">
            <text x={20} y={20} fontSize={14} fontWeight={700} fill="currentColor">
              Once, before the video
            </text>
            {NAMES.map((n, i) => (
              <g key={n}>
                <rect x={20} y={32 + i * 32} width={110} height={26} rx={13} fill={COLORS[i]} fillOpacity={0.2} stroke={COLORS[i]} />
                <text x={75} y={50 + i * 32} textAnchor="middle" fontSize={13} fill="currentColor">
                  {n}
                </text>
              </g>
            ))}
            <path d="M136 77 H170" stroke="currentColor" strokeWidth={2} markerEnd="url(#ptd-arrow)" />
            <g opacity={stored ? 0.3 : 1}>
              <rect x={176} y={36} width={120} height={84} rx={8} fill="#22d3ee" fillOpacity={encoded && !stored ? 0.3 : 0.12} stroke="#22d3ee" strokeWidth={2} />
              <text x={236} y={72} textAnchor="middle" fontSize={13} fill="currentColor">
                text encoder
              </text>
              <text x={236} y={90} textAnchor="middle" fontSize={12} fill="currentColor" opacity={0.75}>
                (from CLIP)
              </text>
            </g>
            <path d="M300 77 H332" stroke="currentColor" strokeWidth={2} markerEnd="url(#ptd-arrow)" opacity={encoded ? 1 : 0.25} />
            <rect x={338} y={28} width={170} height={100} rx={8} fill="currentColor" fillOpacity={stored ? 0.08 : 0} stroke="currentColor" strokeOpacity={stored ? 0.5 : 0} strokeDasharray="5 4" />
            {TEXT.map((t, i) => (
              <g key={i} opacity={encoded ? 1 : 0}>
                {t.map((v, d) => (
                  <rect key={d} x={346 + d * 26} y={38 + i * 30} width={22} height={22} rx={3} fill={COLORS[i]} fillOpacity={0.12 + 0.75 * v} stroke={COLORS[i]} />
                ))}
                <text x={454} y={54 + i * 30} fontSize={12} fill="currentColor">
                  {NAMES[i]}
                </text>
              </g>
            ))}
            <text x={518} y={60} fontSize={13} fill="currentColor" opacity={stored ? 1 : 0}>
              stored text embeddings
            </text>
            <text x={518} y={80} fontSize={13} fill="currentColor" opacity={stored ? 0.75 : 0}>
              (part of the model)
            </text>
            <text x={740} y={20} textAnchor="end" fontSize={13} fontWeight={700} fill="currentColor">
              {`text encoder runs: ${encoded ? 1 : 0}`}
            </text>

            <path d="M10 146 H750" stroke="currentColor" strokeOpacity={0.2} />
            <text x={20} y={170} fontSize={14} fontWeight={700} fill="currentColor">
              {`For every frame${frameNo ? `: frame ${frameNo}` : ""}`}
            </text>

            <g opacity={inFrames || s === 8 ? 1 : 0.35}>
              <rect x={20} y={184} width={190} height={140} rx={6} fill="currentColor" fillOpacity={0.05} stroke="currentColor" strokeOpacity={0.4} />
              <svg x={20} y={184} width={190} height={140} viewBox="0 0 190 140" overflow="hidden">
                <path d="M0 122 H190" stroke="currentColor" strokeOpacity={0.4} strokeWidth={2} />
                <g style={{ transform: `translate(${frame.shift}px, 0px)` }}>
                  <circle cx={34} cy={36} r={9} fill="#fb923c" fillOpacity={0.4} stroke="currentColor" strokeWidth={2} />
                  <path d="M26 48 H42 L44 88 H24 Z" fill="#60a5fa" fillOpacity={0.4} stroke="currentColor" strokeWidth={2} />
                  <path d="M28 88 L26 120 M40 88 L42 120" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" />
                  <rect x={46} y={48} width={16} height={30} rx={4} fill="#f472b6" fillOpacity={0.5} stroke="currentColor" strokeWidth={1.5} />
                  {showScores &&
                    (["person", "backpack"] as const).map((w, i) => {
                      const b = BOX[w];
                      const ok = SCORES[fi][i][BEST[fi][i]] >= THR;
                      return <rect key={w} x={b.x} y={b.y} width={b.w} height={b.h} fill="none" stroke={COLORS[BEST[fi][i]]} strokeWidth={2.5} opacity={ok ? 1 : 0} />;
                    })}
                </g>
                <g opacity={frame.forklift ? 0 : 1}>
                  <rect x={132} y={86} width={32} height={34} fill="#a16207" fillOpacity={0.4} stroke="currentColor" strokeWidth={2} />
                  <path d="M132 103 H164 M148 86 V120" stroke="currentColor" strokeWidth={1.2} />
                </g>
                <g opacity={frame.forklift ? 1 : 0}>
                  <path d="M116 112 V84 H142 L148 70 H156 V112 Z" fill="#fbbf24" fillOpacity={0.5} stroke="currentColor" strokeWidth={2} strokeLinejoin="round" />
                  <path d="M160 64 V116 M160 116 H176" stroke="currentColor" strokeWidth={3} />
                  <circle cx={124} cy={116} r={6} fill="currentColor" />
                  <circle cx={146} cy={116} r={6} fill="currentColor" />
                </g>
                {showScores && (
                  <rect
                    x={frame.forklift ? BOX.forklift.x : BOX.crate.x}
                    y={frame.forklift ? BOX.forklift.y : BOX.crate.y}
                    width={frame.forklift ? BOX.forklift.w : BOX.crate.w}
                    height={frame.forklift ? BOX.forklift.h : BOX.crate.h}
                    fill="none"
                    stroke={COLORS[2]}
                    strokeWidth={2.5}
                    opacity={SCORES[fi][2][BEST[fi][2]] >= THR ? 1 : 0}
                  />
                )}
              </svg>
            </g>

            <path d="M214 254 H236" stroke="currentColor" strokeWidth={2} markerEnd="url(#ptd-arrow)" opacity={inFrames ? 1 : 0.25} />
            <rect x={242} y={214} width={96} height={80} rx={8} fill="#7c5cff" fillOpacity={inFrames ? 0.25 : 0.08} stroke="#7c5cff" strokeWidth={2} />
            <text x={290} y={248} textAnchor="middle" fontSize={13} fill="currentColor">
              YOLO
            </text>
            <text x={290} y={266} textAnchor="middle" fontSize={12} fill="currentColor" opacity={0.75}>
              backbone, neck
            </text>
            <path d="M342 254 H362" stroke="currentColor" strokeWidth={2} markerEnd="url(#ptd-arrow)" opacity={showRegions ? 1 : 0.25} />

            {frame.regions.map((r, i) => (
              <g key={i} opacity={showRegions ? 1 : 0}>
                {r.emb.map((v, d) => (
                  <rect key={d} x={368 + d * 22} y={204 + i * 36} width={19} height={19} rx={3} fill="#22d3ee" fillOpacity={0.1 + 0.75 * v} stroke="#22d3ee" />
                ))}
                <text x={368} y={238 + i * 36} fontSize={11} fill="currentColor" opacity={0.8}>
                  {r.what}
                </text>
              </g>
            ))}

            <g opacity={showScores ? 1 : 0}>
              {NAMES.map((n, j) => (
                <text key={n} x={500 + j * 72 + 32} y={196} textAnchor="middle" fontSize={12} fill="currentColor">
                  {n}
                </text>
              ))}
              {SCORES[fi].map((row, i) =>
                row.map((v, j) => {
                  const win = BEST[fi][i] === j && v >= THR;
                  return (
                    <g key={`${i}-${j}`}>
                      <rect x={500 + j * 72} y={204 + i * 36} width={64} height={28} rx={4} fill={COLORS[j]} fillOpacity={win ? 0.4 : 0.08} stroke={win ? COLORS[j] : "currentColor"} strokeOpacity={win ? 1 : 0.25} strokeWidth={win ? 2 : 1} />
                      <text x={500 + j * 72 + 32} y={223 + i * 36} textAnchor="middle" fontSize={13} fontWeight={win ? 700 : 400} fill="currentColor">
                        {f2(v)}
                      </text>
                    </g>
                  );
                }),
              )}
              <text x={608} y={330} textAnchor="middle" fontSize={12} fill="currentColor" opacity={0.75}>
                {`cosine scores; box if the best is ≥ ${THR}`}
              </text>
            </g>
            <text x={380} y={356} textAnchor="middle" fontSize={13} fontWeight={700} fill="currentColor" opacity={s === 8 ? 1 : 0}>
              {`${positions.toLocaleString("en-US")} positions × 3 names = ${(positions * 3).toLocaleString("en-US")} scores per frame`}
            </text>
            <defs>
              <marker id="ptd-arrow" viewBox="0 0 10 10" refX={9} refY={5} markerWidth={7} markerHeight={7} orient="auto-start-reverse">
                <path d="M0 0L10 5L0 10z" fill="currentColor" />
              </marker>
            </defs>
          </svg>
        );
      }}
    </AnimatedDiagram>
  );
}
