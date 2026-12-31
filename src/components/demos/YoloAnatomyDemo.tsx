"use client";

import { useState } from "react";
import { DemoFrame, Slider } from "./ui";
import { Choice, Stat } from "./gen/controls";
import { ANATOMY, SIZES } from "./inside/anatomy";

type Part = "Backbone" | "Neck" | "Head";
const COLORS: Record<Part, string> = { Backbone: "#7c5cff", Neck: "#22d3ee", Head: "#f59e0b" };
const BLOCKS: Record<string, { name: string; text: string }> = {
  Conv: { name: "Conv", text: "A convolution, batch normalisation and the SiLU activation. With stride 2 it halves the map and usually doubles the number of maps." },
  C2f: { name: "C2f", text: "Splits the maps in two halves, sends one through small residual blocks, keeps every intermediate result, and joins everything at the end. Much learning for few weights, and short ways for the gradient." },
  C3k2: { name: "C3k2", text: "The successor of C2f in YOLO11 and YOLO26: the same split and join, with other small blocks inside." },
  A2C2f: { name: "A2C2f", text: "YOLOv12’s block. In the backbone it uses area attention: the map is cut into large areas, and the cells of an area look at each other as in a transformer. In the neck it uses convolutions." },
  SPPF: { name: "SPPF", text: "Three max poolings in a row, joined with their input. Each cell now also knows what is 5, 9 and 13 cells around it." },
  C2PSA: { name: "C2PSA", text: "Self-attention on the coarsest map: every cell can look at every other cell. It is only used here because there are few cells." },
  Upsample: { name: "Upsample", text: "Doubles the side of the map by repeating every value. It has no weights." },
  Concat: { name: "Concat", text: "Stacks the maps of two layers. The next block learns how to mix them. It has no weights." },
  Detect: { name: "Detect", text: "The head. It reads three maps and gives a box and 80 class scores for every cell." },
};
const nf = (v: number) => v.toLocaleString("en-US");

/** The layer list of four published YOLO versions: sizes, weights and connections, for any input size. */
export function YoloAnatomyDemo() {
  const [version, setVersion] = useState("YOLOv8");
  const [size, setSize] = useState(0);
  const [side, setSide] = useState(640);
  const [pick, setPick] = useState(2);
  const { backbone, rows } = ANATOMY[version];
  const last = rows.length - 1;
  const at = Math.min(pick, last);
  const part = (i: number): Part => (i === last ? "Head" : i < backbone ? "Backbone" : "Neck");
  const total = rows.reduce((a, r) => a + r[4][size], 0);
  const most = Math.max(...rows.map((r) => r[4][size]));
  const sum = (p: Part) => rows.reduce((a, r, i) => a + (part(i) === p ? r[4][size] : 0), 0);
  const cells = [8, 16, 32].map((s) => (side / s) ** 2);
  const row = rows[at];
  const from = Array.isArray(row[0]) ? row[0].map((f) => (f < 0 ? at + f : f)) : [row[0]];
  const block = BLOCKS[row[1]] ?? { name: row[1], text: "" };
  const shape = (i: number) => (rows[i][2] ? `${rows[i][3][size]} maps of ${side / rows[i][2]} × ${side / rows[i][2]}` : `${nf(cells.reduce((a, b) => a + b, 0))} predictions`);

  return (
    <DemoFrame title="The anatomy of published YOLOs" subtitle="Every layer of four versions in five sizes, counted from the original model files. Click a layer to see what it does and what it reads.">
      <div data-demo="yolo-anatomy" data-total={total} className="space-y-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Choice label="Version" options={Object.keys(ANATOMY).map((v) => [v, v])} value={version} onChange={setVersion} />
          <Choice label="Size" options={SIZES.map((s, i) => [i, s])} value={size} onChange={setSize} />
          <div className="w-64">
            <Slider label="Side of the picture" value={side} min={320} max={1280} step={64} onChange={setSide} format={(v) => `${v} px`} />
          </div>
        </div>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(10rem,1fr))] gap-2">
          <Stat label="Weights">{nf(total)}</Stat>
          {(["Backbone", "Neck", "Head"] as Part[]).map((p) => (
            <Stat key={p} label={p}>
              <span style={{ color: COLORS[p] }}>{Math.round((100 * sum(p)) / total)} %</span>
            </Stat>
          ))}
          <Stat label="Predictions">{nf(cells.reduce((a, b) => a + b, 0))}</Stat>
        </div>
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
          <div className="overflow-hidden rounded-xl border border-border text-sm">
            <div className="grid grid-cols-[2rem_5.5rem_minmax(0,1fr)_5.5rem] gap-2 border-b border-border bg-soft px-3 py-1.5 text-foreground/75">
              <span>No.</span>
              <span>Block</span>
              <span>Share of the weights</span>
              <span className="text-right">Weights</span>
            </div>
            {rows.map((r, i) => (
              <button
                key={i}
                type="button"
                aria-pressed={i === at}
                aria-label={`Layer ${i}, ${r[1]}`}
                onClick={() => setPick(i)}
                className={`grid w-full grid-cols-[2rem_5.5rem_minmax(0,1fr)_5.5rem] items-center gap-2 px-3 py-1 text-left ${i === at ? "bg-accent/20 font-semibold" : from.includes(i) ? "bg-accent-2/15" : "hover:bg-soft"}`}
              >
                <span className="font-mono text-foreground/75">{i}</span>
                <span style={{ color: COLORS[part(i)] }}>{r[1]}</span>
                <span className="h-3 overflow-hidden rounded bg-soft-strong">
                  <span className="block h-full rounded" style={{ width: `${(100 * r[4][size]) / most}%`, backgroundColor: COLORS[part(i)] }} />
                </span>
                <span className="text-right font-mono tabular-nums">{r[4][size] ? nf(r[4][size]) : "0"}</span>
              </button>
            ))}
          </div>
          <div className="space-y-3 rounded-xl bg-inset p-4 text-sm lg:sticky lg:top-24">
            <p className="text-base font-bold" style={{ color: COLORS[part(at)] }}>
              Layer {at}: {block.name}
            </p>
            <p>{block.text}</p>
            <dl className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-x-3 gap-y-1.5">
              <dt className="text-foreground/75">Reads</dt>
              <dd>
                {from.map((f) => (
                  <span key={f} className="block">
                    {f < 0 ? `the picture, 3 maps of ${side} × ${side}` : `layer ${f} (${rows[f][1]}), ${shape(f)}`}
                  </span>
                ))}
              </dd>
              <dt className="text-foreground/75">Gives</dt>
              <dd>{shape(at)}</dd>
              {row[2] > 0 && (
                <>
                  <dt className="text-foreground/75">Stride</dt>
                  <dd>
                    {row[2]}: one cell stands for {row[2]} × {row[2]} pixels
                  </dd>
                </>
              )}
              <dt className="text-foreground/75">Weights</dt>
              <dd>
                {nf(row[4][size])}, {((100 * row[4][size]) / total).toFixed(1)} % of the network
              </dd>
            </dl>
            <p className="text-foreground/80">The number of weights does not depend on the size of the picture. The number of cells does, and with it the time.</p>
          </div>
        </div>
      </div>
    </DemoFrame>
  );
}
