import type { ReactNode } from "react";
import { DiagramFrame } from "../content/Layout";

// Results of the two case studies of lesson 21 (Tables 2.1.3 and 2.1.5 of the source chapter), mAP@50 in %.
type Bar = { label: string; value: number; kind: "base" | "adapted" | "other" };
type Panel = { title: string; groups: { label: string; bars: Bar[] }[] };

const PANELS: Panel[] = [
  {
    title: "Weapons, YOLOv12s",
    groups: [
      { label: "small objects", bars: [{ label: "baseline", value: 64.0, kind: "base" }, { label: "adapted", value: 70.8, kind: "adapted" }, { label: "YOLO26", value: 61.5, kind: "other" }] },
      { label: "all objects", bars: [{ label: "baseline", value: 81.2, kind: "base" }, { label: "adapted", value: 85.2, kind: "adapted" }, { label: "YOLO26", value: 80.7, kind: "other" }] },
    ],
  },
  {
    title: "Luggage, YOLOv12s",
    groups: [
      { label: "small objects", bars: [{ label: "baseline", value: 77.65, kind: "base" }, { label: "adapted", value: 79.87, kind: "adapted" }] },
      { label: "all objects", bars: [{ label: "baseline", value: 80.72, kind: "base" }, { label: "adapted", value: 82.6, kind: "adapted" }] },
    ],
  },
  {
    title: "Luggage, YOLO26s",
    groups: [
      { label: "small objects", bars: [{ label: "baseline", value: 77.26, kind: "base" }, { label: "adapted", value: 79.91, kind: "adapted" }] },
      { label: "all objects", bars: [{ label: "baseline", value: 80.25, kind: "base" }, { label: "adapted", value: 83.01, kind: "adapted" }] },
    ],
  },
];

const COLORS = { base: "#7c5cff", adapted: "#34d399", other: "#f472b6" };
const W = 300;
const X0 = 70;
const X1 = 262;
const MIN = 50;
const MAX = 90;
const sx = (v: number) => X0 + ((v - MIN) / (MAX - MIN)) * (X1 - X0);
const BAR = 15;
const GAP = 4;

function PanelSvg({ p }: { p: Panel }) {
  let y = 24;
  const rows: ReactNode[] = [];
  p.groups.forEach((g, gi) => {
    y += 8;
    rows.push(
      <text key={`g${gi}`} x={X0} y={y + 4} fontSize={12} fontWeight={600} fill="currentColor" opacity={0.85}>
        {g.label}
      </text>,
    );
    y += 10;
    g.bars.forEach((b, bi) => {
      const yy = y;
      rows.push(
        <g key={`b${gi}-${bi}`}>
          <text x={X0 - 6} y={yy + BAR - 3} textAnchor="end" fontSize={12} fill="currentColor" opacity={0.75}>
            {b.label}
          </text>
          <rect x={X0} y={yy} width={sx(b.value) - X0} height={BAR} rx={3} fill={COLORS[b.kind]} fillOpacity={0.35} stroke={COLORS[b.kind]} strokeWidth={1.5} />
          <text x={sx(b.value) + 4} y={yy + BAR - 3} fontSize={12} fill="currentColor" fontWeight={b.kind === "adapted" ? 700 : 400}>
            {b.value.toFixed(1)}
          </text>
        </g>,
      );
      y += BAR + GAP;
    });
  });
  const h = y + 26;
  return (
    <svg viewBox={`0 0 ${W} ${h}`} className="h-auto w-full" role="img" aria-label={`${p.title}: mAP@50 in percent, baseline against adapted model`}>
      <text x={0} y={14} fontSize={14} fontWeight={700} fill="currentColor">
        {p.title}
      </text>
      {[50, 60, 70, 80, 90].map((t) => (
        <g key={t}>
          <line x1={sx(t)} x2={sx(t)} y1={28} y2={y} stroke="currentColor" strokeOpacity={0.12} />
          <text x={sx(t)} y={y + 14} textAnchor="middle" fontSize={12} fill="currentColor" opacity={0.6}>
            {t}
          </text>
        </g>
      ))}
      {rows}
    </svg>
  );
}

export function SmallObjectResultsDiagram() {
  return (
    <DiagramFrame caption="mAP@50 (%) on the test sets of the two case studies, baseline against the adapted model. The axis starts at 50 so the differences are visible. Weapons: means of five runs; luggage: means of three runs.">
      <div className="grid gap-6 md:grid-cols-3">
        {PANELS.map((p) => (
          <PanelSvg key={p.title} p={p} />
        ))}
      </div>
    </DiagramFrame>
  );
}
