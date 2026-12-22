import { DiagramFrame } from "../content/Layout";

// The example of lesson 14: 16 filters of 3 x 3 on a 32 x 32 colour image, with padding.
const RGB = ["#f472b6", "#34d399", "#22d3ee"];

function Grid({ x, y, size, n, color, opacity = 0.18 }: { x: number; y: number; size: number; n: number; color: string; opacity?: number }) {
  const step = size / n;
  return (
    <g>
      <rect x={x} y={y} width={size} height={size} rx={3} fill={color} fillOpacity={opacity} stroke={color} strokeWidth={1.5} />
      {Array.from({ length: n - 1 }, (_, i) => (
        <g key={i} stroke={color} strokeOpacity={0.35}>
          <line x1={Math.round(x + (i + 1) * step)} x2={Math.round(x + (i + 1) * step)} y1={y} y2={y + size} />
          <line x1={x} x2={x + size} y1={Math.round(y + (i + 1) * step)} y2={Math.round(y + (i + 1) * step)} />
        </g>
      ))}
    </g>
  );
}

function Label({ x, y, lines }: { x: number; y: number; lines: string[] }) {
  return (
    <text x={x} y={y} textAnchor="middle" fill="currentColor" fontSize={15}>
      {lines.map((l, i) => (
        <tspan key={l} x={x} dy={i === 0 ? 0 : 19} fontWeight={i === 0 ? 600 : 400} opacity={i === 0 ? 1 : 0.75}>
          {l}
        </tspan>
      ))}
    </text>
  );
}

// Each panel is drawn in a box of 170 x 200 with its top-left corner at (x, y).
function Input({ x, y }: { x: number; y: number }) {
  return (
    <g>
      {RGB.map((c, i) => (
        <Grid key={c} x={x + 40 - i * 16} y={y + 10 + i * 16} size={112} n={8} color={c} opacity={0.22} />
      ))}
      <rect x={x + 22} y={y + 56} width={42} height={42} fill="none" stroke="currentColor" strokeWidth={3} />
      <Label x={x + 85} y={y + 170} lines={["Input", "32 × 32 × 3 (R, G, B)"]} />
    </g>
  );
}

function Filter({ x, y }: { x: number; y: number }) {
  return (
    <g>
      {RGB.map((c, i) => (
        <Grid key={c} x={x + 72 - i * 12} y={y + 40 + i * 12} size={54} n={3} color={c} opacity={0.4} />
      ))}
      <Label x={x + 85} y={y + 170} lines={["One filter", "3 × 3 × 3 = 27 weights"]} />
    </g>
  );
}

function OneMap({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <Grid x={x + 29} y={y + 26} size={112} n={8} color="#7c5cff" opacity={0.2} />
      <rect x={x + 29} y={y + 54} width={14} height={14} fill="#7c5cff" fillOpacity={0.8} />
      <Label x={x + 85} y={y + 170} lines={["One feature map", "32 × 32 numbers"]} />
    </g>
  );
}

function Stack({ x, y }: { x: number; y: number }) {
  return (
    <g>
      {Array.from({ length: 6 }, (_, i) => (
        <rect key={i} x={x + 56 - i * 8} y={y + 10 + i * 8} width={104} height={104} rx={3} fill="#7c5cff" fillOpacity={0.14} stroke="#7c5cff" strokeWidth={1.5} />
      ))}
      <Label x={x + 85} y={y + 170} lines={["16 filters", "32 × 32 × 16"]} />
    </g>
  );
}

const ARIA =
  "A colour image of 32 by 32 pixels is three stacked grids: red, green and blue. One 3 by 3 filter covers the same 3 by 3 spot in all three channels, 27 weights in all, and gives one number per spot, so one feature map of 32 by 32. A layer with 16 filters gives 16 feature maps, stacked into a block of 32 by 32 by 16.";

// The arrowhead is drawn as a path, so the two copies of the SVG (wide and phone) need no shared marker id.
function Arrow({ x1, y1, x2, y2 }: { x1: number; y1: number; x2: number; y2: number }) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const p = (d: number, s: number) => `${(x2 - d * Math.cos(a) - s * Math.sin(a)).toFixed(1)} ${(y2 - d * Math.sin(a) + s * Math.cos(a)).toFixed(1)}`;
  return (
    <g>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="currentColor" strokeWidth={2.5} />
      <path d={`M${x2} ${y2} L${p(11, 6)} L${p(11, -6)} Z`} fill="currentColor" />
    </g>
  );
}

export function ChannelsFilterDiagram() {
  return (
    <DiagramFrame caption="A filter always covers all input channels. Each filter gives one feature map; the number of filters sets the depth of the output. Example from this section, with padding so the maps stay 32 × 32.">
      {/* Nested divs: the phone version is laid out for narrow screens and must not get the minimum width of static diagrams. */}
      <div>
        <div>
          <svg viewBox="0 0 760 220" className="mx-auto hidden h-auto w-full max-w-4xl md:block" role="img" aria-label={ARIA}>
            <Input x={0} y={0} />
            <Arrow x1={168} y1={80} x2={196} y2={80} />
            <Filter x={190} y={0} />
            <Arrow x1={358} y1={80} x2={386} y2={80} />
            <OneMap x={380} y={0} />
            <Arrow x1={548} y1={80} x2={576} y2={80} />
            <Stack x={580} y={0} />
          </svg>
          <svg viewBox="0 0 360 450" className="mx-auto h-auto w-full max-w-sm md:hidden" role="img" aria-label={ARIA}>
            <Input x={0} y={0} />
            <Arrow x1={160} y1={80} x2={188} y2={80} />
            <Filter x={180} y={0} />
            <Arrow x1={190} y1={206} x2={142} y2={250} />
            <OneMap x={0} y={230} />
            <Arrow x1={160} y1={310} x2={188} y2={310} />
            <Stack x={180} y={230} />
          </svg>
        </div>
      </div>
    </DiagramFrame>
  );
}
