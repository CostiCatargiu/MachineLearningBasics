// Simple line drawings used as toy "images" in the lesson 24 demos. Lines use currentColor so they follow the theme.
import type { JSX } from "react";

const S = { fill: "none", stroke: "currentColor", strokeWidth: 2.5, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

function Cat() {
  return (
    <g>
      <path d="M18 26 L20 12 L28 21 H36 L44 12 L46 26" {...S} />
      <circle cx={32} cy={33} r={14} fill="#fb923c" fillOpacity={0.3} {...{ stroke: "currentColor", strokeWidth: 2.5 }} />
      <circle cx={27} cy={31} r={1.8} fill="currentColor" />
      <circle cx={37} cy={31} r={1.8} fill="currentColor" />
      <path d="M30 37 L32 39 L34 37 M20 36 H10 M20 39 L11 42 M44 36 H54 M44 39 L53 42" {...S} strokeWidth={1.5} />
      <path d="M22 47 Q32 58 42 47" {...S} />
    </g>
  );
}

function Dog() {
  return (
    <g>
      <circle cx={32} cy={32} r={14} fill="#a16207" fillOpacity={0.3} stroke="currentColor" strokeWidth={2.5} />
      <path d="M19 24 Q10 26 13 42 Q18 40 20 33 M45 24 Q54 26 51 42 Q46 40 44 33" {...S} fill="#a16207" fillOpacity={0.35} />
      <circle cx={27} cy={29} r={1.8} fill="currentColor" />
      <circle cx={37} cy={29} r={1.8} fill="currentColor" />
      <ellipse cx={32} cy={37} rx={3.5} ry={2.5} fill="currentColor" />
      <path d="M28 42 Q32 45 36 42" {...S} strokeWidth={1.8} />
    </g>
  );
}

function Car() {
  return (
    <g>
      <path d="M8 40 V33 L14 31 L21 22 H40 L48 31 L56 33 V40 Z" fill="#60a5fa" fillOpacity={0.35} {...{ stroke: "currentColor", strokeWidth: 2.5, strokeLinejoin: "round" as const }} />
      <path d="M23 25 H31 V31 H17 Z M34 25 H40 L45 31 H34 Z" fill="currentColor" fillOpacity={0.2} stroke="currentColor" strokeWidth={1.5} />
      <circle cx={18} cy={41} r={5} fill="currentColor" />
      <circle cx={46} cy={41} r={5} fill="currentColor" />
    </g>
  );
}

function Bicycle() {
  return (
    <g>
      <circle cx={16} cy={40} r={10} {...S} />
      <circle cx={48} cy={40} r={10} {...S} />
      <path d="M16 40 L26 24 H42 L48 40 M26 24 L32 40 L42 24 M32 40 H16 M24 20 H30 M42 24 L40 17 H46" {...S} stroke="#34d399" />
      <path d="M16 40 L26 24 L32 40 L42 24 L48 40" {...S} strokeWidth={1.5} />
    </g>
  );
}

function Truck() {
  return (
    <g>
      <rect x={6} y={18} width={32} height={22} rx={2} fill="#f472b6" fillOpacity={0.3} stroke="currentColor" strokeWidth={2.5} />
      <path d="M38 24 H49 L57 32 V40 H38 Z" fill="#f472b6" fillOpacity={0.45} {...{ stroke: "currentColor", strokeWidth: 2.5, strokeLinejoin: "round" as const }} />
      <path d="M42 27 H48 L52 32 H42 Z" fill="currentColor" fillOpacity={0.25} />
      <circle cx={15} cy={43} r={5} fill="currentColor" />
      <circle cx={27} cy={43} r={5} fill="currentColor" />
      <circle cx={49} cy={43} r={5} fill="currentColor" />
    </g>
  );
}

function Apple() {
  return (
    <g>
      <path d="M32 20 C22 12 9 20 13 36 C16 48 24 54 32 50 C40 54 48 48 51 36 C55 20 42 12 32 20 Z" fill="#ef4444" fillOpacity={0.4} {...{ stroke: "currentColor", strokeWidth: 2.5 }} />
      <path d="M32 20 Q31 13 35 9" {...S} />
      <path d="M34 14 Q42 8 46 13 Q40 18 34 14 Z" fill="#34d399" fillOpacity={0.6} stroke="currentColor" strokeWidth={1.5} />
    </g>
  );
}

function Cup() {
  return (
    <g>
      <path d="M14 22 H44 V40 Q44 50 34 50 H24 Q14 50 14 40 Z" fill="#a16207" fillOpacity={0.3} {...{ stroke: "currentColor", strokeWidth: 2.5, strokeLinejoin: "round" as const }} />
      <path d="M44 27 Q53 27 53 34 Q53 41 44 41" {...S} />
      <path d="M22 16 Q20 12 23 8 M30 16 Q28 12 31 8 M38 16 Q36 12 39 8" {...S} strokeWidth={1.8} opacity={0.6} />
      <path d="M10 54 H50" {...S} />
    </g>
  );
}

const ICONS: Record<string, () => JSX.Element> = { cat: Cat, dog: Dog, car: Car, bicycle: Bicycle, truck: Truck, apple: Apple, cup: Cup };

export function ToyIcon({ id, size = 40, className }: { id: string; size?: number; className?: string }) {
  const draw = ICONS[id];
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={className} aria-hidden>
      {draw ? draw() : null}
    </svg>
  );
}

/** The same drawing as a group inside another SVG, with its top-left corner at (x, y). */
export function ToyIconGroup({ id, x, y, size = 48 }: { id: string; x: number; y: number; size?: number }) {
  const draw = ICONS[id];
  return <g transform={`translate(${x} ${y}) scale(${size / 64})`}>{draw ? draw() : null}</g>;
}
