"use client";

import type { ReactNode } from "react";
import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";
import { HEAD1, TOKENS, X, X_MONEY, num, runHead, vec, type Mat } from "./attnRiverBank";

// Attention from embeddings to outputs for "the river bank", one head, d = 2. The last step swaps "river" for "money".
const R = runHead(X, HEAD1);
const M = runHead(X_MONEY, HEAD1);
const B = 2; // row of "bank"
const expSum = R.exps[B].reduce((a, b) => a + b, 0);

const steps: AnimStep[] = [
  { label: <>Each token starts as an embedding of 3 example numbers: water, money and grammar. &quot;bank&quot; is (0.5, 0.5, 0), half river bank, half money bank.</>, ms: 3200 },
  { label: <>Queries: Q = X W<sub>Q</sub>. &quot;river&quot; and &quot;bank&quot; get the query (2, 2), which asks for water or money words; &quot;the&quot; gets (0, 0) and asks for nothing.</>, ms: 3000 },
  { label: <>Keys: K = X W<sub>K</sub> copies the water and money numbers. &quot;river&quot; has the key (1, 0), &quot;bank&quot; (0.5, 0.5), &quot;the&quot; (0, 0).</>, ms: 2800 },
  { label: <>Values: V = X W<sub>V</sub>. In this head the values equal the keys: what a token passes on is its water and money content.</>, ms: 2600 },
  { label: <>Scores: every query times every key. Row &quot;bank&quot;: (2, 2) · (0, 0) = 0, (2, 2) · (1, 0) = <b className="text-foreground">2</b>, (2, 2) · (0.5, 0.5) = <b className="text-foreground">2</b>.</>, ms: 3000 },
  { label: <>Scale: divide by √d = √2 ≈ 1.414. Row &quot;bank&quot; becomes 0, 1.414, 1.414.</> },
  { label: <>Softmax, part 1: e⁰ = 1 and e^1.414 ≈ 4.113. Row &quot;bank&quot; adds up to {num(expSum)}.</> },
  { label: <>Softmax, part 2: divide by {num(expSum)}. &quot;bank&quot; gives <b className="text-foreground">{R.W[B].map((w) => num(w)).join(", ")}</b> to the, river and bank. Every row adds up to 1.</>, ms: 3000 },
  { label: <>Output = weights × V. For &quot;bank&quot;: 0.108 · (0, 0) + 0.446 · (1, 0) + 0.446 · (0.5, 0.5) = <b className="text-foreground">{vec(R.O[B])}</b>: now more water than money.</>, ms: 3600 },
  { label: <>Swap &quot;river&quot; for &quot;money&quot;: the same &quot;bank&quot; embedding comes out as <b className="text-foreground">{vec(M.O[B])}</b>, more money than water. The context changed the vector.</>, ms: 3600 },
];

const VIOLET = "#7c5cff";
const CYAN = "#22d3ee";
const PINK = "#f472b6";
const AMBER = "#fbbf24";
const GREEN = "#34d399";
const CW = 44;
const CH = 26;

function Grid({ x, y, data, color, show, hiRow, title, cols }: { x: number; y: number; data: Mat; color: string; show: boolean; hiRow?: number; title: ReactNode; cols?: string[] }) {
  return (
    <g opacity={show ? 1 : 0.25}>
      <text x={x + (data[0].length * CW) / 2} y={y - (cols ? 24 : 8)} textAnchor="middle" fontSize={13} fontWeight={700} fill="currentColor">
        {title}
      </text>
      {cols?.map((c, j) => (
        <text key={c} x={x + j * CW + CW / 2} y={y - 6} textAnchor="middle" fontSize={11} fill="currentColor" opacity={0.65}>
          {c}
        </text>
      ))}
      {data.map((row, i) =>
        row.map((v, j) => (
          <g key={`${i}-${j}`}>
            <rect x={x + j * CW} y={y + i * CH} width={CW} height={CH} fill={color} fillOpacity={hiRow === i ? 0.32 : 0.1} stroke="currentColor" strokeOpacity={0.25} />
            <text x={x + j * CW + CW / 2} y={y + i * CH + CH / 2 + 4.5} textAnchor="middle" fontSize={12.5} fill="currentColor" fontWeight={hiRow === i ? 700 : 400}>
              {num(v)}
            </text>
          </g>
        )),
      )}
    </g>
  );
}

// A subscript inside SVG text; the next text element starts at its own baseline, so no shift back is needed.
const Sub = ({ children }: { children: ReactNode }) => (
  <tspan dy={4} fontSize={10}>
    {children}
  </tspan>
);

function RowLabels({ x, y, tokens, hiRow }: { x: number; y: number; tokens: string[]; hiRow?: number }) {
  return (
    <g fontSize={13} fill="currentColor" textAnchor="end">
      {tokens.map((t, i) => (
        <text key={i} x={x - 6} y={y + i * CH + CH / 2 + 4.5} fontWeight={hiRow === i ? 700 : 400} opacity={hiRow === i ? 1 : 0.75}>
          {t}
        </text>
      ))}
    </g>
  );
}

function Picture({ s, phone }: { s: number; phone: boolean }) {
  const money = s === 9;
  const D = money ? M : R;
  const tokens = money ? ["the", "money", "bank"] : TOKENS;
  const x = money ? X_MONEY : X;
  const stage = Math.min(Math.max(s - 4, 0), 3);
  const scoreData = [D.S, D.scaled, D.exps, D.W][stage];
  const scoreTitle = ["Scores Q Kᵀ", "Scores ÷ √2", "eˣ of each score", "Weights (softmax)"][stage];
  const hi = s >= 4 ? B : undefined;
  const pos = phone
    ? { X: [64, 40], Q: [64, 170], K: [176, 170], V: [288, 170], S: [64, 290], O: [240, 290] }
    : { X: [64, 50], Q: [300, 50], K: [420, 50], V: [540, 50], S: [64, 200], O: [300, 200] };
  const keyCols = tokens.map((t) => t);
  return (
    <g>
      <RowLabels x={pos.X[0]} y={pos.X[1]} tokens={tokens} hiRow={hi} />
      <Grid x={pos.X[0]} y={pos.X[1]} data={x} color={VIOLET} show title="Embeddings X" cols={["water", "money", "grammar"]} />
      <Grid x={pos.Q[0]} y={pos.Q[1]} data={D.Q} color={AMBER} show={s >= 1} hiRow={hi} title={<>Q = X W<Sub>Q</Sub></>} />
      <Grid x={pos.K[0]} y={pos.K[1]} data={D.K} color={CYAN} show={s >= 2} title={<>K = X W<Sub>K</Sub></>} />
      <Grid x={pos.V[0]} y={pos.V[1]} data={D.V} color={GREEN} show={s >= 3} title={<>V = X W<Sub>V</Sub></>} />
      <RowLabels x={pos.S[0]} y={pos.S[1]} tokens={tokens} hiRow={hi} />
      <Grid x={pos.S[0]} y={pos.S[1]} data={scoreData} color={PINK} show={s >= 4} hiRow={hi} title={scoreTitle} cols={keyCols} />
      <Grid x={pos.O[0]} y={pos.O[1]} data={D.O} color={VIOLET} show={s >= 8} hiRow={hi} title="Output = weights × V" cols={["water", "money"]} />
      {!phone && (
        <g fontSize={13} fill="currentColor" opacity={s >= 4 ? 0.85 : 0}>
          <text x={430} y={214} fontWeight={700}>{`Row "bank", d = ${D.d}`}</text>
          <text x={430} y={238}>{`scores ${D.S[B].map((v) => num(v)).join(", ")}`}</text>
          <text x={430} y={258} opacity={s >= 5 ? 1 : 0}>{`÷ √2: ${D.scaled[B].map((v) => num(v)).join(", ")}`}</text>
          <text x={430} y={278} opacity={s >= 7 ? 1 : 0}>{`weights ${D.W[B].map((v) => num(v)).join(", ")}`}</text>
          <text x={430} y={298} opacity={s >= 8 ? 1 : 0} fontWeight={700}>{`output ${vec(D.O[B])}`}</text>
        </g>
      )}
    </g>
  );
}

/** Attention from embeddings to outputs for "the river bank", with every number, then the same with "money". */
export function RiverBankAnimDiagram() {
  return (
    <AnimatedDiagram
      title="One head on a 3-word sentence"
      steps={steps}
      ariaLabel={`Animation: the sentence the river bank, with example embeddings of 3 numbers. Queries, keys and values are computed with three small matrices. The 3 by 3 scores are divided by the square root of 2 and turned into weights by softmax. For bank the weights are ${R.W[B].map((w) => num(w)).join(", ")}, and its output is ${vec(R.O[B])}, more water than money. With money instead of river, the same bank becomes ${vec(M.O[B])}.`}
      caption="Example values, chosen so that each number can be read. In a trained model, X and the three matrices are learned and have hundreds of columns."
    >
      {(s) => (
        <div>
          <svg viewBox="0 0 680 312" className="mx-auto hidden h-auto w-full max-w-4xl sm:block">
            <Picture s={s} phone={false} />
          </svg>
          <svg viewBox="0 0 390 384" className="mx-auto block h-auto w-full max-w-sm sm:hidden">
            <Picture s={s} phone />
          </svg>
        </div>
      )}
    </AnimatedDiagram>
  );
}
