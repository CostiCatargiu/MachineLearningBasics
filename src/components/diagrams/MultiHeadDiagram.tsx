import { DiagramFrame } from "../content/Layout";
import { HEAD1, HEAD2, TOKENS, X, num, runHead, vec } from "./attnRiverBank";

// Two heads on "the river bank", seen from the token "bank": different weights, different outputs, joined.
const B = 2;
const heads = [
  { name: "Head 1: meaning", note: "looks for water and money words", r: runHead(X, HEAD1), color: "#22d3ee" },
  { name: "Head 2: grammar", note: "looks for the article", r: runHead(X, HEAD2), color: "#f472b6" },
];
const joined = heads.flatMap((h) => h.r.O[B]);
const VIOLET = "#7c5cff";

const ARIA = `Two attention heads for the token bank in the river bank. Head 1 looks for water and money words and gives the weights ${heads[0].r.W[B].map((w) => num(w)).join(", ")} to the, river and bank; its output is ${vec(heads[0].r.O[B])}. Head 2 looks for the article and gives the weights ${heads[1].r.W[B].map((w) => num(w)).join(", ")}; its output is ${vec(heads[1].r.O[B])}. The two outputs are joined into 4 numbers, ${vec(joined)}, and a learned output matrix maps them back to the model's width.`;

export function MultiHeadDiagram() {
  const barX = 300;
  const barW = 110;
  const joinX = 622;
  return (
    <DiagramFrame caption={
        <>
          Two heads read the same sentence with their own W<sub>Q</sub>, W<sub>K</sub> and W<sub>V</sub>, so the token &quot;bank&quot; spreads its attention differently in each. Their outputs are joined, and one more
          learned matrix W<sub>O</sub> mixes them. Example values from the worked example above.
        </>
      }>
      <svg viewBox="0 0 880 268" className="h-auto w-full" role="img" aria-label={ARIA}>
        {heads.map((h, hi) => {
          const y0 = 14 + hi * 130;
          return (
            <g key={h.name}>
              <rect x={10} y={y0} width={580} height={112} rx={12} fill={h.color} fillOpacity={0.07} stroke={h.color} strokeOpacity={0.6} />
              <text x={24} y={y0 + 30} fontSize={14} fontWeight={700} fill="currentColor">
                {h.name}
              </text>
              <text x={24} y={y0 + 52} fontSize={13} fill="currentColor" opacity={0.75}>
                {h.note}
              </text>
              <text x={24} y={y0 + 82} fontSize={12} fill="currentColor" opacity={0.6}>
                {`weights of "bank" →`}
              </text>
              {TOKENS.map((t, j) => {
                const w = h.r.W[B][j];
                const y = y0 + 14 + j * 30;
                return (
                  <g key={t}>
                    <text x={barX - 8} y={y + 15} textAnchor="end" fontSize={13} fill="currentColor">
                      {t}
                    </text>
                    <rect x={barX} y={y + 3} width={barW} height={16} rx={3} fill="currentColor" fillOpacity={0.08} />
                    <rect x={barX} y={y + 3} width={+(barW * w).toFixed(2)} height={16} rx={3} fill={h.color} fillOpacity={0.8} />
                    <text x={barX + barW + 8} y={y + 15} fontSize={13} fill="currentColor">
                      {num(w)}
                    </text>
                  </g>
                );
              })}
              <text x={472} y={y0 + 50} fontSize={13} fill="currentColor" opacity={0.75}>
                output
              </text>
              <text x={472} y={y0 + 70} fontSize={14} fontWeight={700} fill="currentColor">
                {vec(h.r.O[B])}
              </text>
              <line x1={590} y1={y0 + 56} x2={joinX} y2={134} stroke="currentColor" strokeOpacity={0.5} strokeWidth={1.5} />
            </g>
          );
        })}

        <rect x={joinX} y={98} width={140} height={72} rx={10} fill={VIOLET} fillOpacity={0.1} stroke={VIOLET} />
        <text x={joinX + 70} y={122} textAnchor="middle" fontSize={13} fontWeight={700} fill="currentColor">
          Join: 4 numbers
        </text>
        <text x={joinX + 70} y={144} textAnchor="middle" fontSize={13} fill="currentColor">
          {`(${joined.map((v) => num(v)).slice(0, 2).join(", ")},`}
        </text>
        <text x={joinX + 70} y={162} textAnchor="middle" fontSize={13} fill="currentColor">
          {` ${joined.map((v) => num(v)).slice(2).join(", ")})`}
        </text>
        <text x={784} y={140} textAnchor="middle" fontSize={20} fill="currentColor" opacity={0.6}>
          →
        </text>
        <text x={835} y={118} textAnchor="middle" fontSize={13} fontWeight={700} fill="currentColor">
          × W
          <tspan dy={4} fontSize={10}>
            O
          </tspan>
        </text>
        <text x={835} y={140} textAnchor="middle" fontSize={12} fill="currentColor" opacity={0.75}>
          learned
        </text>
        <text x={835} y={158} textAnchor="middle" fontSize={12} fill="currentColor" opacity={0.75}>
          new vector
        </text>
        <text x={835} y={176} textAnchor="middle" fontSize={12} fill="currentColor" opacity={0.75}>
          of &quot;bank&quot;
        </text>
      </svg>
    </DiagramFrame>
  );
}
