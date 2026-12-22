import { DiagramFrame } from "../content/Layout";

// Left: np.arange(12).reshape(3, 4) with its two axes and one element picked out.
// Right: a batch of color images, shape (N, H, W, C) = (32, 224, 224, 3), three of them drawn.
const VIOLET = "#7c5cff";
const CYAN = "#22d3ee";
const AMBER = "#fbbf24";
const CHANNELS = ["#f472b6", "#34d399", "#22d3ee"];

const CELL_W = 48;
const CELL_H = 36;
const GX = 78;
const GY = 82;
const PICK = { r: 1, c: 2 };

const IMG = 58;
const IMG_X = [44, 134, 224];
const IMG_Y = 84;

/** What a NumPy shape means: a (rows, columns) table and a batch of images (N, H, W, C). */
export function ArrayShapesDiagram() {
  return (
    <DiagramFrame caption="A shape lists the length of every axis, from the outside in. Axis 0 is the first number of the shape: the rows of a table, the images of a batch.">
      <div
        role="img"
        aria-label="Two pictures. Left: a table of 3 rows and 4 columns holding 0 to 11, shape (3, 4). Axis 0 runs down the rows, axis 1 across the columns. X[1, 2] picks row 1, column 2, the value 6. Right: a batch of color images with shape (32, 224, 224, 3). N counts the images, H the pixel rows, W the pixel columns and C the 3 color layers. x[0] is the first image, shape (224, 224, 3)."
        className="grid items-start gap-4 sm:grid-cols-2"
      >
        <svg viewBox="0 0 340 262" className="mx-auto h-auto w-full max-w-[22rem]" aria-hidden>
          <text x={10} y={22} fill="currentColor" fontSize={17} fontWeight={700}>
            A table: shape (3, 4)
          </text>
          <text x={GX} y={50} fill={CYAN} fontSize={14} fontWeight={600}>
            axis 1: 4 columns
          </text>
          <line x1={GX} y1={60} x2={GX + 4 * CELL_W - 6} y2={60} stroke={CYAN} strokeWidth={2} />
          <path d={`M${GX + 4 * CELL_W - 6} 55 L${GX + 4 * CELL_W + 2} 60 L${GX + 4 * CELL_W - 6} 65 Z`} fill={CYAN} />
          <line x1={58} y1={GY} x2={58} y2={GY + 3 * CELL_H - 6} stroke={VIOLET} strokeWidth={2} />
          <path d={`M53 ${GY + 3 * CELL_H - 6} L58 ${GY + 3 * CELL_H + 2} L63 ${GY + 3 * CELL_H - 6} Z`} fill={VIOLET} />
          <text x={44} y={GY + 54} fill={VIOLET} fontSize={14} fontWeight={600} textAnchor="middle" transform={`rotate(-90 44 ${GY + 54})`}>
            axis 0: 3 rows
          </text>
          {Array.from({ length: 12 }, (_, k) => {
            const r = Math.floor(k / 4);
            const c = k % 4;
            const pick = r === PICK.r && c === PICK.c;
            return (
              <g key={k}>
                <rect
                  x={GX + c * CELL_W}
                  y={GY + r * CELL_H}
                  width={CELL_W - 4}
                  height={CELL_H - 4}
                  rx={5}
                  fill={pick ? AMBER : "currentColor"}
                  fillOpacity={pick ? 0.35 : 0.06}
                  stroke={pick ? AMBER : "currentColor"}
                  strokeOpacity={pick ? 1 : 0.3}
                  strokeWidth={pick ? 2.5 : 1}
                />
                <text x={GX + c * CELL_W + (CELL_W - 4) / 2} y={GY + r * CELL_H + 22} textAnchor="middle" fill="currentColor" fontSize={15} fontWeight={pick ? 700 : 400}>
                  {k}
                </text>
              </g>
            );
          })}
          {[0, 1, 2].map((r) => (
            <text key={r} x={GX + 4 * CELL_W + 6} y={GY + r * CELL_H + 22} fill="currentColor" fontSize={13} opacity={0.6}>
              {`row ${r}`}
            </text>
          ))}
          <text x={10} y={214} fill={AMBER} fontSize={15} fontWeight={700}>
            X[1, 2] = 6
          </text>
          <text x={10} y={236} fill="currentColor" fontSize={14}>
            row 1, column 2 (Python counts from 0)
          </text>
          <text x={10} y={256} fill="currentColor" fontSize={14} opacity={0.75}>
            X[1] is the whole row: [4, 5, 6, 7]
          </text>
        </svg>

        <svg viewBox="0 0 340 262" className="mx-auto h-auto w-full max-w-[22rem]" aria-hidden>
          <text x={10} y={22} fill="currentColor" fontSize={17} fontWeight={700}>
            A batch of color images
          </text>
          <text x={10} y={44} fill="currentColor" fontSize={14}>
            shape (N, H, W, C) = (32, 224, 224, 3)
          </text>
          {IMG_X.map((x, i) => (
            <g key={i}>
              <text x={x + 14} y={IMG_Y - 6} fill="currentColor" fontSize={13} fontWeight={600} opacity={0.8}>
                {`x[${i}]`}
              </text>
              {[2, 1, 0].map((ch) => (
                <rect
                  key={ch}
                  x={x + ch * 7}
                  y={IMG_Y + (2 - ch) * 7}
                  width={IMG}
                  height={IMG}
                  rx={3}
                  fill={CHANNELS[ch]}
                  fillOpacity={0.22}
                  stroke={CHANNELS[ch]}
                  strokeWidth={1.5}
                />
              ))}
              {[1, 2, 3].map((g) => (
                <g key={g} stroke="currentColor" strokeOpacity={0.2}>
                  <line x1={x + (g * IMG) / 4} y1={IMG_Y + 14} x2={x + (g * IMG) / 4} y2={IMG_Y + 14 + IMG} />
                  <line x1={x} y1={IMG_Y + 14 + (g * IMG) / 4} x2={x + IMG} y2={IMG_Y + 14 + (g * IMG) / 4} />
                </g>
              ))}
            </g>
          ))}
          <text x={312} y={IMG_Y + 50} fill="currentColor" fontSize={18} fontWeight={700} opacity={0.6}>
            …
          </text>
          {/* H and W on the first image */}
          <line x1={34} y1={IMG_Y + 14} x2={34} y2={IMG_Y + 14 + IMG} stroke={VIOLET} strokeWidth={2} />
          <text x={20} y={IMG_Y + 48} fill={VIOLET} fontSize={14} fontWeight={700} textAnchor="middle">
            H
          </text>
          <line x1={44} y1={IMG_Y + 82} x2={44 + IMG} y2={IMG_Y + 82} stroke={CYAN} strokeWidth={2} />
          <text x={44 + IMG / 2} y={IMG_Y + 100} fill={CYAN} fontSize={14} fontWeight={700} textAnchor="middle">
            W
          </text>
          <text x={134} y={IMG_Y + 100} fill="currentColor" fontSize={13}>
            <tspan fill={CHANNELS[0]} fontWeight={700}>R</tspan>, <tspan fill={CHANNELS[1]} fontWeight={700}>G</tspan>, <tspan fill={CHANNELS[2]} fontWeight={700}>B</tspan>: C = 3 layers
          </text>
          <path d={`M44 ${IMG_Y + 116} v6 H${300} v-6`} fill="none" stroke={AMBER} strokeWidth={2} />
          <text x={172} y={IMG_Y + 140} fill={AMBER} fontSize={14} fontWeight={700} textAnchor="middle">
            N = 32 images (3 drawn)
          </text>
          <text x={10} y={256} fill="currentColor" fontSize={14} opacity={0.75}>
            x[0] is one image: shape (224, 224, 3)
          </text>
        </svg>
      </div>
    </DiagramFrame>
  );
}
