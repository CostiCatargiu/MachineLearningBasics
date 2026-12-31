import { DiagramFrame } from "../content/Layout";

const D = 16;
const P = 12;
/** The sine and cosine code of the original transformer paper, for vectors of 16 numbers. */
const code = (p: number, i: number) => {
  const a = p / 10000 ** ((2 * Math.floor(i / 2)) / D);
  return i % 2 ? Math.cos(a) : Math.sin(a);
};
const row = (p: number) => Array.from({ length: D }, (_, i) => code(p, i));
const dot = (a: number[], b: number[]) => a.reduce((s, v, i) => s + v * b[i], 0);
const SIM = Array.from({ length: P }, (_, q) => dot(row(4), row(q)) / (D / 2));

export function PositionCodeDiagram() {
  return (
    <DiagramFrame caption="Left: the code of the first 12 positions, computed with the formula. Every row is different. Right: the cosine similarity of position 4 with the others. Its direct neighbours are the most similar.">
      <svg viewBox="0 0 900 372" className="h-auto w-full max-sm:min-w-[700px]!" role="img" aria-label="A table of colours with 12 rows for positions and 16 columns, next to a bar chart in which position 4 is most similar to itself and to its neighbours" fontSize={14}>
        <text x={60} y={22} fill="currentColor" fontWeight={700}>
          16 numbers per position
        </text>
        {Array.from({ length: P }, (_, p) => (
          <g key={p}>
            <text x={48} y={56 + p * 25} textAnchor="end" fill="currentColor" fontWeight={p === 4 ? 700 : 400}>
              {p}
            </text>
            {row(p).map((v, i) => (
              <rect key={i} x={60 + i * 28} y={38 + p * 25} width={26} height={23} rx={4} fill={v >= 0 ? "#22d3ee" : "#f472b6"} fillOpacity={0.06 + Math.abs(v) * 0.75} />
            ))}
          </g>
        ))}
        <rect x={57} y={35 + 4 * 25} width={16 * 28 + 3} height={28} rx={6} fill="none" stroke="#fbbf24" strokeWidth={3} />
        <text x={60} y={360} fill="currentColor">
          <tspan fill="#22d3ee">■</tspan> positive <tspan fill="#f472b6">■</tspan> negative. Left columns change fast, right columns slowly.
        </text>
        <text x={590} y={22} fill="currentColor" fontWeight={700}>
          Similarity with position 4
        </text>
        {SIM.map((v, q) => (
          <g key={q}>
            <text x={600} y={56 + q * 25} textAnchor="end" fill="currentColor" fontWeight={q === 4 ? 700 : 400}>
              {q}
            </text>
            <rect x={610} y={40 + q * 25} width={Math.max(2, v * 220)} height={19} rx={4} fill={q === 4 ? "#fbbf24" : "#7c5cff"} fillOpacity={0.7} />
            <text x={618 + v * 220} y={55 + q * 25} fill="currentColor">
              {v.toFixed(2)}
            </text>
          </g>
        ))}
      </svg>
    </DiagramFrame>
  );
}
