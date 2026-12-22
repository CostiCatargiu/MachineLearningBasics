import { DiagramFrame } from "../content/Layout";

// One 6 x 6 image (a bright 3 x 3 square), three kernels in one layer, three feature maps stacked into channels.
const image = Array.from({ length: 6 }, (_, i) => Array.from({ length: 6 }, (_, j) => (i >= 1 && i <= 3 && j >= 1 && j <= 3 ? 1 : 0)));

const kernels = [
  { name: "Vertical edge", note: ["+ on the left edge,", "− on the right edge"], k: [[-1, 0, 1], [-1, 0, 1], [-1, 0, 1]] },
  { name: "Horizontal edge", note: ["+ on the top edge,", "− on the bottom edge"], k: [[-1, -1, -1], [0, 0, 0], [1, 1, 1]] },
  { name: "Box sum", note: ["large where the", "square is"], k: [[1, 1, 1], [1, 1, 1], [1, 1, 1]] },
];

function conv(img: number[][], k: number[][]) {
  const m = img.length - k.length + 1;
  return Array.from({ length: m }, (_, i) =>
    Array.from({ length: m }, (_, j) => k.reduce((s, row, a) => s + row.reduce((t, w, b) => t + img[i + a][j + b] * w, 0), 0)),
  );
}
const maps = kernels.map((kr) => conv(image, kr.k));

const VIOLET = "#7c5cff";
const AMBER = "#fbbf24";
const CYAN = "#22d3ee";
const PINK = "#f472b6";
// Positive values cyan, negative pink, as in the convolution demo; the stacked channels get their own colors.
const COLORS = [VIOLET, "#34d399", AMBER];
const minus = (v: number) => (v < 0 ? `−${-v}` : `${v}`);

const ROW_TOP = 40;
const ROW_GAP = 118;
const KC = 24;
const MC = 24;
const IC = 28;

function Cells({ x, y, c, data, color }: { x: number; y: number; c: number; data: number[][]; color: (v: number) => [string, number] }) {
  return (
    <g>
      {data.map((row, i) =>
        row.map((v, j) => {
          const [fill, op] = color(v);
          return (
            <g key={`${i}-${j}`}>
              <rect x={x + j * c} y={y + i * c} width={c} height={c} fill={fill} fillOpacity={op} stroke="currentColor" strokeOpacity={0.25} />
              <text x={x + j * c + c / 2} y={y + i * c + c / 2 + 4.5} textAnchor="middle" fontSize={13} fill="currentColor">
                {minus(v)}
              </text>
            </g>
          );
        }),
      )}
    </g>
  );
}

const ARIA =
  "A 6 by 6 image of zeros with a 3 by 3 square of ones goes into one convolution layer with three kernels: a vertical-edge kernel, a horizontal-edge kernel and a box-sum kernel. Each kernel gives its own 4 by 4 feature map. The vertical-edge map has positive values on the left edge of the square and negative values on the right edge, the horizontal-edge map has positive values on the top edge and negative values on the bottom edge, and the box-sum map peaks at 9 in the middle of the square. The three maps are stacked into an output of 4 by 4 by 3: three channels.";

export function KernelBankDiagram() {
  const inX = 20;
  const centers = kernels.map((_, r) => ROW_TOP + r * ROW_GAP + (4 * MC) / 2);
  const inY = Math.round(centers[1] - (6 * IC) / 2);
  const kX = 250;
  const mX = 372;
  const nX = 484;
  const sX = 690;
  return (
    <DiagramFrame caption="One layer with three kernels: each kernel slides over the same image and gives its own feature map. The maps are stacked, so the layer's output has 3 channels, and the next layer reads all three at once.">
      <svg viewBox="0 0 850 390" className="h-auto w-full" role="img" aria-label={ARIA}>
        <text x={inX + (6 * IC) / 2} y={inY - 12} textAnchor="middle" fontSize={14} fontWeight={600} fill="currentColor">
          Input (6 × 6)
        </text>
        <Cells x={inX} y={inY} c={IC} data={image} color={(v) => (v ? [VIOLET, 0.35] : ["currentColor", 0.04])} />

        {kernels.map((kr, r) => {
          const cy = centers[r];
          const kY = cy - (3 * KC) / 2;
          const mY = cy - (4 * MC) / 2;
          return (
            <g key={kr.name}>
              <line x1={inX + 6 * IC + 6} y1={centers[1]} x2={kX - 10} y2={cy} stroke="currentColor" strokeOpacity={0.4} strokeWidth={1.5} />
              <text x={kX + (3 * KC) / 2} y={kY - 10} textAnchor="middle" fontSize={13} fontWeight={600} fill="currentColor">
                {kr.name}
              </text>
              <Cells x={kX} y={kY} c={KC} data={kr.k} color={() => [AMBER, 0.16]} />
              <text x={(kX + 3 * KC + mX) / 2} y={cy + 6} textAnchor="middle" fontSize={20} fill="currentColor" opacity={0.6}>
                →
              </text>
              <Cells x={mX} y={mY} c={MC} data={maps[r]} color={(v) => (v === 0 ? ["currentColor", 0.03] : [v > 0 ? CYAN : PINK, 0.1 + (Math.abs(v) / 9) * 0.45])} />
              <text x={nX} y={cy - 4} fontSize={13} fill="currentColor" opacity={0.8}>
                <tspan x={nX}>{kr.note[0]}</tspan>
                <tspan x={nX} dy={17}>
                  {kr.note[1]}
                </tspan>
              </text>
            </g>
          );
        })}

        {COLORS.map((c, i) => (
          <rect key={c} x={sX + 40 - i * 18} y={centers[1] - 70 + i * 18} width={96} height={96} rx={3} fill={c} fillOpacity={0.16} stroke={c} strokeWidth={1.5} />
        ))}
        <text x={sX + 70} y={centers[1] + 76} textAnchor="middle" fontSize={14} fontWeight={600} fill="currentColor">
          Output 4 × 4 × 3
        </text>
        <text x={sX + 70} y={centers[1] + 96} textAnchor="middle" fontSize={13} fill="currentColor" opacity={0.75}>
          3 kernels give 3 channels
        </text>
        <text x={sX + 70} y={centers[1] + 114} textAnchor="middle" fontSize={13} fill="currentColor" opacity={0.75}>
          3 · 9 = 27 weights in all
        </text>
      </svg>
    </DiagramFrame>
  );
}
