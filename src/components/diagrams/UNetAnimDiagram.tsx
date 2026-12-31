"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

const SIZES = [128, 64, 32, 16, 8];
const CHANNELS = [64, 128, 256, 512, 1024];
const VIOLET = "#7c5cff";
const CYAN = "#22d3ee";
const PINK = "#f472b6";
const AMBER = "#fbbf24";

const H = [104, 64, 40, 26, 18];
const W = [10, 13, 16, 20, 26];
const CY = [74, 140, 196, 240, 276];
const ENC_X = [104, 172, 240, 308];
const BOT_X = 376;
const DEC_X = [648, 580, 512, 444];
const IMG = { x: 14, y: 30, s: 70 };
const OUT = { x: 700, y: 30, s: 70 };

// Order of appearance: 0 input, 1..4 encoder levels, 5 bottleneck, 6..9 decoder levels 4..1, 10 output.
const steps: AnimStep[] = [
  { label: `Input: a ${SIZES[0]} × ${SIZES[0]} grey image with 1 channel, here a few cells under a microscope.`, ms: 2200 },
  { label: `Encoder level 1: two 3 × 3 convolutions give ${SIZES[0]} × ${SIZES[0]} × ${CHANNELS[0]}. A copy is kept for the way back up.`, ms: 2400 },
  { label: `Level 2: 2 × 2 max pooling halves the size to ${SIZES[1]} × ${SIZES[1]}, and the convolutions double the channels to ${CHANNELS[1]}.` },
  { label: `Level 3: ${SIZES[2]} × ${SIZES[2]} × ${CHANNELS[2]}. Each cell now sees a larger part of the image, but the edges get blurry.` },
  { label: `Level 4: ${SIZES[3]} × ${SIZES[3]} × ${CHANNELS[3]}. Every level keeps its copy for a skip connection.` },
  { label: `Bottleneck: ${SIZES[4]} × ${SIZES[4]} × ${CHANNELS[4]}. Only ${SIZES[4] * SIZES[4]} cells for ${SIZES[0] * SIZES[0]} pixels: it knows what is there, not where the edges are.`, ms: 2800 },
  { label: `Up to ${SIZES[3]} × ${SIZES[3]}: the skip connection brings the copy from level 4, so ${CHANNELS[3]} + ${CHANNELS[3]} = ${2 * CHANNELS[3]} channels go back down to ${CHANNELS[3]}.`, ms: 2800 },
  { label: `Up to ${SIZES[2]} × ${SIZES[2]}: ${CHANNELS[2]} + ${CHANNELS[2]} channels from the skip, then ${CHANNELS[2]}. Detail from the encoder sharpens the edges.`, ms: 2400 },
  { label: `Up to ${SIZES[1]} × ${SIZES[1]}: ${CHANNELS[1]} + ${CHANNELS[1]} channels, then ${CHANNELS[1]}.` },
  { label: `Back to ${SIZES[0]} × ${SIZES[0]}: ${CHANNELS[0]} + ${CHANNELS[0]} channels, then ${CHANNELS[0]}. The finest copy restores the exact outlines.`, ms: 2400 },
  { label: `A 1 × 1 convolution turns the ${CHANNELS[0]} channels into one score per class at every pixel: a ${SIZES[0]} × ${SIZES[0]} mask.`, ms: 3200 },
];

const CELLS = [
  { cx: 22, cy: 24, r: 14 },
  { cx: 50, cy: 22, r: 10 },
  { cx: 40, cy: 50, r: 13 },
];

function Picture({ x, y, s, mask, opacity }: { x: number; y: number; s: number; mask: boolean; opacity: number }) {
  return (
    <g opacity={opacity} style={{ transition: "opacity 0.6s" }}>
      <rect x={x} y={y} width={s} height={s} rx={4} fill="currentColor" fillOpacity={mask ? 0.04 : 0.12} stroke="currentColor" strokeOpacity={0.4} />
      {CELLS.map((c, i) => (
        <circle
          key={i}
          cx={x + c.cx}
          cy={y + c.cy}
          r={c.r}
          fill={mask ? CYAN : "currentColor"}
          fillOpacity={mask ? 0.75 : 0.3}
          stroke={mask ? CYAN : "currentColor"}
          strokeOpacity={mask ? 1 : 0.55}
          strokeWidth={mask ? 2 : 1.5}
        />
      ))}
    </g>
  );
}

function Block({ x, level, color, state, label }: { x: number; level: number; color: string; state: "hidden" | "on" | "now"; label: string }) {
  const h = H[level];
  const w = W[level];
  return (
    <g opacity={state === "hidden" ? 0.12 : 1}>
      <rect x={x - w / 2} y={CY[level] - h / 2} width={w} height={h} rx={2} fill={color} fillOpacity={state === "now" ? 0.6 : 0.3} stroke={color} strokeWidth={state === "now" ? 3 : 1.5} />
      <text x={x} y={CY[level] + h / 2 + 15} textAnchor="middle" fontSize={13} fill="currentColor" opacity={state === "hidden" ? 0 : 0.85}>
        {label}
      </text>
    </g>
  );
}

/** U-Net on a 128 × 128 image: the encoder shrinks it level by level, the decoder grows it back with skip connections. */
export function UNetAnimDiagram() {
  return (
    <AnimatedDiagram
      phoneScroll
      title="U-Net: down, across and up"
      steps={steps}
      ariaLabel="Animation: a 128 by 128 grey image goes down the encoder of a U-Net: 128 by 128 with 64 channels, 64 by 64 with 128, 32 by 32 with 256, 16 by 16 with 512, and an 8 by 8 bottleneck with 1024 channels. The decoder goes back up to 16, 32, 64 and 128 pixels. At each level a skip connection brings the encoder's copy across and doubles the channels before the convolutions reduce them. A 1 by 1 convolution gives the final mask."
      caption="Encoder on the left (violet), bottleneck at the bottom (pink), decoder on the right (cyan). Dashed arrows are the skip connections. A label such as 64², 128 means 64 × 64 pixels with 128 channels."
    >
      {(s) => {
        const encState = (l: number) => (s === l + 1 ? "now" : s > l + 1 ? "on" : "hidden");
        const decState = (l: number) => {
          const at = 9 - l; // level 3 at step 6, level 0 at step 9
          return s === at ? "now" : s > at ? "on" : "hidden";
        };
        const skipOn = (l: number) => s >= 9 - l;
        const skipNow = (l: number) => s === 9 - l;
        return (
          <svg viewBox="0 0 784 312" className="mx-auto h-auto w-full max-w-4xl">
            <defs>
              <marker id="unet-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M0 0 L10 5 L0 10 z" fill="currentColor" opacity={0.6} />
              </marker>
              <marker id="unet-skip" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M0 0 L10 5 L0 10 z" fill={AMBER} />
              </marker>
            </defs>

            <Picture x={IMG.x} y={IMG.y} s={IMG.s} mask={false} opacity={1} />
            <text x={IMG.x + IMG.s / 2} y={IMG.y + IMG.s + 16} textAnchor="middle" fontSize={13} fill="currentColor" opacity={0.85}>
              input
            </text>
            <line x1={IMG.x + IMG.s + 3} y1={CY[0]} x2={ENC_X[0] - W[0] / 2 - 3} y2={CY[0]} stroke="currentColor" strokeOpacity={0.5} strokeWidth={1.5} markerEnd="url(#unet-arrow)" opacity={s >= 1 ? 1 : 0} />

            {/* Skip connections, drawn first so the blocks sit on top. */}
            {[0, 1, 2, 3].map((l) => {
              const y = CY[l] - H[l] / 2 + 8;
              return (
                <line
                  key={`skip${l}`}
                  x1={ENC_X[l] + W[l] / 2 + 3}
                  y1={y}
                  x2={DEC_X[l] - W[l] / 2 - 4}
                  y2={y}
                  stroke={AMBER}
                  strokeWidth={skipNow(l) ? 3 : 2}
                  strokeDasharray="6 5"
                  markerEnd="url(#unet-skip)"
                  opacity={skipOn(l) ? 1 : s >= l + 1 ? 0.25 : 0}
                />
              );
            })}

            {/* Down arrows (pooling) and up arrows (upsampling). */}
            {[0, 1, 2, 3].map((l) => {
              const fromX = ENC_X[l];
              const toX = l < 3 ? ENC_X[l + 1] : BOT_X;
              const upFromX = l < 3 ? DEC_X[l + 1] : BOT_X;
              const upToX = DEC_X[l];
              return (
                <g key={`ar${l}`}>
                  <line x1={fromX + W[l] / 2 + 2} y1={CY[l] + H[l] / 4} x2={toX - W[l + 1] / 2 - 4} y2={CY[l + 1]} stroke="currentColor" strokeOpacity={0.5} strokeWidth={1.5} markerEnd="url(#unet-arrow)" opacity={s >= l + 2 ? 1 : 0} />
                  <line x1={upFromX + W[l + 1] / 2 + 2} y1={CY[l + 1]} x2={upToX - W[l] / 2 - 4} y2={CY[l] + H[l] / 4} stroke="currentColor" strokeOpacity={0.5} strokeWidth={1.5} markerEnd="url(#unet-arrow)" opacity={s >= 9 - l ? 1 : 0} />
                </g>
              );
            })}

            {ENC_X.map((x, l) => (
              <Block key={`e${l}`} x={x} level={l} color={VIOLET} state={encState(l)} label={`${SIZES[l]}², ${CHANNELS[l]}`} />
            ))}
            <Block x={BOT_X} level={4} color={PINK} state={s === 5 ? "now" : s > 5 ? "on" : "hidden"} label={`${SIZES[4]}², ${CHANNELS[4]}`} />
            {DEC_X.map((x, l) => (
              <Block key={`d${l}`} x={x} level={l} color={CYAN} state={decState(l)} label={`${SIZES[l]}², ${CHANNELS[l]}`} />
            ))}

            <line x1={DEC_X[0] + W[0] / 2 + 3} y1={CY[0]} x2={OUT.x - 3} y2={CY[0]} stroke="currentColor" strokeOpacity={0.5} strokeWidth={1.5} markerEnd="url(#unet-arrow)" opacity={s >= 10 ? 1 : 0} />
            <Picture x={OUT.x} y={OUT.y} s={OUT.s} mask opacity={s >= 10 ? 1 : 0.12} />
            <text x={OUT.x + OUT.s / 2} y={OUT.y + OUT.s + 16} textAnchor="middle" fontSize={13} fill="currentColor" opacity={s >= 10 ? 0.85 : 0}>
              mask
            </text>

            <g fontSize={13} fill="currentColor" textAnchor="middle" fontWeight={600}>
              <text x={(ENC_X[0] + ENC_X[3]) / 2} y={292} opacity={s >= 1 ? 0.8 : 0.3}>encoder: shrink</text>
              <text x={BOT_X} y={22} opacity={s >= 1 ? 0.8 : 0.3} fill={AMBER}>skip connections</text>
              <text x={(DEC_X[0] + DEC_X[3]) / 2} y={292} opacity={s >= 6 ? 0.8 : 0.3}>decoder: grow</text>
            </g>
          </svg>
        );
      }}
    </AnimatedDiagram>
  );
}
