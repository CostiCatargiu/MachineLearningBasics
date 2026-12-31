import { DiagramFrame } from "../content/Layout";

// Measured on YOLOX-nano (416 x 416 input): the theoretical receptive field, and the width of the square with
// 90 % of the absolute gradient of the middle cell, averaged over four photos.
const ROWS = [
  { name: "Stem", stride: 2, sees: 6, uses: 5 },
  { name: "Stage 2", stride: 4, sees: 18, uses: 13 },
  { name: "Stage 3", stride: 8, sees: 74, uses: 33 },
  { name: "Stage 4", stride: 16, sees: 186, uses: 87 },
  { name: "Stage 5", stride: 32, sees: 666, uses: 349 },
  { name: "P3 (head)", stride: 8, sees: 738, uses: 305 },
  { name: "P4 (head)", stride: 16, sees: 786, uses: 307 },
  { name: "P5 (head)", stride: 32, sees: 882, uses: 331 },
];
const X0 = 150;
const K = 0.72;

/** How far one cell of a real YOLO can see, and how far it really looks. */
export function CellSeesDiagram() {
  return (
    <DiagramFrame caption="Measured on YOLOX-nano with four photos. The head’s cells could see more than the whole picture, but the middle counts far more than the rim.">
      <svg viewBox="0 0 880 400" className="h-auto w-full max-sm:min-w-[640px]!" fontSize={15} role="img" aria-label="For each stage of YOLOX-nano: the pixels one cell can depend on, and the much smaller part it mostly uses">
        <line x1={X0 + 416 * K} x2={X0 + 416 * K} y1={26} y2={376} stroke="#fbbf24" strokeWidth={2} strokeDasharray="6 5" />
        <text x={X0 + 416 * K} y={18} textAnchor="middle" fill="#fbbf24">
          width of the whole picture: 416
        </text>
        {ROWS.map((r, i) => {
          const y = 36 + i * 42;
          return (
            <g key={r.name}>
              <text x={X0 - 14} y={y + 21} textAnchor="end" fill="currentColor" fontWeight={600}>
                {r.name}
              </text>
              <rect x={X0} y={y} width={r.sees * K} height={30} rx={5} fill="#7c5cff" fillOpacity={0.28} stroke="#7c5cff" strokeWidth={1.5} />
              <rect x={X0} y={y + 7} width={r.uses * K} height={16} rx={4} fill="#34d399" />
              <rect x={X0} y={y + 7} width={Math.max(2, r.stride * K)} height={16} rx={2} fill="#0e7490" />
              <text x={X0 + r.sees * K + 8} y={y + 21} fill="currentColor">
                {r.uses} of {r.sees}
              </text>
            </g>
          );
        })}
        <g fontSize={14}>
          <rect x={X0} y={382} width={14} height={14} fill="#0e7490" />
          <text x={X0 + 20} y={394} fill="currentColor">
            its own cell
          </text>
          <rect x={X0 + 130} y={382} width={14} height={14} fill="#34d399" />
          <text x={X0 + 150} y={394} fill="currentColor">
            90 % of its influence
          </text>
          <rect x={X0 + 320} y={382} width={14} height={14} fill="#7c5cff" fillOpacity={0.28} stroke="#7c5cff" />
          <text x={X0 + 340} y={394} fill="currentColor">
            the most it can depend on, in pixels
          </text>
        </g>
      </svg>
    </DiagramFrame>
  );
}
