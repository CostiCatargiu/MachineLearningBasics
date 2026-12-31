import { DiagramFrame } from "../content/Layout";

const VIOLET = "#7c5cff";
const CYAN = "#22d3ee";
const AMBER = "#fbbf24";

const ROW = 30;
const TOP = 80; // top of the matrix
const LINE = TOP + 3 * ROW + ROW / 2; // centre of row 3, the row of "cat"

const words = ["the", "a", "dog", "cat", "sat", "mat"];
const E = [
  ["0.1", "0.3", "−0.2", "0.5"],
  ["0.0", "0.4", "−0.1", "0.6"],
  ["0.3", "−0.3", "0.6", "0.2"],
  ["0.2", "−0.4", "0.7", "0.1"],
  ["−0.5", "0.1", "0.0", "−0.3"],
  ["0.4", "0.2", "−0.6", "0.0"],
];

const ONE_X = 300; // one-hot vector
const CELL = 30;
const M_X = 630; // matrix cells
const COL = 50;
const R_X = 875; // result vector

export function EmbeddingLookupDiagram() {
  return (
    <DiagramFrame caption={'Looking up an embedding. Multiplying the one-hot vector by the embedding matrix multiplies every row by 0 except row 3, so the result is exactly the row of "cat".'}>
      <svg
        viewBox="0 0 1095 372"
        className="h-auto w-full max-sm:min-w-[720px]!"
        role="img"
        aria-label="The token cat has index 3. Its one-hot vector is 0 0 0 1 0 0 and so on. Multiplied by the embedding matrix E, which has one row per vocabulary word (the, a, dog, cat, sat, mat) and d = 4 columns, it gives row 3 of E, the embedding of cat: 0.2, minus 0.4, 0.7, 0.1."
        fontSize={14}
      >
        <defs>
          <marker id="embl-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 z" fill="currentColor" />
          </marker>
        </defs>

        {/* The line of the selected row runs through the whole picture */}
        <rect x={ONE_X - 12} y={LINE - 22} width={R_X + 4 * COL - ONE_X + 24} height={44} rx={10} fill={VIOLET} fillOpacity={0.07} />

        {/* token and index */}
        <rect x={20} y={LINE - 20} width={80} height={40} rx={20} fill={AMBER} fillOpacity={0.22} stroke={AMBER} strokeWidth={1.5} />
        <text x={60} y={LINE + 5} textAnchor="middle" fill="currentColor" fontWeight={600}>
          cat
        </text>
        <text x={60} y={LINE + 42} textAnchor="middle" fill="currentColor" fillOpacity={0.6} fontSize={13}>
          token
        </text>
        <line x1={106} y1={LINE} x2={154} y2={LINE} stroke="currentColor" strokeWidth={1.5} markerEnd="url(#embl-arrow)" />
        <rect x={160} y={LINE - 20} width={80} height={40} rx={8} fill="currentColor" fillOpacity={0.06} stroke="currentColor" strokeOpacity={0.5} />
        <text x={200} y={LINE + 5} textAnchor="middle" fill="currentColor" fontWeight={600}>
          id 3
        </text>
        <text x={200} y={LINE + 42} textAnchor="middle" fill="currentColor" fillOpacity={0.6} fontSize={13}>
          index
        </text>
        <line x1={246} y1={LINE} x2={290} y2={LINE} stroke="currentColor" strokeWidth={1.5} markerEnd="url(#embl-arrow)" />

        {/* one-hot vector */}
        {Array.from({ length: 7 }, (_, i) => {
          const x = ONE_X + i * CELL;
          const hot = i === 3;
          return (
            <g key={i}>
              <text x={x + CELL / 2} y={LINE - 26} textAnchor="middle" fill="currentColor" fillOpacity={hot ? 0.9 : 0.5} fontSize={12}>
                {i < 6 ? i : "…"}
              </text>
              {i < 6 && (
                <rect x={x} y={LINE - 15} width={CELL} height={30} fill={hot ? VIOLET : "currentColor"} fillOpacity={hot ? 0.35 : 0.04} stroke={hot ? VIOLET : "currentColor"} strokeOpacity={hot ? 1 : 0.4} />
              )}
              <text x={x + CELL / 2} y={LINE + 5} textAnchor="middle" fill="currentColor" fontWeight={hot ? 700 : 400} fillOpacity={hot ? 1 : 0.7}>
                {i < 6 ? (hot ? "1" : "0") : "…"}
              </text>
            </g>
          );
        })}
        <text x={ONE_X + 3.5 * CELL} y={LINE + 42} textAnchor="middle" fill="currentColor" fillOpacity={0.6} fontSize={13}>
          one-hot vector e₃ (V entries)
        </text>

        <text x={538} y={LINE + 6} textAnchor="middle" fill="currentColor" fontSize={20}>
          ×
        </text>

        {/* embedding matrix */}
        <text x={M_X + 2 * COL - 30} y={34} textAnchor="middle" fill="currentColor" fontWeight={600}>
          embedding matrix E (V × d)
        </text>
        <path d={`M${M_X} 66 v-6 H${M_X + 4 * COL} v6`} fill="none" stroke="currentColor" strokeOpacity={0.4} />
        <text x={M_X + 2 * COL} y={54} textAnchor="middle" fill="currentColor" fillOpacity={0.6} fontSize={12}>
          d = 4 columns
        </text>
        {[...E, null].map((row, r) => {
          const y = TOP + r * ROW;
          const hot = r === 3;
          return (
            <g key={r}>
              <text x={576} y={y + 20} textAnchor="end" fill="currentColor" fillOpacity={hot ? 0.9 : 0.5} fontSize={12}>
                {row ? r : "⋮"}
              </text>
              <text x={584} y={y + 20} fill="currentColor" fillOpacity={hot ? 1 : 0.7} fontWeight={hot ? 700 : 400}>
                {row ? words[r] : ""}
              </text>
              {Array.from({ length: 4 }, (_, c) => (
                <g key={c}>
                  <rect
                    x={M_X + c * COL}
                    y={y}
                    width={COL}
                    height={ROW}
                    fill={hot ? VIOLET : "currentColor"}
                    fillOpacity={hot ? 0.3 : 0.03}
                    stroke={hot ? VIOLET : "currentColor"}
                    strokeOpacity={hot ? 1 : 0.3}
                  />
                  <text x={M_X + c * COL + COL / 2} y={y + 20} textAnchor="middle" fill="currentColor" fillOpacity={hot ? 1 : 0.6} fontSize={13} fontWeight={hot ? 600 : 400}>
                    {row ? row[c] : "⋮"}
                  </text>
                </g>
              ))}
            </g>
          );
        })}
        <text x={M_X + 2 * COL - 30} y={TOP + 7 * ROW + 22} textAnchor="middle" fill="currentColor" fillOpacity={0.6} fontSize={13}>
          one learned row per vocabulary token
        </text>

        <text x={852} y={LINE + 6} textAnchor="middle" fill="currentColor" fontSize={20}>
          =
        </text>

        {/* result: row 3 */}
        {E[3].map((v, c) => (
          <g key={c}>
            <rect x={R_X + c * COL} y={LINE - 15} width={COL} height={30} fill={CYAN} fillOpacity={0.25} stroke={CYAN} strokeWidth={1.25} />
            <text x={R_X + c * COL + COL / 2} y={LINE + 5} textAnchor="middle" fill="currentColor" fontSize={13} fontWeight={600}>
              {v}
            </text>
          </g>
        ))}
        <text x={R_X + 2 * COL} y={LINE + 42} textAnchor="middle" fill="currentColor" fillOpacity={0.6} fontSize={13}>
          embedding of &quot;cat&quot; (d numbers)
        </text>

        {/* why it works */}
        <text x={547} y={356} textAnchor="middle" fill="currentColor" fontSize={14}>
          <tspan>e₃ E = 0 · E[0] + 0 · E[1] + 0 · E[2] + </tspan>
          <tspan fontWeight={700}>1 · E[3]</tspan>
          <tspan> + 0 · E[4] + … = E[3]: the 1 picks row 3.</tspan>
        </text>
      </svg>
    </DiagramFrame>
  );
}
