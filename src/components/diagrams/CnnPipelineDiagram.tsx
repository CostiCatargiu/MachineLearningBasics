import { DiagramFrame } from "../content/Layout";

const VIOLET = "#7c5cff";
const CYAN = "#22d3ee";
const AMBER = "#fbbf24";
const GREEN = "#34d399";

const MID = 138; // vertical centre line of the network
const SCALE = 4; // pixels per feature-map cell

type Volume = { size: number; slabs: number; step: number; color: string; shape: string; name: string };

// The digit network of the lesson, block by block.
const volumes: Volume[] = [
  { size: 28, slabs: 1, step: 0, color: "currentColor", shape: "28×28×1", name: "input image" },
  { size: 24, slabs: 8, step: 6, color: VIOLET, shape: "24×24×8", name: "8 feature maps" },
  { size: 12, slabs: 8, step: 6, color: CYAN, shape: "12×12×8", name: "pooled" },
  { size: 8, slabs: 16, step: 4, color: VIOLET, shape: "8×8×16", name: "16 feature maps" },
  { size: 4, slabs: 16, step: 4, color: CYAN, shape: "4×4×16", name: "pooled" },
];

const ops = [
  { lines: ["conv 5×5", "8 filters"], params: "208 params" },
  { lines: ["max pool", "2×2"], params: "no params" },
  { lines: ["conv 5×5", "16 filters"], params: "3,216 params" },
  { lines: ["max pool", "2×2"], params: "no params" },
  { lines: ["flatten"], params: "" },
  { lines: ["dense", "+ softmax"], params: "2,570 params" },
];

const GAP = 82;
const BAR_W = 16;
const OUT_W = 22;

function layout() {
  let x = 24;
  const blocks = volumes.map((v) => {
    const side = v.size * SCALE;
    const depth = (v.slabs - 1) * v.step;
    const b = { ...v, x, side, depth, width: side + depth };
    x += b.width + GAP;
    return b;
  });
  const barX = x;
  x += BAR_W + GAP;
  const outX = x;
  return { blocks, barX, outX, width: x + OUT_W + 34 };
}

export function CnnPipelineDiagram() {
  const { blocks, barX, outX, width } = layout();
  const lefts = [...blocks.map((b) => b.x), barX, outX];
  const rights = [...blocks.map((b) => b.x + b.width), barX + BAR_W, outX + OUT_W];
  const outTop = MID - 90;
  const featureEnd = blocks[blocks.length - 1].x + blocks[blocks.length - 1].width;

  return (
    <DiagramFrame caption="The digit classifier of this lesson. Each convolution adds channels, each pooling halves the height and width; the last 256 numbers become 10 scores, one per digit.">
      <svg
        viewBox={`0 0 ${width} 282`}
        className="h-auto w-full max-sm:min-w-[720px]!"
        role="img"
        aria-label="CNN pipeline: a 28 by 28 by 1 input image, a 5 by 5 convolution with 8 filters gives 24 by 24 by 8, max pooling gives 12 by 12 by 8, a 5 by 5 convolution with 16 filters gives 8 by 8 by 16, max pooling gives 4 by 4 by 16, flattening gives 256 numbers, and a dense layer gives 10 scores."
        fontSize={16}
      >
        <defs>
          <marker id="cnnp-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 z" fill="currentColor" />
          </marker>
        </defs>

        {/* Stage brackets */}
        <g fill="none" stroke="currentColor" strokeOpacity={0.35}>
          <path d={`M${blocks[0].x} 44 v-8 H${featureEnd} v8`} />
          <path d={`M${barX - 6} 44 v-8 H${outX + OUT_W + 20} v8`} />
        </g>
        <g fill="currentColor" fillOpacity={0.7} textAnchor="middle" fontSize={15}>
          <text x={(blocks[0].x + featureEnd) / 2} y={26}>
            feature extraction: convolution, ReLU and pooling
          </text>
          <text x={(barX + outX + OUT_W + 14) / 2} y={26}>
            classification
          </text>
        </g>

        {/* Feature volumes as stacks of slabs, back to front */}
        {blocks.map((b, bi) => {
          const frontTop = MID - (b.side + b.depth) / 2 + b.depth;
          return (
            <g key={bi}>
              {Array.from({ length: b.slabs }, (_, i) => b.slabs - 1 - i).map((k) => (
                <g key={k}>
                  <rect x={b.x + k * b.step} y={frontTop - k * b.step} width={b.side} height={b.side} rx={2} style={{ fill: "var(--panel)" }} />
                  <rect
                    x={b.x + k * b.step}
                    y={frontTop - k * b.step}
                    width={b.side}
                    height={b.side}
                    rx={2}
                    fill={b.color}
                    fillOpacity={bi === 0 ? 0.06 : 0.22}
                    stroke={b.color}
                    strokeOpacity={bi === 0 ? 0.6 : 0.9}
                    strokeWidth={1.2}
                  />
                </g>
              ))}
              {bi === 0 && (
                <path
                  d={`M${b.x + 30} ${frontTop + 29} H${b.x + 82} L${b.x + 50} ${frontTop + 88}`}
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity={0.85}
                  strokeWidth={9}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}
              <text x={b.x + b.width / 2} y={250} textAnchor="middle" fill="currentColor" fontWeight={600}>
                {b.shape}
              </text>
              <text x={b.x + b.width / 2} y={271} textAnchor="middle" fill="currentColor" fillOpacity={0.65} fontSize={14}>
                {b.name}
              </text>
            </g>
          );
        })}

        {/* Flattened vector of 256 numbers */}
        <rect x={barX} y={MID - 80} width={BAR_W} height={160} rx={2} fill={AMBER} fillOpacity={0.22} stroke={AMBER} strokeWidth={1.2} />
        {Array.from({ length: 15 }, (_, i) => (
          <line key={i} x1={barX} x2={barX + BAR_W} y1={MID - 80 + (i + 1) * 10} y2={MID - 80 + (i + 1) * 10} stroke={AMBER} strokeOpacity={0.5} />
        ))}
        <text x={barX + BAR_W / 2} y={250} textAnchor="middle" fill="currentColor" fontWeight={600}>
          256
        </text>
        <text x={barX + BAR_W / 2} y={271} textAnchor="middle" fill="currentColor" fillOpacity={0.65} fontSize={14}>
          vector
        </text>

        {/* 10 output scores, one per digit; the drawn 7 wins */}
        {Array.from({ length: 10 }, (_, d) => (
          <g key={d}>
            <rect
              x={outX}
              y={outTop + d * 18}
              width={OUT_W}
              height={18}
              fill={GREEN}
              fillOpacity={d === 7 ? 0.75 : 0.14}
              stroke={GREEN}
              strokeWidth={1}
            />
            <text x={outX + OUT_W + 8} y={outTop + d * 18 + 14} fill="currentColor" fillOpacity={d === 7 ? 1 : 0.65} fontSize={13} fontWeight={d === 7 ? 700 : 400}>
              {d}
            </text>
          </g>
        ))}
        <text x={outX + OUT_W / 2} y={250} textAnchor="middle" fill="currentColor" fontWeight={600}>
          10
        </text>
        <text x={outX + OUT_W / 2} y={271} textAnchor="middle" fill="currentColor" fillOpacity={0.65} fontSize={14}>
          scores
        </text>

        {/* Arrows with the operation above and its parameter count below */}
        {ops.map((op, i) => {
          const x1 = rights[i] + 10;
          const x2 = lefts[i + 1] - 10;
          const cx = (x1 + x2) / 2;
          return (
            <g key={i}>
              <line x1={x1} y1={MID} x2={x2} y2={MID} stroke="currentColor" strokeWidth={1.5} markerEnd="url(#cnnp-arrow)" />
              {op.lines.map((l, j) => (
                <text key={j} x={cx} y={MID - 12 - (op.lines.length - 1 - j) * 18} textAnchor="middle" fill="currentColor" fontSize={15}>
                  {l}
                </text>
              ))}
              {op.params &&
                op.params.split(" ").map((w, j) => (
                  <text key={`p${j}`} x={cx} y={MID + 26 + j * 18} textAnchor="middle" fill="currentColor" fillOpacity={0.65} fontSize={14}>
                    {w}
                  </text>
                ))}
            </g>
          );
        })}
      </svg>
    </DiagramFrame>
  );
}
