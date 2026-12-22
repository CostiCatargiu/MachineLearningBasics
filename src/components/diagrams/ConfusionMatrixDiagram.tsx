import { DiagramFrame } from "../content/Layout";

const X0 = 150;
const Y0 = 84;
const CW = 170;
const CH = 104;

const CELLS = [
  { row: 0, col: 0, abbr: "TP", name: "true positive", desc: "is a cat, said cat", color: "#34d399" },
  { row: 0, col: 1, abbr: "FN", name: "false negative", desc: "is a cat, said no: missed", color: "#fbbf24" },
  { row: 1, col: 0, abbr: "FP", name: "false positive", desc: "no cat, said cat: false alarm", color: "#f472b6" },
  { row: 1, col: 1, abbr: "TN", name: "true negative", desc: "no cat, said no", color: "" },
];

export function ConfusionMatrixDiagram() {
  const precisionY = Y0 + 2 * CH + 24;
  const recallX = X0 + 2 * CW + 24;
  return (
    <DiagramFrame caption={`A confusion matrix for the question "is there a cat?". Rows are the truth, columns are the model's answer. Precision uses the left column, recall uses the top row.`}>
      <svg
        viewBox="0 0 712 378"
        className="h-auto w-full min-w-[34rem]"
        role="img"
        aria-label="A two by two confusion matrix. Rows: actual cat and actual not cat. Columns: predicted cat and predicted not cat. The cells are true positive, false negative, false positive and true negative. A violet bracket under the predicted cat column shows precision equals TP divided by TP plus FP. A cyan bracket next to the actual cat row shows recall equals TP divided by TP plus FN."
      >
        <text x={X0 + CW} y={22} textAnchor="middle" fill="currentColor" fontSize={15} fontWeight={600}>
          predicted (the model&apos;s answer)
        </text>
        {["cat", "not cat"].map((t, c) => (
          <text key={t} x={X0 + c * CW + CW / 2} y={Y0 - 14} textAnchor="middle" fill="currentColor" fontSize={14} opacity={0.8}>
            {t}
          </text>
        ))}
        <text x={30} y={Y0 + CH} textAnchor="middle" fill="currentColor" fontSize={15} fontWeight={600} transform={`rotate(-90 30 ${Y0 + CH})`}>
          actual (the truth)
        </text>
        {["cat", "not cat"].map((t, r) => (
          <text key={t} x={X0 - 14} y={Y0 + r * CH + CH / 2 + 5} textAnchor="end" fill="currentColor" fontSize={14} opacity={0.8}>
            {t}
          </text>
        ))}

        {CELLS.map((c) => {
          const x = X0 + c.col * CW;
          const y = Y0 + c.row * CH;
          return (
            <g key={c.abbr}>
              <rect
                x={x + 3}
                y={y + 3}
                width={CW - 6}
                height={CH - 6}
                rx={10}
                fill={c.color || "currentColor"}
                fillOpacity={c.color ? 0.2 : 0.05}
                stroke={c.color || "currentColor"}
                strokeOpacity={c.color ? 1 : 0.35}
                strokeWidth={2}
              />
              <text x={x + CW / 2} y={y + 40} textAnchor="middle" fill="currentColor" fontSize={26} fontWeight={700}>
                {c.abbr}
              </text>
              <text x={x + CW / 2} y={y + 64} textAnchor="middle" fill="currentColor" fontSize={13} fontWeight={600}>
                {c.name}
              </text>
              <text x={x + CW / 2} y={y + 83} textAnchor="middle" fill="currentColor" fontSize={12} opacity={0.75}>
                {c.desc}
              </text>
            </g>
          );
        })}

        {/* recall: the top row */}
        <rect x={X0 - 4} y={Y0 - 3} width={2 * CW + 8} height={CH + 6} rx={13} fill="none" stroke="#22d3ee" strokeWidth={3} strokeDasharray="8 5" />
        <path
          d={`M${recallX - 10},${Y0 + 4} H${recallX} V${Y0 + CH - 4} H${recallX - 10}`}
          fill="none"
          stroke="#22d3ee"
          strokeWidth={3}
        />
        <text x={recallX + 14} y={Y0 + 38} fill="currentColor" fontSize={16} fontWeight={700}>
          Recall = TP / (TP + FN)
        </text>
        <text x={recallX + 14} y={Y0 + 60} fill="currentColor" fontSize={13} opacity={0.8}>
          of all real cats,
        </text>
        <text x={recallX + 14} y={Y0 + 78} fill="currentColor" fontSize={13} opacity={0.8}>
          how many did it find?
        </text>

        {/* precision: the left column */}
        <rect x={X0 - 1} y={Y0 - 7} width={CW + 2} height={2 * CH + 14} rx={13} fill="none" stroke="#7c5cff" strokeWidth={3} />
        <path
          d={`M${X0 + 4},${precisionY - 10} V${precisionY} H${X0 + CW - 4} V${precisionY - 10}`}
          fill="none"
          stroke="#7c5cff"
          strokeWidth={3}
        />
        <text x={X0 + 4} y={precisionY + 26} fill="currentColor" fontSize={16} fontWeight={700}>
          Precision = TP / (TP + FP)
        </text>
        <text x={X0 + 4} y={precisionY + 47} fill="currentColor" fontSize={13} opacity={0.8}>
          of everything it called a cat, how much is a cat?
        </text>

        <text x={recallX + 14} y={Y0 + CH + 52} fill="currentColor" fontSize={13} opacity={0.8}>
          Accuracy = (TP + TN) / all:
        </text>
        <text x={recallX + 14} y={Y0 + CH + 71} fill="currentColor" fontSize={13} opacity={0.8}>
          the diagonal, over every cell
        </text>
      </svg>
    </DiagramFrame>
  );
}
