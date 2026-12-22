import type { ReactNode } from "react";
import { DiagramFrame } from "../content/Layout";

// Four panels: a 2 x 2 grid on wide screens, one column on phones.
const W = 280;
const H = 190;
const panels = [
  { n: "Layer 1", title: "Edges and colour blobs", color: "#7c5cff" },
  { n: "Layers 2 to 3", title: "Corners and textures", color: "#22d3ee" },
  { n: "Middle layers", title: "Parts: eyes, wheels", color: "#f472b6" },
  { n: "Last layers", title: "Whole objects", color: "#34d399" },
];
const grid = [
  { x: 10, y: 10 },
  { x: 330, y: 10 },
  { x: 10, y: 250 },
  { x: 330, y: 250 },
];
const column = [0, 1, 2, 3].map((i) => ({ x: 10, y: 10 + i * 230 }));

// Short strokes at 0, 45, 90 and 135 degrees, as in a first-layer filter bank.
const edgeAngles = [0, 45, 90, 135, 0, 90, 135, 45];

function Edges({ x, y, c }: { x: number; y: number; c: string }) {
  return (
    <g>
      {edgeAngles.map((a, i) => {
        const cx = x + 32 + (i % 4) * 52;
        const cy = y + 82 + Math.floor(i / 4) * 52;
        const dx = Math.round(16 * Math.cos((a * Math.PI) / 180));
        const dy = Math.round(16 * Math.sin((a * Math.PI) / 180));
        return (
          <g key={i}>
            <rect x={cx - 22} y={cy - 22} width={44} height={44} rx={6} fill={c} fillOpacity={0.12} stroke={c} strokeOpacity={0.6} />
            {i === 7 ? (
              <circle cx={cx} cy={cy} r={11} fill={c} fillOpacity={0.6} />
            ) : (
              <line x1={cx - dx} y1={cy - dy} x2={cx + dx} y2={cy + dy} stroke="currentColor" strokeWidth={4} strokeLinecap="round" />
            )}
          </g>
        );
      })}
    </g>
  );
}

function Corners({ x, y, c }: { x: number; y: number; c: string }) {
  const box = (bx: number, child: ReactNode, k: number) => (
    <g key={k}>
      <rect x={bx} y={y + 60} width={70} height={104} rx={6} fill={c} fillOpacity={0.12} stroke={c} strokeOpacity={0.6} />
      {child}
    </g>
  );
  return (
    <g>
      {box(
        x + 22,
        <path d={`M${x + 40} ${y + 82} L${x + 40} ${y + 140} L${x + 76} ${y + 140}`} fill="none" stroke="currentColor" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />,
        0,
      )}
      {box(
        x + 105,
        <g stroke="currentColor" strokeWidth={2.5}>
          {[0, 1, 2, 3].map((k) => (
            <line key={`h${k}`} x1={x + 113} x2={x + 167} y1={y + 80 + k * 22} y2={y + 80 + k * 22} />
          ))}
          {[0, 1, 2].map((k) => (
            <line key={`v${k}`} x1={x + 120 + k * 20} x2={x + 120 + k * 20} y1={y + 72} y2={y + 152} />
          ))}
        </g>,
        1,
      )}
      {box(
        x + 188,
        <g fill="currentColor">
          {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => (
            <circle key={k} cx={x + 204 + (k % 3) * 19} cy={y + 86 + Math.floor(k / 3) * 26 + (k % 2) * 6} r={4.5} />
          ))}
        </g>,
        2,
      )}
    </g>
  );
}

function Parts({ x, y, c }: { x: number; y: number; c: string }) {
  const ex = x + 80;
  const wx = x + 200;
  const cy = y + 112;
  return (
    <g>
      <rect x={x + 22} y={y + 60} width={116} height={104} rx={6} fill={c} fillOpacity={0.12} stroke={c} strokeOpacity={0.6} />
      <ellipse cx={ex} cy={cy} rx={42} ry={22} fill="none" stroke="currentColor" strokeWidth={3} />
      <circle cx={ex} cy={cy} r={13} fill="currentColor" fillOpacity={0.75} />
      <rect x={x + 148} y={y + 60} width={110} height={104} rx={6} fill={c} fillOpacity={0.12} stroke={c} strokeOpacity={0.6} />
      <circle cx={wx} cy={cy} r={38} fill="none" stroke="currentColor" strokeWidth={6} />
      <circle cx={wx} cy={cy} r={8} fill="currentColor" />
      {[0, 60, 120].map((a) => {
        const dx = Math.round(34 * Math.cos((a * Math.PI) / 180));
        const dy = Math.round(34 * Math.sin((a * Math.PI) / 180));
        return <line key={a} x1={wx - dx} y1={cy - dy} x2={wx + dx} y2={cy + dy} stroke="currentColor" strokeWidth={2.5} />;
      })}
    </g>
  );
}

function Objects({ x, y, c }: { x: number; y: number; c: string }) {
  const fx = x + 76;
  const cy = y + 112;
  return (
    <g>
      <rect x={x + 22} y={y + 60} width={110} height={104} rx={6} fill={c} fillOpacity={0.12} stroke={c} strokeOpacity={0.6} />
      <circle cx={fx} cy={cy} r={40} fill="none" stroke="currentColor" strokeWidth={3} />
      <circle cx={fx - 15} cy={cy - 10} r={5} fill="currentColor" />
      <circle cx={fx + 15} cy={cy - 10} r={5} fill="currentColor" />
      <path d={`M${fx - 18} ${cy + 14} Q${fx} ${cy + 28} ${fx + 18} ${cy + 14}`} fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" />
      <rect x={x + 142} y={y + 60} width={116} height={104} rx={6} fill={c} fillOpacity={0.12} stroke={c} strokeOpacity={0.6} />
      <path
        d={`M${x + 152} ${y + 130} L${x + 152} ${y + 110} L${x + 172} ${y + 108} L${x + 186} ${y + 88} L${x + 226} ${y + 88} L${x + 240} ${y + 108} L${x + 250} ${y + 112} L${x + 250} ${y + 130} Z`}
        fill="currentColor"
        fillOpacity={0.15}
        stroke="currentColor"
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <circle cx={x + 176} cy={y + 132} r={12} fill="currentColor" />
      <circle cx={x + 228} cy={y + 132} r={12} fill="currentColor" />
    </g>
  );
}

const drawings = [Edges, Corners, Parts, Objects];

const ARIA =
  "Four panels. Layer 1 responds to short edges at different angles and to colour blobs. The next layers respond to corners, grids and textures. Middle layers respond to parts such as an eye or a wheel. The last layers respond to whole objects such as a face or a car. Arrows lead from each panel to the next.";

function Panels({ pos, id }: { pos: { x: number; y: number }[]; id: string }) {
  return (
    <>
      <defs>
        <marker id={id} viewBox="0 0 10 10" refX={9} refY={5} markerWidth={7} markerHeight={7} orient="auto-start-reverse">
          <path d="M0 0 L10 5 L0 10 Z" fill="currentColor" />
        </marker>
      </defs>
      {panels.map((p, i) => {
        const Draw = drawings[i];
        const { x, y } = pos[i];
        return (
          <g key={p.n}>
            <rect x={x} y={y} width={W} height={H} rx={14} fill="currentColor" fillOpacity={0.03} stroke={p.color} strokeWidth={2} />
            <text x={x + 16} y={y + 26} fill="currentColor" fontSize={15} opacity={0.7}>
              {p.n}
            </text>
            <text x={x + 16} y={y + 48} fill="currentColor" fontSize={18} fontWeight={600}>
              {p.title}
            </text>
            <Draw x={x} y={y} c={p.color} />
          </g>
        );
      })}
    </>
  );
}

export function FeatureHierarchyDiagram() {
  return (
    <DiagramFrame caption="What the layers of a CNN trained on photos respond to, from the first layer to the last. The small pictures are hand-drawn sketches of typical patterns, not real filters. Each layer combines the patterns of the layer before it, so it sees a larger part of the image.">
      {/* Nested divs: the phone version is laid out for narrow screens and must not get the minimum width of static diagrams. */}
      <div>
        <div>
          <svg viewBox="0 0 620 450" className="mx-auto hidden h-auto w-full max-w-2xl md:block" role="img" aria-label={ARIA}>
            <Panels pos={grid} id="fh-arrow-a" />
            <line x1={292} y1={105} x2={326} y2={105} stroke="currentColor" strokeWidth={2.5} markerEnd="url(#fh-arrow-a)" />
            <path d="M470 202 L470 225 L150 225 L150 246" fill="none" stroke="currentColor" strokeWidth={2.5} markerEnd="url(#fh-arrow-a)" />
            <line x1={292} y1={345} x2={326} y2={345} stroke="currentColor" strokeWidth={2.5} markerEnd="url(#fh-arrow-a)" />
          </svg>
          <svg viewBox="0 0 300 900" className="mx-auto h-auto w-full max-w-sm md:hidden" role="img" aria-label={ARIA}>
            <Panels pos={column} id="fh-arrow-b" />
            {[0, 1, 2].map((k) => (
              <line key={k} x1={150} y1={202 + k * 230} x2={150} y2={236 + k * 230} stroke="currentColor" strokeWidth={2.5} markerEnd="url(#fh-arrow-b)" />
            ))}
          </svg>
        </div>
      </div>
    </DiagramFrame>
  );
}
