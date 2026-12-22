import { DiagramFrame } from "../content/Layout";

// Example YOLO-seg masks on an 8 x 8 grid: 3 prototypes (a real model has 32) mixed by each object's coefficients.
const N = 8;
const CELL = 12;
const G = N * CELL;
const range = [...Array(N).keys()];
const proto: ((x: number, y: number) => number)[] = [
  (x: number) => (3.5 - x) / 3.5, // positive on the left
  (x: number, y: number) => (3.5 - y) / 3.5, // positive at the top
  (x: number, y: number) =>
    2 * Math.exp(-((x - 5) ** 2 + (y - 5) ** 2) / 4) - 1, // a blob at (5, 5)
];
const PROTO_NAMES = ["P1: left", "P2: top", "P3: blob"];

type Obj = {
  name: string;
  c: number[];
  box: [number, number, number, number];
  color: string;
};
const OBJECTS: Obj[] = [
  { name: "Object A", c: [2, 2, 0], box: [0, 0, 6, 6], color: "#22d3ee" },
  { name: "Object B", c: [0, 0, 3], box: [3, 3, 8, 8], color: "#f472b6" },
];

const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));
const maskOf = (o: Obj) =>
  range.map((y) =>
    range.map((x) => {
      const inBox =
        x >= o.box[0] && x < o.box[2] && y >= o.box[1] && y < o.box[3];
      const m = sigmoid(o.c.reduce((s, ci, i) => s + ci * proto[i](x, y), 0));
      return inBox && m > 0.5;
    }),
  );
const MASKS = OBJECTS.map(maskOf);
const COUNTS = MASKS.map((m) => m.flat().filter(Boolean).length);

function Grid({
  x0,
  y0,
  value,
}: {
  x0: number;
  y0: number;
  value: (x: number, y: number) => { fill: string; opacity: number };
}) {
  return (
    <g>
      {range.flatMap((y) =>
        range.map((x) => {
          const v = value(x, y);
          return (
            <rect
              key={`${x}-${y}`}
              x={x0 + x * CELL}
              y={y0 + y * CELL}
              width={CELL}
              height={CELL}
              fill={v.fill}
              fillOpacity={v.opacity}
            />
          );
        }),
      )}
      <rect
        x={x0}
        y={y0}
        width={G}
        height={G}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.4}
      />
    </g>
  );
}

const PX = [12, 132, 252];
const OX = [12, 192];

/** How YOLO-seg builds a mask: shared prototype masks, mixed by each object's coefficients, then cropped to its box. */
export function ProtoMaskDiagram() {
  return (
    <DiagramFrame
      caption={`Example values. Top: 3 prototype masks for the whole image (violet positive, pink negative); a real YOLOv8 head has 32. Bottom: each object mixes them with its own coefficients, applies the sigmoid, keeps the pixels above 0.5 and crops to its box (dashed).`}
    >
      {/* Nested so the phone rule that gives static diagrams a minimum width (and a sideways scroll) does not apply: this one fits 390 px. */}
      <div>
        <div>
          <svg
            viewBox="0 0 360 400"
            className="mx-auto h-auto w-full max-w-md"
            role="img"
            aria-label={`Three prototype masks on an 8 by 8 grid: positive on the left, positive at the top, and a blob at the bottom right. Object A uses coefficients 2, 2, 0 and gets a triangle of ${COUNTS[0]} pixels in the top-left part of its box. Object B uses coefficients 0, 0, 3 and gets the blob of ${COUNTS[1]} pixels inside its box at the bottom right.`}
          >
            <text
              x={12}
              y={18}
              fontSize={14}
              fontWeight={700}
              fill="currentColor"
            >
              Once per image: prototypes
            </text>
            {proto.map((p, i) => (
              <g key={i}>
                <Grid
                  x0={PX[i]}
                  y0={30}
                  value={(x, y) => ({
                    fill: p(x, y) >= 0 ? "#7c5cff" : "#f472b6",
                    opacity: Math.round(Math.abs(p(x, y)) * 70) / 100,
                  })}
                />
                <text
                  x={PX[i] + G / 2}
                  y={144}
                  textAnchor="middle"
                  fontSize={13}
                  fill="currentColor"
                >
                  {PROTO_NAMES[i]}
                </text>
              </g>
            ))}
            <line
              x1={12}
              x2={348}
              y1={160}
              y2={160}
              stroke="currentColor"
              strokeOpacity={0.15}
            />
            <text
              x={12}
              y={182}
              fontSize={14}
              fontWeight={700}
              fill="currentColor"
            >
              Per object: mix, sigmoid, crop to box
            </text>
            {OBJECTS.map((o, k) => {
              const x0 = OX[k];
              return (
                <g key={o.name}>
                  <text
                    x={x0}
                    y={206}
                    fontSize={13}
                    fontWeight={600}
                    fill="currentColor"
                  >
                    {`${o.name}: c = (${o.c.join(", ")})`}
                  </text>
                  <Grid
                    x0={x0}
                    y0={216}
                    value={(x, y) => ({
                      fill: o.color,
                      opacity: MASKS[k][y][x] ? 0.75 : 0,
                    })}
                  />
                  <rect
                    x={x0 + o.box[0] * CELL}
                    y={216 + o.box[1] * CELL}
                    width={(o.box[2] - o.box[0]) * CELL}
                    height={(o.box[3] - o.box[1]) * CELL}
                    fill="none"
                    stroke={o.color}
                    strokeWidth={2}
                    strokeDasharray="5 3"
                  />
                  <text
                    x={x0}
                    y={330}
                    fontSize={13}
                    fill="currentColor"
                    opacity={0.8}
                  >
                    {`${COUNTS[k]} mask pixels`}
                  </text>
                </g>
              );
            })}
            <text
              x={12}
              y={362}
              fontSize={13}
              fill="currentColor"
              opacity={0.8}
            >
              mask = sigmoid(c1·P1 + c2·P2 + c3·P3),
            </text>
            <text
              x={12}
              y={382}
              fontSize={13}
              fill="currentColor"
              opacity={0.8}
            >
              kept above 0.5 and inside the box
            </text>
          </svg>
        </div>
      </div>
    </DiagramFrame>
  );
}
