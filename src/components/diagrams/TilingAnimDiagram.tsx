"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

// Frame 1920 × 1080 drawn at scale 1/4 (480 × 270). Tiles of 640 with 128 px overlap: x starts 0, 512, 1024, 1280; y starts 0, 440.
const S = 4;
const FX = 20;
const FY = 46;
const FW = 1920 / S;
const FH = 1080 / S;
const XS = [0, 512, 1024, 1280];
const YS = [0, 440];
const TILE = 640;
// a person 30 px tall inside the overlap of the tiles starting at x = 1024 (1024 to 1664) and x = 1280 (1280 to 1920)
const PERSON = { x: 1300, y: 400, w: 14, h: 30 };
const TA = 1024;
const TB = 1280;
const COLORS = ["#7c5cff", "#22d3ee", "#f472b6", "#fbbf24"];
const CYAN = "#22d3ee";
const GREEN = "#34d399";

const PX = 540;
const PY = 46;
const PS = 140; // each tile drawn 140 units wide, side by side

const steps: AnimStep[] = [
  { label: "A 1920 × 1080 camera frame. The person on the right is 30 pixels tall, about the size of a pistol seen by a ceiling camera.", ms: 2400 },
  { label: "Resized to 640 × 360 for the network, everything shrinks by 3: the person becomes 30 × 640 / 1920 = 10 pixels, too small to detect reliably.", ms: 2800 },
  { label: "Instead, cut the frame into 640 × 640 tiles that overlap by 128 pixels: steps of 640 − 128 = 512, with the last tile moved back to end at the edge.", ms: 2800 },
  { label: "That gives starts x = 0, 512, 1024, 1280 and y = 0, 440: 4 × 2 = 8 tiles. Each goes to the network at its own size, so nothing is shrunk.", ms: 2800 },
  { label: "Inside its tile the person keeps all 30 pixels, three times the height it had after resizing the whole frame.", ms: 2600 },
  { label: "The person stands in the overlap of two tiles, so both detect it: two boxes for one person.", ms: 2600 },
  { label: "Each box is shifted back by its tile's start: 276 + 1024 = 1300 and 20 + 1280 = 1300. Both land on the same place in the frame.", ms: 3000 },
  { label: "Merging keeps one box per object. The cost: 8 tile runs, plus 1 on the full frame for large objects, so 9 times the time of one run.", ms: 3200 },
];

const q = (v: number) => Math.round(v / S);

export function TilingAnimDiagram() {
  return (
    <AnimatedDiagram
      phoneScroll
      title="Tiling a large frame"
      steps={steps}
      ariaLabel="A 1920 by 1080 frame resized to 640 shrinks a 30 pixel person to 10 pixels. Cutting the frame into eight overlapping 640 pixel tiles keeps the person at 30 pixels; two tiles detect it and the duplicate boxes are merged into one."
    >
      {(s) => {
        const resized = s === 1;
        const showTiles = s >= 2;
        const pX = FX + q(PERSON.x);
        const pY = FY + q(PERSON.y);
        const pW = q(PERSON.w);
        const pH = q(PERSON.h);
        return (
          <svg viewBox="0 0 840 360" className="mx-auto h-auto w-full max-w-4xl" fill="none">
            <text x={FX} y={30} fontSize={15} fill="currentColor" fontWeight={600}>
              {resized ? "Frame resized to 640 × 360" : "Camera frame, 1920 × 1080"}
            </text>
            <g style={{ transform: resized ? "scale(0.3333)" : "scale(1)", transformOrigin: "0px 0px" }}>
              <rect x={FX} y={FY} width={FW} height={FH} rx={4} fill="currentColor" fillOpacity={0.07} stroke="currentColor" strokeOpacity={0.4} />
              <rect x={FX} y={FY + 75} width={FW} height={22} fill="currentColor" fillOpacity={0.12} />
              <rect x={FX} y={FY + 190} width={FW} height={20} fill="currentColor" fillOpacity={0.12} />
              <rect x={FX + 147} y={FY} width={22} height={FH} fill="currentColor" fillOpacity={0.12} />
              {[60, 120, 230, 330, 420].map((x, i) => (
                <rect key={x} x={FX + x} y={FY + (i % 2 ? 80 : 194)} width={10} height={5} rx={1} fill={COLORS[i % 4]} />
              ))}
              <rect x={pX} y={pY} width={pW} height={pH} rx={2} fill={CYAN} />
            </g>
            <g opacity={resized ? 1 : 0}>
              <line x1={FX + 172} y1={FY + 60} x2={FX + 240} y2={FY + 60} stroke="currentColor" strokeOpacity={0.5} />
              <text x={FX + 186} y={FY + 52} fontSize={14} fill="currentColor">
                ÷ 3
              </text>
              <text x={FX + 250} y={FY + 65} fontSize={15} fill="currentColor" className="text-[#f87171]" fontWeight={600}>
                person: 30 → 10 px
              </text>
            </g>

            {XS.flatMap((x, i) =>
              YS.map((y, j) => {
                const idx = j * XS.length + i;
                const holdsPerson = j === 0 && (x === TA || x === TB);
                const op = !showTiles ? 0 : s >= 4 && !holdsPerson ? 0.25 : 1;
                return (
                  <rect
                    key={`${x}-${y}`}
                    x={FX + q(x) + 2}
                    y={FY + q(y) + 2}
                    width={q(TILE) - 4}
                    height={q(TILE) - 4}
                    stroke={COLORS[idx % 4]}
                    strokeWidth={2}
                    strokeDasharray="7 4"
                    fill={COLORS[idx % 4]}
                    fillOpacity={s === 3 ? 0.08 : 0}
                    opacity={op}
                  />
                );
              }),
            )}

            <rect x={pX - 3} y={pY - 3} width={pW + 6} height={pH + 6} stroke={COLORS[2]} strokeWidth={2} opacity={s === 6 ? 1 : 0} />
            <rect x={pX - 6} y={pY - 6} width={pW + 12} height={pH + 12} stroke={COLORS[3]} strokeWidth={2} opacity={s === 6 ? 1 : 0} />
            <rect x={pX - 4} y={pY - 4} width={pW + 8} height={pH + 8} stroke={GREEN} strokeWidth={3} opacity={s >= 7 ? 1 : 0} />
            <text x={FX} y={FY + FH + 30} fontSize={14} fill="currentColor">
              {s === 2
                ? "step = 640 − 128 = 512 pixels"
                : s >= 3 && s <= 6
                  ? "x starts 0, 512, 1024, 1280; y starts 0, 440: 8 tiles"
                  : s >= 7
                    ? "8 tile runs + 1 full-frame run = 9 runs per frame"
                    : ""}
            </text>

            <g opacity={s >= 4 ? 1 : 0}>
              <text x={PX} y={30} fontSize={15} fill="currentColor" fontWeight={600}>
                {s === 4 ? "Inside the tile at x = 1024" : "Both tiles that hold the person"}
              </text>
              {[TA, TB].map((tx, i) => {
                const show = i === 0 || s >= 5;
                const ox = PX + i * (PS + 20);
                const oy = PY + 10;
                const lx = PERSON.x - tx; // person position inside the tile, in tile pixels
                // a 160 × 160 crop of the tile centred on the person, drawn PS units wide
                const c0x = lx - 73;
                const c0y = PERSON.y - 65;
                const z = PS / 160;
                const color = i === 0 ? COLORS[2] : COLORS[3];
                const bx = ox + Math.round((lx - c0x) * z);
                const by = oy + Math.round((PERSON.y - c0y) * z);
                const w = Math.round(PERSON.w * z);
                const h = Math.round(PERSON.h * z);
                return (
                  <g key={tx} opacity={show ? 1 : 0}>
                    <rect x={ox} y={oy} width={PS} height={PS} rx={4} fill="currentColor" fillOpacity={0.06} stroke={color} strokeWidth={2} strokeDasharray="7 4" />
                    <rect x={bx} y={by} width={w} height={h} rx={2} fill={CYAN} />
                    <rect x={bx - 4} y={by - 4} width={w + 8} height={h + 8} stroke={color} strokeWidth={2.5} opacity={s >= 5 ? 1 : 0} />
                    <text x={ox} y={oy + PS + 20} fontSize={13} fill="currentColor">
                      tile x = {tx}
                    </text>
                    <text x={ox} y={oy + PS + 38} fontSize={13} fill="currentColor" opacity={0.8}>
                      box at x = {lx}
                    </text>
                  </g>
                );
              })}
              <text x={PX} y={PY + PS + 80} fontSize={13} fill="currentColor" opacity={0.75}>
                160 × 160 px around the person, zoomed
              </text>
              <text x={PX} y={PY + PS + 106} fontSize={15} fill="currentColor" className="text-[#34d399]" fontWeight={600}>
                person: 30 px tall, as in the frame
              </text>
            </g>
          </svg>
        );
      }}
    </AnimatedDiagram>
  );
}
