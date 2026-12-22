import { DiagramFrame } from "../content/Layout";

// "the cat sat on the mat": tokens, indices, and the rows of a small embedding table (example values, d = 3).
const vocab = ["cat", "mat", "on", "sat", "the"];
const E = [
  [0.6, 0.1, -0.3],
  [0.5, -0.2, 0.4],
  [-0.1, 0.7, 0.2],
  [0.0, 0.3, 0.8],
  [-0.4, 0.2, 0.1],
];
const tokens = "the cat sat on the mat".split(" ");
const ids = tokens.map((t) => vocab.indexOf(t));
const COLORS = ["#22d3ee", "#f472b6", "#34d399", "#fbbf24", "#7c5cff"];
const fmt = (v: number) => (v < 0 ? `−${(-v).toFixed(1)}` : v.toFixed(1));

const ARIA =
  "The sentence the cat sat on the mat is cut into 6 tokens with the indices 4, 0, 3, 2, 4, 1. Each index selects one row of a 5 by 3 embedding table, and the 6 rows are stacked into a 6 by 3 matrix, one row per token. Both copies of the get the same row, −0.4, 0.2, 0.1.";

export function SentenceMatrixDiagram() {
  const C = 46;
  const RH = 34;
  const tabX = 300;
  const tabY = 60;
  const outX = 640;
  const outY = 44;
  return (
    <DiagramFrame caption={'A sentence becomes a matrix: one row per token, looked up by index. Both copies of "the" get the same row, whatever their place in the sentence. Example values, d = 3.'}>
      <svg viewBox="0 0 860 300" className="h-auto w-full" role="img" aria-label={ARIA}>
        <g fontSize={14} fontWeight={600} fill="currentColor" textAnchor="middle">
          <text x={90} y={30}>Token → index</text>
          <text x={tabX + 50 + (3 * C) / 2} y={tabY - 16}>{`Embedding table E (5 × 3)`}</text>
          <text x={outX + (3 * C) / 2} y={outY - 16}>{`Sentence matrix (6 × 3)`}</text>
        </g>

        {tokens.map((t, i) => {
          const y = outY + i * RH;
          const c = COLORS[ids[i]];
          const rowY = tabY + ids[i] * RH;
          return (
            <g key={i}>
              <rect x={20} y={y + 3} width={92} height={RH - 6} rx={6} fill={c} fillOpacity={0.16} stroke={c} />
              <text x={66} y={y + RH / 2 + 5} textAnchor="middle" fontSize={14} fill="currentColor">
                {t}
              </text>
              <text x={130} y={y + RH / 2 + 5} fontSize={14} fill="currentColor" opacity={0.85}>
                {`→ ${ids[i]}`}
              </text>
              <path d={`M162 ${y + RH / 2} C 220 ${y + RH / 2}, 250 ${rowY + RH / 2}, ${tabX - 4} ${rowY + RH / 2}`} fill="none" stroke={c} strokeOpacity={0.6} strokeWidth={1.5} />
              {E[ids[i]].map((v, j) => (
                <g key={j}>
                  <rect x={outX + j * C} y={y} width={C} height={RH} fill={c} fillOpacity={0.14} stroke="currentColor" strokeOpacity={0.25} />
                  <text x={outX + j * C + C / 2} y={y + RH / 2 + 5} textAnchor="middle" fontSize={13} fill="currentColor">
                    {fmt(v)}
                  </text>
                </g>
              ))}
              <text x={outX + 3 * C + 10} y={y + RH / 2 + 5} fontSize={13} fill="currentColor" opacity={0.7}>
                {t}
              </text>
            </g>
          );
        })}

        {vocab.map((w, r) => {
          const y = tabY + r * RH;
          return (
            <g key={w}>
              <text x={tabX + 4} y={y + RH / 2 + 5} fontSize={13} fill="currentColor" opacity={0.8}>
                {`${r} ${w}`}
              </text>
              {E[r].map((v, j) => (
                <g key={j}>
                  <rect x={tabX + 50 + j * C} y={y} width={C} height={RH} fill={COLORS[r]} fillOpacity={0.14} stroke="currentColor" strokeOpacity={0.25} />
                  <text x={tabX + 50 + j * C + C / 2} y={y + RH / 2 + 5} textAnchor="middle" fontSize={13} fill="currentColor">
                    {fmt(v)}
                  </text>
                </g>
              ))}
            </g>
          );
        })}
        <text x={tabX + 50 + 3 * C + 14} y={tabY + 2.5 * RH + 5} fontSize={22} fill="currentColor" opacity={0.6}>
          →
        </text>
        <text x={tabX + 50 + (3 * C) / 2} y={tabY + 5 * RH + 26} textAnchor="middle" fontSize={13} fill="currentColor" opacity={0.7}>
          rows are copied, nothing is computed
        </text>
      </svg>
    </DiagramFrame>
  );
}
