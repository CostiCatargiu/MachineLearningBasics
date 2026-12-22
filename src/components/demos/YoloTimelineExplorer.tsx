"use client";

import { useState, type ReactNode } from "react";
import { DemoFrame } from "./ui";
import { ERAS, GROUPS, TABLE, VERSIONS, type Era, type Version } from "./yolo/versions";

type Tab = "timeline" | "charts" | "compare";

const TABS: { id: Tab; label: string }[] = [
  { id: "timeline", label: "Timeline" },
  { id: "charts", label: "COCO charts" },
  { id: "compare", label: "Compare two versions" },
];

function Chip({ on, onClick, children, color }: { on: boolean; onClick: () => void; children: ReactNode; color?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={`rounded-full border px-3 py-1 text-xs font-medium transition ${on ? "border-accent bg-accent/20 text-foreground" : "border-border bg-soft text-foreground/75 hover:bg-soft-strong"}`}
    >
      {color && <span className="mr-1.5 inline-block h-2 w-2 rounded-full align-middle" style={{ background: color }} />}
      {children}
    </button>
  );
}

function VersionCard({ v }: { v: Version }) {
  const g = GROUPS[v.group];
  return (
    <div
      data-version={v.id}
      className={`relative overflow-hidden rounded-xl border bg-panel/60 ${v.announced ? "border-dashed border-border" : "border-border"}`}
      style={{ borderLeft: `4px solid ${g.color}` }}
    >
      <div className="flex items-baseline justify-between gap-2 px-3 pt-2">
        <span className="font-semibold">{v.name}</span>
        <span className="text-right text-xs text-foreground/65">
          {v.year} · {v.devs}
        </span>
      </div>
      <ul className="list-disc space-y-0.5 px-3 pb-2 pl-7 pt-1 text-sm text-foreground/85">
        {v.ideas.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
      {v.apS !== undefined && (
        <div className="border-t border-border px-3 py-1.5 text-xs text-foreground/70">
          COCO AP of the s model{v.tableName ? ` (${v.tableName})` : ""}: <span className="font-mono font-semibold text-foreground">{v.apS.toFixed(1)}</span>
        </div>
      )}
    </div>
  );
}

function Timeline() {
  const [era, setEra] = useState<Era | 0>(0);
  const eras = (Object.keys(ERAS).map(Number) as Era[]).filter((e) => era === 0 || e === era);
  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="Filter by era">
        <Chip on={era === 0} onClick={() => setEra(0)}>
          All eras
        </Chip>
        {(Object.keys(ERAS).map(Number) as Era[]).map((e) => (
          <Chip key={e} on={era === e} onClick={() => setEra(e)}>
            {ERAS[e].label}
          </Chip>
        ))}
      </div>
      <div className="mb-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-foreground/70">
        {Object.values(GROUPS).map((g) => (
          <span key={g.label}>
            <span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-sm align-middle" style={{ background: g.color }} />
            {g.label}
          </span>
        ))}
      </div>
      <div className="space-y-5">
        {eras.map((e) => (
          <section key={e} data-era={e}>
            <h5 className="mb-2 text-sm font-semibold text-accent-2">
              {ERAS[e].label} <span className="font-normal text-foreground/60">({ERAS[e].years})</span>
            </h5>
            <div className="grid gap-3 md:grid-cols-2">
              {VERSIONS.filter((v) => v.era === e).map((v) => (
                <VersionCard key={v.id} v={v} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

// ---------- charts ----------

const CW = 360;
const CH = 250;
const PAD = { l: 42, r: 14, t: 14, b: 40 };

function Axes({ xs, ys, sx, sy, xLabel, yLabel, fmtX }: { xs: number[]; ys: number[]; sx: (v: number) => number; sy: (v: number) => number; xLabel: string; yLabel: string; fmtX: (v: number) => string }) {
  return (
    <g fill="currentColor" fontSize={12}>
      {ys.map((y) => (
        <g key={y}>
          <line x1={PAD.l} x2={CW - PAD.r} y1={sy(y)} y2={sy(y)} stroke="currentColor" strokeOpacity={0.12} />
          <text x={PAD.l - 6} y={sy(y) + 4} textAnchor="end" opacity={0.7}>
            {y}
          </text>
        </g>
      ))}
      {xs.map((x) => (
        <text key={x} x={sx(x)} y={CH - PAD.b + 16} textAnchor="middle" opacity={0.7}>
          {fmtX(x)}
        </text>
      ))}
      <line x1={PAD.l} x2={CW - PAD.r} y1={CH - PAD.b} y2={CH - PAD.b} stroke="currentColor" strokeOpacity={0.4} />
      <text x={(PAD.l + CW - PAD.r) / 2} y={CH - 6} textAnchor="middle" opacity={0.8}>
        {xLabel}
      </text>
      <text x={12} y={PAD.t + 2} opacity={0.8} fontSize={12}>
        {yLabel}
      </text>
    </g>
  );
}

type Hover = { name: string; text: string } | null;

function YearChart({ onHover, hover }: { onHover: (h: Hover) => void; hover: Hover }) {
  const sx = (v: number) => PAD.l + ((v - 2020) / 7) * (CW - PAD.l - PAD.r);
  const sy = (v: number) => PAD.t + ((52 - v) / (52 - 26)) * (CH - PAD.t - PAD.b);
  const sPts = TABLE.map((r) => ({ r, x: sx(r.x), y: sy(r.v.apS!) }));
  const nPts = TABLE.filter((r) => r.v.apN !== undefined).map((r) => ({ r, x: sx(r.x), y: sy(r.v.apN!) }));
  const path = (p: { x: number; y: number }[]) => p.map((q, i) => `${i ? "L" : "M"}${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${CW} ${CH}`} className="h-auto w-full" role="img" aria-label="COCO AP of the nano and small models of each YOLO version against the release year">
      <Axes xs={[2020, 2021, 2022, 2023, 2024, 2025, 2026]} ys={[30, 35, 40, 45, 50]} sx={(v) => sx(v + 0.5)} sy={sy} xLabel="release year" yLabel="COCO AP (%)" fmtX={String} />
      <path d={path(sPts)} fill="none" stroke="#7c5cff" strokeWidth={2} />
      <path d={path(nPts)} fill="none" stroke="#fbbf24" strokeWidth={2} strokeDasharray="5 4" />
      {[
        ...sPts.map((p) => ({ ...p, kind: "s" as const, ap: p.r.v.apS!, par: p.r.v.parS! })),
        ...nPts.map((p) => ({ ...p, kind: "n" as const, ap: p.r.v.apN!, par: p.r.v.parN! })),
      ].map((p) => {
        const name = `${p.r.name}${p.kind}`;
        const on = hover?.name === name;
        const h = { name, text: `${name} (${p.r.year}): ${p.ap.toFixed(1)}% AP, ${p.par.toFixed(1)} M parameters` };
        return (
          <circle
            key={name}
            cx={p.x}
            cy={p.y}
            r={on ? 7 : 5}
            fill={p.kind === "s" ? "#7c5cff" : "#fbbf24"}
            stroke="currentColor"
            strokeWidth={on ? 2 : 0}
            tabIndex={0}
            data-point={name}
            className="cursor-pointer outline-none"
            onMouseEnter={() => onHover(h)}
            onFocus={() => onHover(h)}
            onClick={() => onHover(h)}
          >
            <title>{h.text}</title>
          </circle>
        );
      })}
      <g fontSize={12} fill="currentColor">
        <line x1={PAD.l + 170} x2={PAD.l + 192} y1={CH - PAD.b - 30} y2={CH - PAD.b - 30} stroke="#7c5cff" strokeWidth={2} />
        <text x={PAD.l + 198} y={CH - PAD.b - 26}>
          small (s)
        </text>
        <line x1={PAD.l + 170} x2={PAD.l + 192} y1={CH - PAD.b - 12} y2={CH - PAD.b - 12} stroke="#fbbf24" strokeWidth={2} strokeDasharray="5 4" />
        <text x={PAD.l + 198} y={CH - PAD.b - 8}>
          nano (n)
        </text>
      </g>
    </svg>
  );
}

// Short labels for chart (b), placed so the cluster around 9 M parameters stays readable.
const LABELS: Record<string, { text: string; dx: number; dy: number; anchor: "start" | "end" | "middle" }> = {
  v5: { text: "v5", dx: 9, dy: 4, anchor: "start" },
  yolox: { text: "YOLOX", dx: 9, dy: 4, anchor: "start" },
  v6: { text: "v6-3.0", dx: 0, dy: -10, anchor: "middle" },
  v8: { text: "v8", dx: 9, dy: 4, anchor: "start" },
  v9: { text: "v9", dx: -9, dy: -2, anchor: "end" },
  v10: { text: "v10", dx: -9, dy: 10, anchor: "end" },
  v11: { text: "YOLO11", dx: 9, dy: 8, anchor: "start" },
  v12: { text: "v12", dx: 9, dy: 5, anchor: "start" },
  v13: { text: "v13", dx: -9, dy: 4, anchor: "end" },
  v26: { text: "YOLO26", dx: 9, dy: -5, anchor: "start" },
};

function ParamChart({ onHover, hover }: { onHover: (h: Hover) => void; hover: Hover }) {
  const sx = (v: number) => PAD.l + ((v - 5) / 15) * (CW - PAD.l - PAD.r);
  const sy = (v: number) => PAD.t + ((50 - v) / (50 - 36)) * (CH - PAD.t - PAD.b);
  return (
    <svg viewBox={`0 0 ${CW} ${CH}`} className="h-auto w-full" role="img" aria-label="COCO AP of the small model of each YOLO version against its number of parameters">
      <Axes xs={[5, 10, 15, 20]} ys={[36, 40, 44, 48]} sx={sx} sy={sy} xLabel="parameters of the s model (millions)" yLabel="COCO AP (%)" fmtX={String} />
      {TABLE.map((r) => {
        const name = `${r.name}s`;
        const on = hover?.name === `p-${name}`;
        const h = { name: `p-${name}`, text: `${name}: ${r.v.apS!.toFixed(1)}% AP with ${r.v.parS!.toFixed(1)} M parameters and ${r.v.flopsS!.toFixed(1)} GFLOPs` };
        const x = sx(r.v.parS!);
        const y = sy(r.v.apS!);
        const lab = LABELS[r.v.id];
        return (
          <g key={name}>
            {lab && (
              <text x={x + lab.dx} y={y + lab.dy} textAnchor={lab.anchor} fontSize={12} fill="currentColor" opacity={0.8} pointerEvents="none">
                {lab.text}
              </text>
            )}
            <circle
              cx={x}
              cy={y}
              r={on ? 7 : 5}
              fill={GROUPS[r.v.group].color}
              stroke="currentColor"
              strokeWidth={on ? 2 : 0.5}
              tabIndex={0}
              data-point={`p-${name}`}
              className="cursor-pointer outline-none"
              onMouseEnter={() => onHover(h)}
              onFocus={() => onHover(h)}
              onClick={() => onHover(h)}
            >
              <title>{h.text}</title>
            </circle>
          </g>
        );
      })}
    </svg>
  );
}

function Charts() {
  const [hover, setHover] = useState<Hover>(null);
  return (
    <div>
      <div className="grid gap-4 md:grid-cols-2">
        <figure>
          <figcaption className="mb-1 text-sm font-semibold">(a) AP against release year</figcaption>
          <YearChart hover={hover} onHover={setHover} />
        </figure>
        <figure>
          <figcaption className="mb-1 text-sm font-semibold">(b) AP against size, small models</figcaption>
          <ParamChart hover={hover} onHover={setHover} />
        </figure>
      </div>
      <p className="mt-2 min-h-[1.5rem] font-mono text-sm text-accent-2" aria-live="polite" data-hover-text>
        {hover ? hover.text : "Hover or tap a point."}
      </p>
      <p className="mt-1 text-xs text-foreground/65">
        COCO val2017, 640 × 640 input, from the original papers and documentation. Versions of the same year are drawn side by side. In (b) the color is the developer group.
      </p>
    </div>
  );
}

// ---------- compare ----------

const pct = (a: number, b: number) => `${b > a ? "+" : ""}${(((b - a) / a) * 100).toFixed(0)}%`;
const pts = (a: number, b: number) => `${b >= a ? "+" : ""}${(b - a).toFixed(1)}`;

function Compare() {
  const [a, setA] = useState("v8");
  const [b, setB] = useState("v26");
  const A = VERSIONS.find((v) => v.id === a)!;
  const B = VERSIONS.find((v) => v.id === b)!;
  const [older, newer] = VERSIONS.indexOf(A) <= VERSIONS.indexOf(B) ? [A, B] : [B, A];

  const changes: string[] = [];
  if (older === newer) changes.push("Pick two different versions.");
  else {
    if (older.era !== newer.era) changes.push(`Era: ${ERAS[older.era].label} → ${ERAS[newer.era].label}.`);
    if (older.group !== newer.group) changes.push(`Developers: ${older.devs} → ${newer.devs}.`);
    if (older.boxes && newer.boxes && older.boxes !== newer.boxes) changes.push(`Boxes: ${older.boxes} → ${newer.boxes}.`);
    if (older.post && newer.post && older.post !== newer.post) changes.push(`Post-processing: ${older.post} → ${newer.post}.`);
    if (older.apS !== undefined && newer.apS !== undefined)
      changes.push(`AP of the s model: ${older.apS.toFixed(1)} → ${newer.apS.toFixed(1)} (${pts(older.apS, newer.apS)} points), with ${older.parS} → ${newer.parS} M parameters (${pct(older.parS!, newer.parS!)}).`);
    if (older.apN !== undefined && newer.apN !== undefined) changes.push(`AP of the n model: ${older.apN.toFixed(1)} → ${newer.apN.toFixed(1)} (${pts(older.apN, newer.apN)} points).`);
    if (newer.apS === undefined || older.apS === undefined) changes.push("Table 2.1.2 has no COCO numbers of the s model for one of the two, so they cannot be compared there.");
  }

  const rows: [string, (v: Version) => string][] = [
    ["Year", (v) => String(v.year)],
    ["Developers", (v) => v.devs],
    ["Era", (v) => ERAS[v.era].label],
    ["Boxes", (v) => v.boxes ?? "not yet published"],
    ["Post-processing", (v) => v.post ?? "not yet published"],
    ["AP n / s (%)", (v) => (v.apS !== undefined ? `${v.apN?.toFixed(1) ?? "-"} / ${v.apS.toFixed(1)}` : "-")],
    ["Params n / s (M)", (v) => (v.parS !== undefined ? `${v.parN?.toFixed(1) ?? "-"} / ${v.parS.toFixed(1)}` : "-")],
    ["GFLOPs s", (v) => (v.flopsS !== undefined ? v.flopsS.toFixed(1) : "-")],
  ];

  const select = (value: string, set: (v: string) => void, label: string) => (
    <label className="block text-sm">
      <span className="mb-1 block text-foreground/70">{label}</span>
      <select value={value} onChange={(e) => set(e.target.value)} className="w-full rounded-lg border border-border bg-soft px-2 py-1.5 text-sm">
        {VERSIONS.map((v) => (
          <option key={v.id} value={v.id}>
            {v.name} ({v.year})
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <div>
      <div className="mb-4 grid grid-cols-2 gap-3">
        {select(a, setA, "First version")}
        {select(b, setB, "Second version")}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left">
                <th className="py-1 pr-2 font-medium text-foreground/60"></th>
                <th className="py-1 pr-2 font-semibold">{A.name}</th>
                <th className="py-1 font-semibold">{B.name}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(([k, f]) => (
                <tr key={k} className="border-t border-border align-top">
                  <td className="py-1.5 pr-2 text-foreground/60">{k}</td>
                  <td className="py-1.5 pr-2">{f(A)}</td>
                  <td className="py-1.5">{f(B)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div>
          <h5 className="mb-1 text-sm font-semibold">
            What changed from {older.name} to {newer.name}
          </h5>
          <ul className="list-disc space-y-1 pl-5 text-sm text-foreground/85" data-changes>
            {changes.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
          {older !== newer && (
            <>
              <h5 className="mb-1 mt-3 text-sm font-semibold">Key ideas of {newer.name}</h5>
              <ul className="list-disc space-y-1 pl-5 text-sm text-foreground/85">
                {newer.ideas.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export function YoloTimelineExplorer() {
  const [tab, setTab] = useState<Tab>("timeline");
  return (
    <DemoFrame title="Ten years of YOLO" subtitle="Filter the versions by era, look at their COCO results, or compare any two versions.">
      <div className="mb-4 flex flex-wrap gap-1 border-b border-border" role="tablist" aria-label="View">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`-mb-px border-b-2 px-3 py-1.5 text-sm font-medium transition ${tab === t.id ? "border-accent text-foreground" : "border-transparent text-foreground/60 hover:text-foreground"}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tab === "timeline" && <Timeline />}
      {tab === "charts" && <Charts />}
      {tab === "compare" && <Compare />}
    </DemoFrame>
  );
}
