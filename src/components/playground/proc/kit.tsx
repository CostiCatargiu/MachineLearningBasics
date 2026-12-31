import type { ReactNode } from "react";
import { AMBER } from "../../diagrams/palette";

export { AMBER, CYAN, GREEN, PINK, VIOLET } from "../../diagrams/palette";

/** SVG text with the defaults of the procedure pictures. */
export function T({ x, y, children, size = 14, b, a = "start", o = 1, fill = "currentColor" }: { x: number; y: number; children: ReactNode; size?: number; b?: boolean; a?: "start" | "middle" | "end"; o?: number; fill?: string }) {
  return (
    <text x={x} y={y} fontSize={size} fontWeight={b ? 700 : 400} textAnchor={a} fill={fill} opacity={o}>
      {children}
    </text>
  );
}

export type Cell = { fill?: string; k?: number; ring?: string; dim?: boolean; text?: string };

/** A grid of numbers. `cell` styles one cell; k is the strength of its fill from 0 to 1. */
export function Cells({ g, x, y, c = 34, title, cell, fmt = (v) => String(v) }: { g: (number | null)[][]; x: number; y: number; c?: number; title?: string; cell?: (r: number, q: number) => Cell; fmt?: (v: number) => string }) {
  return (
    <g>
      {title && (
        <T x={x} y={y - 9} size={13.5} b o={0.8}>
          {title}
        </T>
      )}
      {g.map((row, r) =>
        row.map((v, q) => {
          const st = cell?.(r, q) ?? {};
          return (
            <g key={`${r}-${q}`} opacity={st.dim ? 0.3 : 1}>
              <rect x={x + q * c} y={y + r * c} width={c - 2} height={c - 2} rx={4} fill={st.fill ?? "currentColor"} fillOpacity={st.k ?? 0.06} stroke={st.ring ?? "currentColor"} strokeOpacity={st.ring ? 1 : 0.18} strokeWidth={st.ring ? 2.5 : 1} />
              <text x={x + q * c + (c - 2) / 2} y={y + r * c + (c - 2) / 2 + 4.6} textAnchor="middle" fontSize={c >= 32 ? 13.5 : 12} fontWeight={st.ring ? 700 : 500} fill="currentColor">
                {st.text ?? (v === null ? "" : fmt(v))}
              </text>
            </g>
          );
        }),
      )}
    </g>
  );
}

/** An outline around cells of a grid drawn with Cells. */
export function Outline({ x, y, c, r, q, h, w, color = AMBER }: { x: number; y: number; c: number; r: number; q: number; h: number; w: number; color?: string }) {
  return <rect x={x - 2} y={y - 2} width={w * c + 2} height={h * c + 2} rx={7} fill={color} fillOpacity={0.12} stroke={color} strokeWidth={3.5} style={{ transform: `translate(${q * c}px, ${r * c}px)` }} />;
}

export type B = [number, number, number, number];
export function BoxR({ b, color, label, dash, fill = 0.08, w = 2.5, o = 1, below }: { b: B; color: string; label?: string; dash?: boolean; fill?: number; w?: number; o?: number; below?: boolean }) {
  return (
    <g opacity={o}>
      <rect x={b[0]} y={b[1]} width={Math.max(0, b[2] - b[0])} height={Math.max(0, b[3] - b[1])} rx={3} fill={color} fillOpacity={fill} stroke={color} strokeWidth={w} strokeDasharray={dash ? "7 5" : undefined} />
      {label && (
        <T x={b[0] + 5} y={below ? b[3] - 7 : b[1] + 16} size={13.5} b>
          {label}
        </T>
      )}
    </g>
  );
}

export function Car({ b, o = 0.35 }: { b: B; o?: number }) {
  const w = b[2] - b[0];
  const h = b[3] - b[1];
  const X = (v: number) => b[0] + v * w;
  const Y = (v: number) => b[1] + v * h;
  return (
    <g fill="currentColor" opacity={o}>
      <path d={`M${X(0.02)} ${Y(0.82)} V${Y(0.5)} L${X(0.2)} ${Y(0.42)} L${X(0.32)} ${Y(0.06)} H${X(0.7)} L${X(0.84)} ${Y(0.42)} L${X(0.98)} ${Y(0.52)} V${Y(0.82)} Z`} />
      <circle cx={X(0.24)} cy={Y(0.84)} r={h * 0.15} />
      <circle cx={X(0.76)} cy={Y(0.84)} r={h * 0.15} />
    </g>
  );
}

export function Person({ b, o = 0.35 }: { b: B; o?: number }) {
  const w = b[2] - b[0];
  const h = b[3] - b[1];
  return (
    <g fill="currentColor" opacity={o}>
      <circle cx={b[0] + w / 2} cy={b[1] + h * 0.13} r={h * 0.11} />
      <rect x={b[0] + w * 0.2} y={b[1] + h * 0.27} width={w * 0.6} height={h * 0.4} rx={w * 0.15} />
      <rect x={b[0] + w * 0.24} y={b[1] + h * 0.62} width={w * 0.22} height={h * 0.37} rx={3} />
      <rect x={b[0] + w * 0.54} y={b[1] + h * 0.62} width={w * 0.22} height={h * 0.37} rx={3} />
    </g>
  );
}

/** Turns **bold** marks into <b>. */
export function Rich({ text }: { text: string }) {
  return (
    <>
      {text.split(/\*\*(.+?)\*\*/g).map((t, i) => (i % 2 ? <b key={i}>{t}</b> : t))}
    </>
  );
}

/** Point of a pointer event in the units of the SVG's viewBox. */
export function svgPoint(e: React.PointerEvent<SVGSVGElement>) {
  const m = e.currentTarget.getScreenCTM();
  if (!m) return { x: 0, y: 0 };
  const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
  return { x: q.x, y: q.y };
}

export const py = (g: number[][], ind = "    ") => "[" + g.map((r) => "[" + r.join(", ") + "]").join(",\n" + ind) + "]";
