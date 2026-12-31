import { DiagramFrame } from "../content/Layout";

const VIOLET = "#7c5cff";
const CYAN = "#22d3ee";
const PINK = "#f472b6";
const AMBER = "#fbbf24";
const GREEN = "#34d399";

const MID = 150; // vertical centre of the top row
const IMG = 150; // side of the input and output pictures
const S = 7;
const CELL = IMG / S;

// The responsible cell for the car in the small picture: row 4, column 2.
const RC = { r: 4, c: 2 };

// Output tensor geometry
const TX = 600;
const TY = 82;
const TS = 140;
const TC = TS / S;
const DX = 44;
const DY = -30;

// The zoomed vector of one cell: 2 boxes × 5 numbers, then 20 class probabilities.
const VX = 480;
const VY = 340;
const VH = 34;
const BOX_W = 30;
const CLS_W = 18;
const BOX_LABELS = ["x", "y", "w", "h", "conf"];
const CLASS_PROBS = [0.01, 0.02, 0.01, 0.03, 0.02, 0.05, 0.71, 0.02, 0.01, 0.01, 0.01, 0.02, 0.01, 0.03, 0.02, 0.01, 0.0, 0.0, 0.01, 0.0];

function Scene({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect width={IMG} height={IMG} rx={4} fill="currentColor" fillOpacity={0.05} stroke="currentColor" strokeOpacity={0.5} />
      <rect y={70} width={IMG} height={IMG - 70} fill="currentColor" fillOpacity={0.06} />
      <rect x={10} y={40} width={22} height={30} fill="currentColor" fillOpacity={0.1} />
      <rect x={120} y={30} width={22} height={40} fill="currentColor" fillOpacity={0.1} />
      {/* car */}
      <path d="M26 96 L36 84 H64 L74 96 Z" fill={CYAN} />
      <rect x={14} y={94} width={70} height={18} rx={4} fill={CYAN} />
      <circle cx={30} cy={113} r={5} fill="currentColor" fillOpacity={0.7} />
      <circle cx={68} cy={113} r={5} fill="currentColor" fillOpacity={0.7} />
      {/* person */}
      <g stroke={PINK} strokeWidth={3} strokeLinecap="round">
        <line x1={107} y1={70} x2={107} y2={92} />
        <line x1={107} y1={74} x2={100} y2={86} />
        <line x1={107} y1={74} x2={114} y2={86} />
        <line x1={107} y1={92} x2={102} y2={110} />
        <line x1={107} y1={92} x2={112} y2={110} />
      </g>
      <circle cx={107} cy={64} r={5} fill={PINK} />
    </g>
  );
}

function Grid({ x, y, size, n, opacity }: { x: number; y: number; size: number; n: number; opacity: number }) {
  const c = size / n;
  return (
    <g stroke="currentColor" strokeOpacity={opacity}>
      {Array.from({ length: n + 1 }, (_, i) => (
        <g key={i}>
          <line x1={x + i * c} x2={x + i * c} y1={y} y2={y + size} />
          <line y1={y + i * c} y2={y + i * c} x1={x} x2={x + size} />
        </g>
      ))}
    </g>
  );
}

function Arrow({ x1, x2, y = MID }: { x1: number; x2: number; y?: number }) {
  return <line x1={x1} y1={y} x2={x2} y2={y} stroke="currentColor" strokeWidth={1.6} markerEnd="url(#yolo-arrow)" />;
}

function Brace({ x1, x2, y, label }: { x1: number; x2: number; y: number; label: string }) {
  const m = (x1 + x2) / 2;
  return (
    <g>
      <path d={`M${x1} ${y} v6 H${m - 6} l6 6 l6 -6 H${x2} v-6`} fill="none" stroke="currentColor" strokeOpacity={0.6} />
      <text x={m} y={y + 28} textAnchor="middle" fill="currentColor" fontSize={13}>
        {label}
      </text>
    </g>
  );
}

export function YoloDiagram() {
  const imgX = 20;
  const imgY = MID - IMG / 2;
  const outX = 1030;
  const vecBoxEnd = VX + 10 * BOX_W;
  const vecEnd = vecBoxEnd + 20 * CLS_W;
  const cellX = TX + RC.c * TC;
  const cellY = TY + RC.r * TC;

  return (
    <DiagramFrame caption="YOLO in one pass: a CNN turns the image into an S × S × (B·5 + C) block of numbers. Each cell's vector holds B boxes and one set of class probabilities. A score threshold and non-maximum suppression turn the 7 · 7 · 2 = 98 boxes into a few detections.">
      <svg
        viewBox="0 0 1200 445"
        className="h-auto w-full max-sm:min-w-[760px]!"
        role="img"
        aria-label="YOLO pipeline: a 448 by 448 image with a 7 by 7 grid goes through a convolutional backbone and an optional neck to an output block of shape S by S by (B times 5 plus C), 7 by 7 by 30 in YOLOv1. One cell of the block is zoomed in: two boxes with x, y, w, h and confidence each, then 20 class probabilities. A score threshold and non-maximum suppression give the final detections: a car and a person."
        fontSize={14}
      >
        <defs>
          <marker id="yolo-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 z" fill="currentColor" />
          </marker>
        </defs>

        {/* Input image with the grid */}
        <Scene x={imgX} y={imgY} />
        <Grid x={imgX} y={imgY} size={IMG} n={S} opacity={0.35} />
        <rect x={imgX + RC.c * CELL} y={imgY + RC.r * CELL} width={CELL} height={CELL} fill={AMBER} fillOpacity={0.3} stroke={AMBER} strokeWidth={2} />
        <circle cx={imgX + 49} cy={imgY + 100} r={4} fill={AMBER} stroke="currentColor" strokeWidth={1} />
        <text x={imgX + IMG / 2} y={imgY + IMG + 24} textAnchor="middle" fill="currentColor" fontWeight={600}>
          image, 448 × 448
        </text>
        <text x={imgX + IMG / 2} y={imgY + IMG + 42} textAnchor="middle" fill="currentColor" fillOpacity={0.6} fontSize={13}>
          split into a 7 × 7 grid
        </text>

        <Arrow x1={imgX + IMG + 8} x2={226} />

        {/* Backbone: shrinking feature maps */}
        {[140, 112, 84, 60].map((h, i) => (
          <rect key={h} x={232 + i * 38} y={MID - h / 2} width={28} height={h} rx={3} fill={VIOLET} fillOpacity={0.22} stroke={VIOLET} strokeWidth={1.3} />
        ))}
        <text x={316} y={imgY + IMG + 24} textAnchor="middle" fill="currentColor" fontWeight={600}>
          backbone
        </text>
        <text x={316} y={imgY + IMG + 42} textAnchor="middle" fill="currentColor" fillOpacity={0.6} fontSize={13}>
          convolution layers
        </text>

        <Arrow x1={392} x2={428} />

        {/* Neck, optional */}
        <rect x={434} y={MID - 50} width={110} height={100} rx={10} fill={CYAN} fillOpacity={0.12} stroke={CYAN} strokeWidth={1.3} strokeDasharray="6 4" />
        <text x={489} y={MID - 6} textAnchor="middle" fill="currentColor" fontWeight={600}>
          neck
        </text>
        <text x={489} y={MID + 14} textAnchor="middle" fill="currentColor" fillOpacity={0.7} fontSize={13}>
          mixes scales
        </text>
        <text x={489} y={imgY + IMG + 24} textAnchor="middle" fill="currentColor" fillOpacity={0.6} fontSize={13}>
          later versions;
        </text>
        <text x={489} y={imgY + IMG + 42} textAnchor="middle" fill="currentColor" fillOpacity={0.6} fontSize={13}>
          not in YOLOv1
        </text>

        <Arrow x1={550} x2={590} />

        {/* Output tensor as a block */}
        <path d={`M${TX} ${TY} l${DX} ${DY} h${TS} l${-DX} ${-DY} Z`} fill={GREEN} fillOpacity={0.12} stroke={GREEN} strokeWidth={1.2} />
        <path d={`M${TX + TS} ${TY} l${DX} ${DY} v${TS} l${-DX} ${-DY} Z`} fill={GREEN} fillOpacity={0.2} stroke={GREEN} strokeWidth={1.2} />
        <rect x={TX} y={TY} width={TS} height={TS} fill={GREEN} fillOpacity={0.15} stroke={GREEN} strokeWidth={1.2} />
        <Grid x={TX} y={TY} size={TS} n={S} opacity={0.3} />
        <rect x={cellX} y={cellY} width={TC} height={TC} fill={AMBER} fillOpacity={0.55} stroke={AMBER} strokeWidth={2} />
        <text x={TX + TS / 2 + DX / 2} y={TY + DY - 28} textAnchor="middle" fill="currentColor" fontWeight={600}>
          S × S × (B·5 + C)
        </text>
        <text x={TX + TS / 2 + DX / 2} y={TY + DY - 10} textAnchor="middle" fill="currentColor" fillOpacity={0.6} fontSize={13}>
          7 × 7 × 30 in YOLOv1
        </text>

        <Arrow x1={800} x2={846} />
        <text x={823} y={MID - 12} textAnchor="middle" fill="currentColor" fillOpacity={0.7} fontSize={13}>
          98 boxes
        </text>

        {/* Threshold and NMS */}
        <rect x={852} y={MID - 52} width={136} height={104} rx={10} fill={PINK} fillOpacity={0.14} stroke={PINK} strokeWidth={1.3} />
        <text x={920} y={MID - 22} textAnchor="middle" fill="currentColor" fontWeight={600}>
          score =
        </text>
        <text x={920} y={MID - 4} textAnchor="middle" fill="currentColor" fontSize={13}>
          conf × class prob
        </text>
        <text x={920} y={MID + 18} textAnchor="middle" fill="currentColor" fontSize={13}>
          threshold,
        </text>
        <text x={920} y={MID + 36} textAnchor="middle" fill="currentColor" fontSize={13}>
          then NMS
        </text>

        <Arrow x1={994} x2={outX - 6} />

        {/* Detections */}
        <Scene x={outX} y={imgY} />
        <g fill="none" strokeWidth={2.2}>
          <rect x={outX + 12} y={imgY + 80} width={74} height={40} stroke={CYAN} />
          <rect x={outX + 96} y={imgY + 56} width={22} height={58} stroke={PINK} />
        </g>
        <rect x={outX + 12} y={imgY + 64} width={66} height={16} rx={3} fill={CYAN} />
        <text x={outX + 16} y={imgY + 76} fontSize={13} fontWeight={600} fill="#0b1020">
          car 0.86
        </text>
        <rect x={outX + 74} y={imgY + 40} width={76} height={16} rx={3} fill={PINK} />
        <text x={outX + 78} y={imgY + 52} fontSize={13} fontWeight={600} fill="#0b1020">
          person 0.79
        </text>
        <text x={outX + IMG / 2} y={imgY + IMG + 24} textAnchor="middle" fill="currentColor" fontWeight={600}>
          detections
        </text>
        <text x={outX + IMG / 2} y={imgY + IMG + 42} textAnchor="middle" fill="currentColor" fillOpacity={0.6} fontSize={13}>
          box, class, score
        </text>

        {/* Zoom from one cell to its vector */}
        <g stroke={AMBER} strokeDasharray="5 4" strokeOpacity={0.9}>
          <line x1={cellX} y1={cellY + TC} x2={VX} y2={VY} />
          <line x1={cellX + TC} y1={cellY + TC} x2={vecEnd} y2={VY} />
        </g>
        <text x={(VX + vecEnd) / 2} y={VY - 12} textAnchor="middle" fill="currentColor" fontSize={13}>
          one cell (row 4, column 2) = a vector of 2 · 5 + 20 = 30 numbers
        </text>

        {Array.from({ length: 10 }, (_, i) => (
          <g key={i}>
            <rect x={VX + i * BOX_W} y={VY} width={BOX_W} height={VH} fill={i < 5 ? AMBER : VIOLET} fillOpacity={0.22} stroke={i < 5 ? AMBER : VIOLET} />
            <text x={VX + i * BOX_W + BOX_W / 2} y={VY + 22} textAnchor="middle" fill="currentColor" fontSize={i % 5 === 4 ? 12 : 14}>
              {BOX_LABELS[i % 5]}
            </text>
          </g>
        ))}
        {CLASS_PROBS.map((p, i) => (
          <g key={i}>
            <rect x={vecBoxEnd + i * CLS_W} y={VY} width={CLS_W} height={VH} fill={GREEN} fillOpacity={0.08} stroke={GREEN} strokeOpacity={0.8} />
            <rect x={vecBoxEnd + i * CLS_W + 3} y={VY + VH - 2 - p * (VH - 4)} width={CLS_W - 6} height={p * (VH - 4)} fill={GREEN} fillOpacity={0.85} />
          </g>
        ))}
        <text x={vecBoxEnd + 6 * CLS_W + CLS_W / 2} y={VY + VH + 16} textAnchor="middle" fill={GREEN} fontSize={13} fontWeight={600}>
          car
        </text>

        <Brace x1={VX} x2={VX + 5 * BOX_W} y={VY + VH + 22} label="box 1" />
        <Brace x1={VX + 5 * BOX_W} x2={vecBoxEnd} y={VY + VH + 22} label="box 2" />
        <Brace x1={vecBoxEnd} x2={vecEnd} y={VY + VH + 22} label="20 class probabilities, shared by both boxes" />

        <g fill="currentColor" fillOpacity={0.7} fontSize={13}>
          <text x={20} y={VY + 4}>
            x, y: box center inside the cell (0 to 1)
          </text>
          <text x={20} y={VY + 22}>
            w, h: box size relative to the image
          </text>
          <text x={20} y={VY + 40}>
            conf: how sure there is an object,
          </text>
          <text x={20} y={VY + 58}>
            times the expected IoU
          </text>
        </g>
      </svg>
    </DiagramFrame>
  );
}
