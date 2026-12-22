import { DiagramFrame } from "../content/Layout";

const houses = [
  [50, 2, 150],
  [80, 3, 240],
  [120, 5, 330],
  [65, 2, 200],
  [95, 4, 270],
];

const X0 = 112; // left edge of X
const CELL_W = 76;
const CELL_H = 40;
const Y0 = 104; // top edge of the first row
const Y_COL = X0 + 2 * CELL_W + 30; // left edge of the label vector y
const PINK = "#f472b6";
const CYAN = "#22d3ee";
const VIOLET = "#7c5cff";
const AMBER = "#fbbf24";

export function DatasetDiagram() {
  const rowsBottom = Y0 + houses.length * CELL_H;
  const barX = X0;
  const barW = 436;
  const barY = 382;
  const trainW = barW * 0.8;
  return (
    <DiagramFrame caption="The houses as a 5 × 2 matrix X and a label vector y. One row is one example. Before training, the shuffled rows are split 80 % / 20 %.">
      <svg
        viewBox="0 0 560 440"
        className="h-auto w-full min-w-[20rem]"
        role="img"
        aria-label="A feature matrix X with 5 rows, the examples, and 2 columns, the features area and rooms. Beside it the label vector y with the prices. The first row, 50 and 2 with label 150, is highlighted as one example. Below, a bar splits the rows into a training set of 80 percent and a test set of 20 percent."
      >
        <defs>
          <marker id="ds-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 z" fill="currentColor" />
          </marker>
        </defs>

        {/* d features */}
        <line x1={X0 + 4} x2={X0 + 2 * CELL_W - 4} y1={52} y2={52} stroke="currentColor" strokeWidth={1.5} markerStart="url(#ds-arrow)" markerEnd="url(#ds-arrow)" />
        <text x={X0 + CELL_W} y={38} textAnchor="middle" fill="currentColor" fontSize={15} fontWeight={600}>
          d = 2 features
        </text>

        {/* n examples */}
        <line x1={84} x2={84} y1={Y0 + 4} y2={rowsBottom - 4} stroke="currentColor" strokeWidth={1.5} markerStart="url(#ds-arrow)" markerEnd="url(#ds-arrow)" />
        <text
          x={64}
          y={(Y0 + rowsBottom) / 2}
          textAnchor="middle"
          fill="currentColor"
          fontSize={15}
          fontWeight={600}
          transform={`rotate(-90 64 ${(Y0 + rowsBottom) / 2})`}
        >
          n = 5 examples
        </text>

        {/* column headers */}
        {["area", "rooms"].map((h, j) => (
          <text key={h} x={X0 + j * CELL_W + CELL_W / 2} y={88} textAnchor="middle" fill="currentColor" fontSize={15} opacity={0.75}>
            {h}
          </text>
        ))}
        <text x={Y_COL + CELL_W / 2} y={88} textAnchor="middle" fill="currentColor" fontSize={15} opacity={0.75}>
          price
        </text>

        {/* X and y cells */}
        {houses.map((row, i) => (
          <g key={i}>
            {[0, 1].map((j) => (
              <g key={j}>
                <rect x={X0 + j * CELL_W} y={Y0 + i * CELL_H} width={CELL_W} height={CELL_H} fill={CYAN} fillOpacity={0.1} stroke={CYAN} strokeOpacity={0.6} />
                <text x={X0 + j * CELL_W + CELL_W / 2} y={Y0 + i * CELL_H + CELL_H / 2} textAnchor="middle" dominantBaseline="central" fill="currentColor" fontSize={17}>
                  {row[j]}
                </text>
              </g>
            ))}
            <rect x={Y_COL} y={Y0 + i * CELL_H} width={CELL_W} height={CELL_H} fill={VIOLET} fillOpacity={0.12} stroke={VIOLET} strokeOpacity={0.6} />
            <text x={Y_COL + CELL_W / 2} y={Y0 + i * CELL_H + CELL_H / 2} textAnchor="middle" dominantBaseline="central" fill="currentColor" fontSize={17}>
              {row[2]}
            </text>
          </g>
        ))}

        {/* matrix names */}
        <text x={X0 + CELL_W} y={rowsBottom + 30} textAnchor="middle" fill="currentColor" fontSize={18} fontWeight={700} fontStyle="italic">
          X
        </text>
        <text x={Y_COL + CELL_W / 2} y={rowsBottom + 30} textAnchor="middle" fill="currentColor" fontSize={18} fontWeight={700} fontStyle="italic">
          y
        </text>

        {/* one example */}
        <rect x={X0 - 6} y={Y0 - 4} width={Y_COL + CELL_W - X0 + 12} height={CELL_H + 8} rx={8} fill={PINK} fillOpacity={0.12} stroke={PINK} strokeWidth={2.5} />
        <line x1={Y_COL + CELL_W + 8} x2={Y_COL + CELL_W + 30} y1={Y0 + CELL_H / 2} y2={Y0 + CELL_H / 2} stroke={PINK} strokeWidth={2} />
        <text x={Y_COL + CELL_W + 38} y={Y0 + 6} fill="currentColor" fontSize={16} fontWeight={600}>
          one example
        </text>
        <text x={Y_COL + CELL_W + 38} y={Y0 + 28} fill="currentColor" fontSize={15} opacity={0.8}>
          features x = (50, 2)
        </text>
        <text x={Y_COL + CELL_W + 38} y={Y0 + 48} fill="currentColor" fontSize={15} opacity={0.8}>
          label y = 150
        </text>

        {/* train / test split */}
        <text x={barX} y={barY - 12} fill="currentColor" fontSize={15} opacity={0.75}>
          Shuffle the rows, then split them:
        </text>
        <rect x={barX} y={barY} width={trainW} height={36} rx={8} fill={CYAN} fillOpacity={0.22} stroke={CYAN} strokeWidth={2} />
        <rect x={barX + trainW} y={barY} width={barW - trainW} height={36} rx={8} fill={AMBER} fillOpacity={0.25} stroke={AMBER} strokeWidth={2} />
        {[1, 2, 3].map((k) => (
          <line key={k} x1={barX + k * (trainW / 4)} x2={barX + k * (trainW / 4)} y1={barY + 6} y2={barY + 30} stroke="currentColor" strokeOpacity={0.25} strokeDasharray="3 3" />
        ))}
        <text x={barX + trainW / 2} y={barY + 18} textAnchor="middle" dominantBaseline="central" fill="currentColor" fontSize={15} fontWeight={600}>
          training set 80 % (4 rows)
        </text>
        <text x={barX + trainW + (barW - trainW) / 2} y={barY + 18} textAnchor="middle" dominantBaseline="central" fill="currentColor" fontSize={15} fontWeight={600}>
          test 20 %
        </text>
      </svg>
    </DiagramFrame>
  );
}
