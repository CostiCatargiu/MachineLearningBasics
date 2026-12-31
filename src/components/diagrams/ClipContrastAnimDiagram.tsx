"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";
import { ToyIconGroup } from "../demos/ovd23/icons";

const IMGS = ["cat", "dog", "car", "apple"];
const CAPS = ["a cat asleep", "a dog running", "a red car", "an apple"];
const TAU = 0.1;

// Example similarity matrices: before training and after training. Rows are images, columns captions.
const START = [
  [0.21, 0.34, 0.12, 0.27],
  [0.3, 0.18, 0.25, 0.15],
  [0.11, 0.28, 0.24, 0.32],
  [0.26, 0.14, 0.31, 0.2],
];
const END = [
  [0.92, 0.38, 0.05, 0.08],
  [0.36, 0.9, 0.1, 0.04],
  [0.04, 0.09, 0.93, 0.12],
  [0.07, 0.03, 0.11, 0.91],
];
const ALPHAS = [0, 0.25, 0.5, 0.75, 1];
const N = 4;

const mix = (a: number) => START.map((row, i) => row.map((s, j) => s + (END[i][j] - s) * a));
const softmax = (z: number[]) => {
  const m = Math.max(...z);
  const e = z.map((x) => Math.exp(x - m));
  const t = e.reduce((p, q) => p + q, 0);
  return e.map((x) => x / t);
};
const rowProbs = (S: number[][], i: number) => softmax(S[i].map((s) => s / TAU));
const colProbs = (S: number[][], j: number) => softmax(S.map((r) => r[j] / TAU));
const loss = (S: number[][]) => {
  let rows = 0;
  let cols = 0;
  for (let i = 0; i < N; i++) {
    rows -= Math.log(rowProbs(S, i)[i]);
    cols -= Math.log(colProbs(S, i)[i]);
  }
  return (rows / N + cols / N) / 2;
};
const diagMean = (S: number[][]) => S.reduce((a, r, i) => a + r[i], 0) / N;
const offMean = (S: number[][]) => (S.flat().reduce((a, b) => a + b, 0) - diagMean(S) * N) / (N * N - N);

const STATES = ALPHAS.map((a) => {
  const S = mix(a);
  return { S, loss: loss(S), diag: diagMean(S), off: offMean(S) };
});
const FINAL = STATES[STATES.length - 1];
const pRow = rowProbs(FINAL.S, 0);
const pCol = colProbs(FINAL.S, 1);
const f2 = (x: number) => x.toFixed(2);
const f3 = (x: number) => x.toFixed(3);

const steps: AnimStep[] = [
  { label: "A batch of 4 image and caption pairs. Image 1 belongs to caption 1, image 2 to caption 2, and so on.", ms: 2400 },
  ...STATES.map((st, k) => ({
    label:
      k === 0
        ? `Both encoders turn them into vectors, and every image is compared with every caption: 16 cosine similarities. Before training they are random-looking: diagonal average ${f2(st.diag)}, others ${f2(st.off)}, loss ${f3(st.loss)}.`
        : `Training, stage ${k}: the correct pairs (diagonal) are pulled up and the 12 wrong pairs pushed down. Diagonal ${f2(st.diag)}, others ${f2(st.off)}, loss ${f3(st.loss)}.`,
    ms: k === 0 ? 3200 : 2400,
  })),
  { label: `Each row is a classification: which caption fits image 1? With τ = ${TAU}, softmax gives the right caption ${f3(pRow[0])}. The dog caption comes second with ${f3(pRow[1])}: cats and dogs look alike.`, ms: 3400 },
  { label: `Each column is one too: which image fits "${CAPS[1]}"? The dog image gets ${f3(pCol[1])}. The loss averages the cross-entropy of all rows and all columns.`, ms: 3400 },
];

const VIOLET = "#7c5cff";
const GREEN = "#34d399";
const CYAN = "#22d3ee";
const GX = 132;
const GY = 86;
const CW = 96;
const CH = 54;
// Loss chart
const LX = 560;
const LY = 70;
const LW = 180;
const LH = 180;
const MAXL = Math.ceil(STATES[0].loss * 2) / 2;

/** CLIP's contrastive training on a batch of 4 pairs: the 4 x 4 similarity grid, the diagonal pulled up and the loss going down. */
export function ClipContrastAnimDiagram() {
  return (
    <AnimatedDiagram
      phoneScroll
      title="CLIP's contrastive training on one batch"
      steps={steps}
      ariaLabel={`Animation: four images (cat, dog, car, apple) and their four captions. The 4 by 4 grid of cosine similarities fills, then over training the diagonal rises from ${f2(STATES[0].diag)} to ${f2(FINAL.diag)} while the other cells fall from ${f2(STATES[0].off)} to ${f2(FINAL.off)}. The loss drops from ${f3(STATES[0].loss)} to ${f3(FINAL.loss)}.`}
      caption="Example similarity values. Green outline: a correct pair. The loss uses temperature τ = 0.1."
    >
      {(s) => {
        const stage = s === 0 ? -1 : Math.min(s - 1, STATES.length - 1);
        const S = stage >= 0 ? STATES[stage].S : null;
        const hiRow = s === STATES.length + 1 ? 0 : -1;
        const hiCol = s === STATES.length + 2 ? 1 : -1;
        return (
          <svg viewBox="0 0 760 330" className="mx-auto h-auto w-full max-w-4xl">
            {CAPS.map((c, j) => (
              <g key={c}>
                <rect x={GX + j * CW + 3} y={GY - 44} width={CW - 6} height={34} rx={6} fill={CYAN} fillOpacity={hiCol === j ? 0.35 : 0.14} stroke={CYAN} />
                <text x={GX + j * CW + CW / 2} y={GY - 22} textAnchor="middle" fontSize={13} fill="currentColor">
                  {c}
                </text>
              </g>
            ))}
            <text x={GX + 2 * CW} y={20} textAnchor="middle" fontSize={13} fill="currentColor" opacity={0.7}>
              text encoder: one vector per caption
            </text>
            <text x={20} y={GY + 4 * CH + 20} fontSize={13} fill="currentColor" opacity={0.7}>
              image encoder
            </text>
            {IMGS.map((id, i) => (
              <g key={id}>
                <rect x={60} y={GY + i * CH + 3} width={60} height={CH - 6} rx={6} fill="currentColor" fillOpacity={hiRow === i ? 0.15 : 0.05} stroke="currentColor" strokeOpacity={0.3} />
                <ToyIconGroup id={id} x={68} y={GY + i * CH + 5} size={44} />
                <text x={36} y={GY + i * CH + 32} textAnchor="middle" fontSize={13} fill="currentColor" opacity={0.7}>
                  {`#${i + 1}`}
                </text>
              </g>
            ))}
            {IMGS.map((_, i) =>
              CAPS.map((__, j) => {
                const v = S ? S[i][j] : 0;
                const diag = i === j;
                const dim = (hiRow >= 0 && i !== hiRow) || (hiCol >= 0 && j !== hiCol);
                return (
                  <g key={`${i}-${j}`} opacity={dim ? 0.35 : 1}>
                    <rect
                      x={GX + j * CW + 3}
                      y={GY + i * CH + 3}
                      width={CW - 6}
                      height={CH - 6}
                      rx={6}
                      fill={VIOLET}
                      fillOpacity={S ? 0.05 + 0.75 * v : 0.03}
                      stroke={diag && S ? GREEN : "currentColor"}
                      strokeOpacity={diag && S ? 1 : 0.2}
                      strokeWidth={diag && S ? 2.5 : 1}
                    />
                    <text x={GX + j * CW + CW / 2} y={GY + i * CH + 32} textAnchor="middle" fontSize={15} fontWeight={diag ? 700 : 400} fill="currentColor" opacity={S ? 1 : 0}>
                      {f2(v)}
                    </text>
                  </g>
                );
              }),
            )}

            <text x={LX + LW / 2} y={LY - 14} textAnchor="middle" fontSize={13} fill="currentColor" opacity={0.8}>
              loss
            </text>
            <path d={`M${LX} ${LY} V${LY + LH} H${LX + LW}`} stroke="currentColor" strokeOpacity={0.5} fill="none" />
            {[0, MAXL / 2, MAXL].map((t) => (
              <text key={t} x={LX - 6} y={Math.round(LY + LH - (t / MAXL) * LH) + 4} textAnchor="end" fontSize={12} fill="currentColor" opacity={0.7}>
                {t.toFixed(1)}
              </text>
            ))}
            <text x={LX + LW / 2} y={LY + LH + 20} textAnchor="middle" fontSize={12} fill="currentColor" opacity={0.7}>
              training →
            </text>
            {STATES.map((st, k) => {
              const x = Math.round(LX + 10 + (k * (LW - 20)) / (STATES.length - 1));
              const y = Math.round(LY + LH - (st.loss / MAXL) * LH);
              const shown = stage >= k;
              const prev = k > 0 ? { x: Math.round(LX + 10 + ((k - 1) * (LW - 20)) / (STATES.length - 1)), y: Math.round(LY + LH - (STATES[k - 1].loss / MAXL) * LH) } : null;
              return (
                <g key={k} opacity={shown ? 1 : 0}>
                  {prev && <path d={`M${prev.x} ${prev.y} L${x} ${y}`} stroke={GREEN} strokeWidth={2} />}
                  <circle cx={x} cy={y} r={stage === k ? 6 : 4} fill={GREEN} />
                </g>
              );
            })}
            <text x={LX + LW / 2} y={LY + LH + 44} textAnchor="middle" fontSize={14} fontWeight={700} fill="currentColor" opacity={stage >= 0 ? 1 : 0}>
              {stage >= 0 ? `L = ${f3(STATES[stage].loss)}` : ""}
            </text>
          </svg>
        );
      }}
    </AnimatedDiagram>
  );
}
