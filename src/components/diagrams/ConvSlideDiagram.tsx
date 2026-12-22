import { DiagramFrame } from "../content/Layout";

const input = [
  [1, 1, 1, 3, 3, 3],
  [0, 1, 1, 3, 2, 3],
  [1, 0, 1, 2, 3, 3],
  [1, 1, 0, 3, 3, 2],
  [0, 1, 1, 3, 3, 3],
  [1, 0, 1, 2, 3, 3],
];
// A vertical-edge kernel: right column minus left column.
const kernel = [
  [-1, 0, 1],
  [-1, 0, 1],
  [-1, 0, 1],
];
const n = input.length;
const k = kernel.length;
const m = n - k + 1;
const output = Array.from({ length: m }, (_, i) =>
  Array.from({ length: m }, (_, j) => kernel.reduce((s, row, a) => s + row.reduce((t, kv, b) => t + input[i + a][j + b] * kv, 0), 0)),
);

// The highlighted window: top-left corner at row 1, column 1.
const wi = 1;
const wj = 1;
const fmt = (v: number) => (v < 0 ? `(−${-v})` : `${v}`);
const terms = kernel.flatMap((row, a) => row.map((kv, b) => `${input[wi + a][wj + b]}·${fmt(kv)}`));
const sum = output[wi][wj];

const C = 42;
const VIOLET = "#7c5cff";
const AMBER = "#fbbf24";

function Grid({
  x,
  y,
  data,
  fill,
  highlight,
}: {
  x: number;
  y: number;
  data: number[][];
  fill: string;
  highlight?: (i: number, j: number) => boolean;
}) {
  return (
    <g>
      {data.map((row, i) =>
        row.map((v, j) => {
          const on = highlight?.(i, j) ?? false;
          return (
            <g key={`${i}-${j}`}>
              <rect
                x={x + j * C}
                y={y + i * C}
                width={C}
                height={C}
                fill={on ? VIOLET : fill}
                fillOpacity={on ? 0.3 : 0.1}
                stroke="currentColor"
                strokeOpacity={0.3}
              />
              <text x={x + j * C + C / 2} y={y + i * C + C / 2 + 5} textAnchor="middle" fontSize={15} fill="currentColor" fontWeight={on ? 600 : 400}>
                {v < 0 ? `−${-v}` : v}
              </text>
            </g>
          );
        }),
      )}
    </g>
  );
}

export function ConvSlideDiagram() {
  const inX = 30;
  const inY = 70;
  const kX = 350;
  const kY = inY + (n * C - k * C) / 2;
  const oX = 560;
  const oY = inY + (n * C - m * C) / 2;
  return (
    <DiagramFrame caption="One position of the sliding window: multiply the 9 overlapping numbers, add them up, and write the sum into the matching cell of the feature map. Then move one pixel and repeat.">
      <svg
        viewBox="0 0 1000 420"
        className="h-auto w-full"
        role="img"
        aria-label={`A 6 by 6 input grid with a highlighted 3 by 3 window, a 3 by 3 vertical-edge kernel, and the 4 by 4 feature map. The window gives ${terms.join(" + ")} = ${sum}, written into the matching output cell. Output size is n − k + 1 = 6 − 3 + 1 = 4.`}
      >
        <g fontSize={15} fontWeight={600} fill="currentColor" textAnchor="middle">
          <text x={inX + (n * C) / 2} y={inY - 18}>{`Input image (${n} × ${n})`}</text>
          <text x={kX + (k * C) / 2} y={kY - 18}>{`Kernel (${k} × ${k})`}</text>
          <text x={oX + (m * C) / 2} y={oY - 18}>{`Feature map (${m} × ${m})`}</text>
        </g>

        <Grid x={inX} y={inY} data={input} fill="currentColor" highlight={(i, j) => i >= wi && i < wi + k && j >= wj && j < wj + k} />
        <rect x={inX + wj * C} y={inY + wi * C} width={k * C} height={k * C} fill="none" stroke={VIOLET} strokeWidth={3.5} rx={3} />

        <text x={(inX + n * C + kX) / 2} y={kY + (k * C) / 2 + 9} textAnchor="middle" fontSize={28} fill="currentColor" opacity={0.7}>
          ∗
        </text>
        <Grid x={kX} y={kY} data={kernel} fill={AMBER} />
        <rect x={kX} y={kY} width={k * C} height={k * C} fill="none" stroke={AMBER} strokeWidth={2.5} rx={3} />

        <text x={(kX + k * C + oX) / 2} y={kY + (k * C) / 2 + 9} textAnchor="middle" fontSize={28} fill="currentColor" opacity={0.7}>
          →
        </text>
        <Grid x={oX} y={oY} data={output} fill="currentColor" highlight={(i, j) => i === wi && j === wj} />
        <rect x={oX + wj * C} y={oY + wi * C} width={C} height={C} fill="none" stroke={VIOLET} strokeWidth={3.5} rx={3} />

        {/* output size note */}
        <g fill="currentColor">
          <rect x={770} y={oY} width={205} height={m * C} rx={14} fill={VIOLET} fillOpacity={0.08} stroke={VIOLET} strokeOpacity={0.5} />
          <text x={872} y={oY + 40} textAnchor="middle" fontSize={15} fontWeight={600}>
            Output size
          </text>
          <text x={872} y={oY + 78} textAnchor="middle" fontSize={17}>
            n − k + 1
          </text>
          <text x={872} y={oY + 110} textAnchor="middle" fontSize={17}>
            {`= ${n} − ${k} + 1 = ${m}`}
          </text>
          <text x={872} y={oY + 145} textAnchor="middle" fontSize={13} opacity={0.7}>
            no padding, stride 1
          </text>
        </g>

        {/* multiply and add */}
        <rect x={30} y={350} width={945} height={54} rx={14} fill={VIOLET} fillOpacity={0.1} stroke={VIOLET} strokeOpacity={0.5} />
        <text x={502} y={383} textAnchor="middle" fontSize={16} fill="currentColor">
          <tspan fontWeight={600}>Multiply and add: </tspan>
          {`${terms.join(" + ")} = ${sum}`}
        </text>
      </svg>
    </DiagramFrame>
  );
}
