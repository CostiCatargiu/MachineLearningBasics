"use client";

import { useState } from "react";
import { DemoFrame } from "./ui";
import { CONCEPTS, MATCH_COLORS, type Panel } from "./frameworks/compareData";
import { highlightPython } from "./frameworks/highlight";

const COLUMNS = [
  { id: "pytorch", name: "PyTorch", color: "#f97316" },
  { id: "keras", name: "TensorFlow / Keras", color: "#fbbf24" },
  { id: "numpy", name: "NumPy (by hand)", color: "#22d3ee" },
] as const;

function CodePanel({
  name,
  color,
  panel,
  match,
  colorOf,
  hover,
  setHover,
}: {
  name: string;
  color: string;
  panel: Panel;
  match: boolean;
  colorOf: (k?: string) => string | undefined;
  hover: string | null;
  setHover: (k: string | null) => void;
}) {
  return (
    <div className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-inset">
      <div className="flex items-center gap-2 border-b border-border px-3 py-2 text-sm font-semibold">
        <span className="h-2.5 w-2.5 rounded-full" style={{ background: color }} aria-hidden />
        {name}
      </div>
      {panel.lines ? (
        <pre className="py-2 font-mono text-[12.5px] leading-6" onMouseLeave={() => setHover(null)}>
          {panel.lines.map((l, i) => {
            const c = match ? colorOf(l.k) : undefined;
            const active = match && hover !== null && l.k === hover;
            const dim = match && hover !== null && l.k !== hover;
            return (
              <div
                key={i}
                data-line-key={l.k}
                onMouseEnter={() => match && setHover(l.k ?? null)}
                onClick={() => match && setHover(l.k ?? null)}
                className={`border-l-[3px] pr-3 whitespace-pre-wrap transition-opacity ${dim ? "opacity-35" : ""}`}
                style={{
                  // wrapped parts of a long line start further right, so they read as one line
                  paddingLeft: "1.6rem",
                  textIndent: "-1rem",
                  borderLeftColor: c ?? "transparent",
                  background: active && c ? `${c}2e` : undefined,
                }}
              >
                {highlightPython(l.code)}
              </div>
            );
          })}
        </pre>
      ) : null}
      {panel.note && (
        <p className={`px-3 pb-3 text-sm text-foreground/65 ${panel.lines ? "" : "pt-3"}`}>
          {panel.lines ? "" : "Not available. "}
          {panel.note}
        </p>
      )}
    </div>
  );
}

export function FrameworkCompare() {
  const [ci, setCi] = useState(0);
  const [match, setMatch] = useState(true);
  const [hover, setHover] = useState<string | null>(null);
  const c = CONCEPTS[ci];

  const keys: string[] = [];
  for (const col of COLUMNS)
    for (const l of c[col.id].lines ?? []) if (l.k && !keys.includes(l.k)) keys.push(l.k);
  const colorOf = (k?: string) => (k ? MATCH_COLORS[keys.indexOf(k) % MATCH_COLORS.length] : undefined);

  return (
    <DemoFrame
      title="The same idea in three libraries"
      subtitle="Pick a task to see it in PyTorch, in TensorFlow with Keras, and in plain NumPy. With matching on, lines that do the same job share a color; hover or tap a line to light up its counterparts."
    >
      <div data-demo="framework-compare" className="space-y-4">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Task">
          {CONCEPTS.map((x, i) => (
            <button
              key={x.id}
              role="tab"
              aria-selected={ci === i}
              data-concept={x.id}
              onClick={() => {
                setCi(i);
                setHover(null);
              }}
              className={`rounded-md px-3 py-1 text-sm ${ci === i ? "bg-accent text-white" : "bg-soft text-foreground/70 hover:bg-soft-strong"}`}
            >
              {x.label}
            </button>
          ))}
          <label className="ml-auto flex cursor-pointer items-center gap-2 self-center text-sm text-foreground/75">
            <input
              type="checkbox"
              checked={match}
              onChange={(e) => {
                setMatch(e.target.checked);
                setHover(null);
              }}
            />
            Match lines
          </label>
        </div>

        <div className="grid gap-3 lg:grid-cols-3">
          {COLUMNS.map((col) => (
            <CodePanel
              key={col.id}
              name={col.name}
              color={col.color}
              panel={c[col.id]}
              match={match}
              colorOf={colorOf}
              hover={hover}
              setHover={setHover}
            />
          ))}
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <div className="rounded-lg border border-border bg-soft p-3 text-sm">
            <div className="mb-1 text-xs font-semibold tracking-wider text-pink-300 uppercase">The difference</div>
            {c.difference}
          </div>
          <div className="rounded-lg border border-border bg-soft p-3 text-sm">
            <div className="mb-1 text-xs font-semibold tracking-wider text-emerald-300 uppercase">The same idea</div>
            {c.same}
          </div>
        </div>
      </div>
    </DemoFrame>
  );
}
