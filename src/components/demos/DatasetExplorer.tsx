"use client";

import { useMemo, useState } from "react";
import { DemoFrame, Slider, Button, seeded, gaussian } from "./ui";

type Species = "setosa" | "versicolor" | "virginica";
type Feature = "petalLength" | "petalWidth" | "sepalLength";
type Flower = Record<Feature, number> & { species: Species };

const FEATURES: { key: Feature; label: string; name: string }[] = [
  { key: "petalLength", label: "Petal length (cm)", name: "petal length" },
  { key: "petalWidth", label: "Petal width (cm)", name: "petal width" },
  { key: "sepalLength", label: "Sepal length (cm)", name: "sepal length" },
];

const SPECIES: { name: Species; color: string; count: number; mean: Record<Feature, [number, number]> }[] = [
  {
    name: "setosa",
    color: "#7c5cff",
    count: 14,
    mean: { petalLength: [1.45, 0.18], petalWidth: [0.25, 0.1], sepalLength: [5.0, 0.35] },
  },
  {
    name: "versicolor",
    color: "#22d3ee",
    count: 13,
    mean: { petalLength: [4.25, 0.45], petalWidth: [1.33, 0.2], sepalLength: [5.95, 0.45] },
  },
  {
    name: "virginica",
    color: "#f472b6",
    count: 13,
    mean: { petalLength: [5.55, 0.5], petalWidth: [2.02, 0.25], sepalLength: [6.6, 0.55] },
  },
];

const COLOR = Object.fromEntries(SPECIES.map((s) => [s.name, s.color])) as Record<Species, string>;

// One decimal, like a ruler reading. Rounding also keeps server and browser numbers identical.
const r1 = (v: number) => Math.round(v * 10) / 10;

function makeFlowers(): Flower[] {
  const rand = seeded(11);
  const list: Flower[] = [];
  for (const s of SPECIES) {
    for (let i = 0; i < s.count; i++) {
      // A shared "size" factor makes bigger flowers bigger in every measurement.
      const size = gaussian(rand);
      const value = (f: Feature, min: number) => {
        const [m, sd] = s.mean[f];
        return r1(Math.max(min, m + sd * (0.6 * size + 0.8 * gaussian(rand))));
      };
      list.push({
        petalLength: value("petalLength", 1),
        petalWidth: value("petalWidth", 0.1),
        sepalLength: value("sepalLength", 4.3),
        species: s.name,
      });
    }
  }
  // Mix the rows so the table does not start with one species only.
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

const DATA = makeFlowers();
const N = DATA.length;
const TABLE_ROWS = 8;

function axisFor(f: Feature) {
  const values = DATA.map((d) => d[f]);
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const span = hi - lo || 1;
  const step = span > 4 ? 1 : span > 1.5 ? 0.5 : 0.2;
  const min = Math.floor((lo - span * 0.04) / step) * step;
  const max = Math.ceil((hi + span * 0.04) / step) * step;
  const ticks: number[] = [];
  for (let v = min; v <= max + 1e-9; v += step) ticks.push(r1(v));
  return { min, max, ticks };
}

const SW = 440;
const SH = 320;
const ML = 44;
const MR = 14;
const MT = 14;
const MB = 42;

export function DatasetExplorer({
  initialTrain = 80,
  initialX = "petalLength",
  initialY = "petalWidth",
}: {
  initialTrain?: number;
  initialX?: Feature;
  initialY?: Feature;
}) {
  const [fx, setFx] = useState<Feature>(initialX);
  const [fy, setFy] = useState<Feature>(initialY);
  const [trainPct, setTrainPct] = useState(initialTrain);
  const [seed, setSeed] = useState(1);
  const [hover, setHover] = useState<number | null>(null);

  const nTrain = Math.round((N * trainPct) / 100);
  const nTest = N - nTrain;

  // Shuffled order of the rows: the first nTrain go to training, the rest to testing.
  const isTest = useMemo(() => {
    const rand = seeded(1000 + seed * 97);
    const order = DATA.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    const flags = new Array<boolean>(N).fill(false);
    order.slice(nTrain).forEach((i) => (flags[i] = true));
    return flags;
  }, [seed, nTrain]);

  const testBySpecies = SPECIES.map((s) => DATA.filter((d, i) => isTest[i] && d.species === s.name).length);

  const ax = axisFor(fx);
  const ay = axisFor(fy);
  const px = (v: number) => ML + ((v - ax.min) / (ax.max - ax.min)) * (SW - ML - MR);
  const py = (v: number) => SH - MB - ((v - ay.min) / (ay.max - ay.min)) * (SH - MT - MB);
  const labelOf = (f: Feature) => FEATURES.find((x) => x.key === f)!;

  const order = DATA.map((_, i) => i).filter((i) => i !== hover);
  if (hover !== null) order.push(hover);

  const hovered = hover !== null ? DATA[hover] : null;
  const tipX = hovered ? px(hovered[fx]) : 0;
  const tipY = hovered ? py(hovered[fy]) : 0;

  return (
    <DemoFrame
      title="A dataset is a table"
      subtitle="Each row is one flower. The measurements are the features x, the species is the label y. Pick two features to plot, then split the rows into a training set and a test set."
    >
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-sm">
          <thead className="bg-soft text-left">
            <tr>
              <th className="px-3 py-2 font-medium text-foreground/60">Row</th>
              {FEATURES.map((f, k) => (
                <th key={f.key} className="px-3 py-2 font-medium">
                  <div className="whitespace-nowrap">{f.label}</div>
                  <span className="mt-1 inline-block rounded bg-accent-2/15 px-1.5 text-[11px] font-semibold text-accent-2">
                    feature x{["₁", "₂", "₃"][k]}
                  </span>
                </th>
              ))}
              <th className="px-3 py-2 font-medium">
                <div>Species</div>
                <span className="mt-1 inline-block rounded bg-pink-400/15 px-1.5 text-[11px] font-semibold text-pink-300">
                  label y
                </span>
              </th>
              <th className="px-3 py-2 font-medium text-foreground/60">Set</th>
            </tr>
          </thead>
          <tbody className="font-mono">
            {DATA.slice(0, TABLE_ROWS).map((d, i) => (
              <tr
                key={i}
                onPointerEnter={() => setHover(i)}
                onPointerLeave={() => setHover(null)}
                className={`border-t border-border ${hover === i ? "bg-soft-strong" : ""}`}
              >
                <td className="px-3 py-1.5 text-foreground/50">{i + 1}</td>
                {FEATURES.map((f) => (
                  <td key={f.key} className="px-3 py-1.5">
                    {d[f.key].toFixed(1)}
                  </td>
                ))}
                <td className="px-3 py-1.5">
                  <span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-full" style={{ background: COLOR[d.species] }} />
                  {d.species}
                </td>
                <td className={`px-3 py-1.5 font-sans text-xs ${isTest[i] ? "text-foreground/60" : "text-foreground/90"}`}>
                  {isTest[i] ? "test" : "train"}
                </td>
              </tr>
            ))}
            <tr className="border-t border-border">
              <td colSpan={6} className="px-3 py-1.5 font-sans text-xs text-foreground/50">
                … and {N - TABLE_ROWS} more rows
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-sm text-foreground/70">
        {N} rows × 3 features → a <span className="font-semibold text-accent-2">{N} × 3</span> matrix{" "}
        <span className="font-mono font-semibold">X</span> and a vector <span className="font-mono font-semibold">y</span> of {N}{" "}
        labels.
      </p>

      <div className="mt-5 grid items-start gap-5 md:grid-cols-[minmax(0,1fr)_220px]">
        <div className="relative">
          <svg
            viewBox={`0 0 ${SW} ${SH}`}
            className="w-full rounded-lg bg-inset text-foreground"
            onPointerLeave={() => setHover(null)}
          >
            {ax.ticks.map((t) => (
              <g key={`x${t}`}>
                <line x1={px(t)} x2={px(t)} y1={MT} y2={SH - MB} stroke="currentColor" strokeOpacity={0.08} />
                <text x={px(t)} y={SH - MB + 16} textAnchor="middle" fontSize={11} fill="currentColor" fillOpacity={0.6}>
                  {t}
                </text>
              </g>
            ))}
            {ay.ticks.map((t) => (
              <g key={`y${t}`}>
                <line x1={ML} x2={SW - MR} y1={py(t)} y2={py(t)} stroke="currentColor" strokeOpacity={0.08} />
                <text x={ML - 6} y={py(t) + 4} textAnchor="end" fontSize={11} fill="currentColor" fillOpacity={0.6}>
                  {t}
                </text>
              </g>
            ))}
            <line x1={ML} x2={SW - MR} y1={SH - MB} y2={SH - MB} stroke="currentColor" strokeOpacity={0.35} />
            <line x1={ML} x2={ML} y1={MT} y2={SH - MB} stroke="currentColor" strokeOpacity={0.35} />
            <text x={(ML + SW - MR) / 2} y={SH - 8} textAnchor="middle" fontSize={12} fill="currentColor" fillOpacity={0.75}>
              {labelOf(fx).label}
            </text>
            <text
              transform={`translate(13 ${(MT + SH - MB) / 2}) rotate(-90)`}
              textAnchor="middle"
              fontSize={12}
              fill="currentColor"
              fillOpacity={0.75}
            >
              {labelOf(fy).label}
            </text>

            {order.map((i) => {
              const d = DATA[i];
              const c = COLOR[d.species];
              const test = isTest[i];
              const active = hover === i;
              return (
                <g key={i} onPointerEnter={() => setHover(i)} onPointerDown={() => setHover(i)}>
                  <circle cx={px(d[fx])} cy={py(d[fy])} r={10} fill="transparent" />
                  {active && <circle cx={px(d[fx])} cy={py(d[fy])} r={10} fill="none" stroke={c} strokeOpacity={0.5} strokeWidth={2} />}
                  <circle
                    cx={px(d[fx])}
                    cy={py(d[fy])}
                    r={test ? 4.5 : 5}
                    fill={test ? "none" : c}
                    fillOpacity={0.9}
                    stroke={c}
                    strokeWidth={test ? 2 : 1}
                  />
                </g>
              );
            })}
          </svg>

          {hovered && hover !== null && (
            <div
              className="pointer-events-none absolute z-10 rounded-md border border-border bg-panel px-2.5 py-1.5 text-xs shadow-lg"
              style={{
                left: `${(tipX / SW) * 100}%`,
                top: `${(tipY / SH) * 100}%`,
                transform: `translate(${tipX > SW * 0.6 ? "calc(-100% - 12px)" : "12px"}, ${tipY > SH * 0.5 ? "calc(-100% - 6px)" : "6px"})`,
              }}
            >
              <div className="mb-0.5 font-semibold">
                Row {hover + 1}: <span style={{ color: COLOR[hovered.species] }}>{hovered.species}</span>
              </div>
              {FEATURES.map((f) => (
                <div key={f.key} className="whitespace-nowrap font-mono text-foreground/80">
                  {f.name}: {hovered[f.key].toFixed(1)} cm
                </div>
              ))}
              <div className="text-foreground/60">{isTest[hover] ? "in the test set" : "in the training set"}</div>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <label className="block text-sm">
            <span className="text-foreground/80">Horizontal axis</span>
            <select
              value={fx}
              onChange={(e) => setFx(e.target.value as Feature)}
              className="mt-1 w-full rounded border border-border bg-inset px-2 py-1 text-sm"
            >
              {FEATURES.map((f) => (
                <option key={f.key} value={f.key}>
                  {f.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            <span className="text-foreground/80">Vertical axis</span>
            <select
              value={fy}
              onChange={(e) => setFy(e.target.value as Feature)}
              className="mt-1 w-full rounded border border-border bg-inset px-2 py-1 text-sm"
            >
              {FEATURES.map((f) => (
                <option key={f.key} value={f.key}>
                  {f.label}
                </option>
              ))}
            </select>
          </label>

          <div className="space-y-1.5 text-sm">
            {SPECIES.map((s) => (
              <div key={s.name} className="flex items-center gap-2">
                <span className="inline-block h-3 w-3 rounded-full" style={{ background: s.color }} />
                {s.name}
              </div>
            ))}
            <div className="flex items-center gap-4 pt-1 text-foreground/70">
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-3 w-3 rounded-full bg-foreground/70" /> training
              </span>
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-3 w-3 rounded-full border-2 border-foreground/70" /> testing
              </span>
            </div>
          </div>

          <Slider
            label="Train/test split"
            value={trainPct}
            min={50}
            max={90}
            step={5}
            onChange={setTrainPct}
            format={(v) => `${v.toFixed(0)}% train`}
          />
          <div className="rounded-lg bg-inset p-3 text-sm">
            <div>
              <span className="font-mono text-accent-2">{nTrain}</span> for training,{" "}
              <span className="font-mono text-pink-300">{nTest}</span> for testing
            </div>
            <div className="mt-1 text-xs text-foreground/60">
              Test set: {SPECIES.map((s, k) => `${testBySpecies[k]} ${s.name}`).join(", ")}
            </div>
          </div>
          <Button onClick={() => setSeed((s) => s + 1)}>Shuffle</Button>
        </div>
      </div>
      <p className="mt-3 text-xs text-foreground/50">Hover a point or a table row to see its values.</p>
    </DemoFrame>
  );
}
