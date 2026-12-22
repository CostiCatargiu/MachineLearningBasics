"use client";

import { useMemo, useState } from "react";
import { DemoFrame, Slider } from "./ui";
import { detect, encodeDetText } from "./ovd23/detectToy";
import { StreetScene } from "./ovd23/StreetScene";

const PALETTE = ["#7c5cff", "#22d3ee", "#f472b6", "#34d399", "#fb923c", "#60a5fa"];
const MAX_PROMPTS = 6;
const PRESETS: { text: string; note: string }[] = [
  { text: "person, car, backpack", note: "the default" },
  { text: "bag", note: "a wider word" },
  { text: "backpack, suitcase", note: "two precise words" },
  { text: "cat", note: "not in the scene" },
  { text: "dog, cat", note: "the right class competes" },
  { text: "traffic light", note: "a look-alike" },
  { text: "umbrella", note: "an unknown word" },
];

const parse = (s: string) => {
  const out: string[] = [];
  for (const p of s.split(",")) {
    const t = p.trim().toLowerCase().replace(/\s+/g, " ");
    if (t && !out.includes(t) && out.length < MAX_PROMPTS) out.push(t);
  }
  return out;
};

/** Open-vocabulary detection on a drawn scene: region embeddings scored against typed prompts, a threshold and NMS. */
export function OpenVocabDetectDemo() {
  const [text, setText] = useState(PRESETS[0].text);
  const [thr, setThr] = useState(0.6);
  const [nms, setNms] = useState(true);
  const [showAll, setShowAll] = useState(false);

  const prompts = useMemo(() => parse(text), [text]);
  const dets = useMemo(() => detect(prompts, thr, nms ? 0.5 : 1.01), [prompts, thr, nms]);
  const unknown = prompts.flatMap((p) => {
    const e = encodeDetText(p);
    return e.unknown.length ? [`"${p}": ${e.unknown.join(", ")}${e.known === 0 ? " (no known word, so it matches nothing)" : ""}`] : [];
  });
  const kept = dets.filter((d) => d.status === "kept").sort((a, b) => b.score - a.score);
  const nSup = dets.filter((d) => d.status === "suppressed").length;
  const nBelow = dets.filter((d) => d.status === "below").length;

  return (
    <DemoFrame
      title="Detect what you type"
      subtitle="The scene has 10 candidate regions, each with an example region embedding chosen by hand. Your prompts go through a toy text encoder; every region is scored against every prompt by cosine similarity, keeps its best prompt, and must pass the threshold and NMS."
    >
      <div className="space-y-4">
        <label className="block">
          <span className="mb-1 block text-sm text-foreground/80">Class prompts, separated by commas (at most {MAX_PROMPTS})</span>
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            aria-label="Class prompts"
            data-testid="ovd-prompts"
            className="w-full rounded-lg border border-border bg-background/60 px-3 py-1.5 text-sm"
          />
        </label>
        <div className="flex flex-wrap gap-1.5 text-xs">
          {PRESETS.map((p) => (
            <button
              key={p.text}
              type="button"
              onClick={() => setText(p.text)}
              className={`rounded-md border px-2 py-1 text-left ${text === p.text ? "border-accent bg-accent/15 text-foreground" : "border-border bg-soft text-foreground/85 hover:bg-soft-strong"}`}
            >
              <span className="font-semibold">{p.text}</span> <span className="text-foreground/60">· {p.note}</span>
            </button>
          ))}
        </div>
        {unknown.length > 0 && <p className="text-xs text-foreground/70">The toy encoder skips words it does not know: {unknown.join("; ")}. A real text encoder knows almost any word.</p>}

        <div className="space-y-4">
          <svg viewBox="0 0 640 360" className="mx-auto h-auto w-full max-w-3xl rounded-xl border border-border text-foreground" role="img" aria-label="A street scene with detected boxes for the typed prompts" data-testid="ovd-scene">
            <StreetScene />
            {showAll &&
              dets.map((d) => (
                <g key={`c${d.region.id}`}>
                  <rect
                    x={d.region.x}
                    y={d.region.y}
                    width={d.region.w}
                    height={d.region.h}
                    fill="none"
                    stroke={d.status === "suppressed" ? PALETTE[d.best % PALETTE.length] : "currentColor"}
                    strokeOpacity={d.status === "suppressed" ? 0.9 : 0.45}
                    strokeWidth={1.5}
                    strokeDasharray="5 4"
                  />
                  <text x={d.region.x + 3} y={d.region.y + d.region.h - 4} fontSize={15} fill="currentColor" opacity={0.8}>
                    {`#${d.region.id}`}
                  </text>
                </g>
              ))}
            {kept.map((d) => {
              const c = PALETTE[d.best % PALETTE.length];
              const r = d.region;
              const label = `${prompts[d.best]} ${d.score.toFixed(2)}`;
              const tw = Math.round(label.length * 10 + 12);
              const ty = r.y >= 26 ? r.y - 25 : r.y + 1;
              const tx = Math.min(r.x, 640 - tw);
              return (
                <g key={`k${r.id}`}>
                  <rect x={r.x} y={r.y} width={r.w} height={r.h} fill={c} fillOpacity={0.08} stroke={c} strokeWidth={3} />
                  <rect x={tx} y={ty} width={tw} height={24} rx={3} fill={c} fillOpacity={0.3} stroke={c} />
                  <text x={tx + 6} y={ty + 18} fontSize={18} fontWeight={700} fill="currentColor">
                    {label}
                  </text>
                </g>
              );
            })}
          </svg>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-3">
              <Slider label="Score threshold" value={thr} min={0.3} max={0.95} step={0.01} onChange={setThr} />
              <label className="flex items-center gap-2 text-sm text-foreground/85">
                <input type="checkbox" checked={nms} onChange={(e) => setNms(e.target.checked)} />
                NMS (IoU above 0.5, same class)
              </label>
              <label className="flex items-center gap-2 text-sm text-foreground/85">
                <input type="checkbox" checked={showAll} onChange={(e) => setShowAll(e.target.checked)} />
                Show all candidate regions
              </label>
            </div>
            <div className="rounded-lg border border-border bg-background/40 p-3 text-sm" data-testid="ovd-summary">
              <p>
                <b>{kept.length}</b> {kept.length === 1 ? "box" : "boxes"} kept
                {nms && (
                  <>
                    , <b>{nSup}</b> removed by NMS
                  </>
                )}
                , <b>{nBelow}</b> below the threshold.
              </p>
              <ul className="mt-2 space-y-0.5 text-xs">
                {kept.map((d) => (
                  <li key={d.region.id}>
                    <span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-sm" style={{ background: PALETTE[d.best % PALETTE.length] }} />
                    {`#${d.region.id} ${prompts[d.best]} ${d.score.toFixed(3)}`}
                    <span className="text-foreground/60">{` (really a ${d.region.what.replace(/ \(.*\)$/, "")})`}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[30rem] text-xs" data-testid="ovd-table">
            <thead>
              <tr className="border-b border-border text-left text-foreground/70">
                <th className="py-1 pr-2 font-medium">Region (what it really is)</th>
                {prompts.map((p, j) => (
                  <th key={p} className="px-1 py-1 text-right font-medium">
                    <span className="mr-1 inline-block h-2 w-2 rounded-sm" style={{ background: PALETTE[j % PALETTE.length] }} />
                    {p}
                  </th>
                ))}
                <th className="py-1 pl-2 text-right font-medium">Result</th>
              </tr>
            </thead>
            <tbody>
              {dets.map((d) => (
                <tr key={d.region.id} className={`border-b border-border/50 ${d.status === "kept" ? "font-semibold" : ""}`}>
                  <td className="py-1 pr-2 whitespace-nowrap">{`#${d.region.id} ${d.region.what}`}</td>
                  {d.scores.map((s, j) => (
                    <td key={j} className={`px-1 py-1 text-right font-mono ${j === d.best ? "text-foreground" : "text-foreground/55"}`}>
                      {s.toFixed(2)}
                    </td>
                  ))}
                  <td className="py-1 pl-2 text-right whitespace-nowrap">
                    {d.status === "kept" ? "kept" : d.status === "suppressed" ? `NMS, overlaps #${d.by}` : d.best < 0 ? "no match" : "below threshold"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-foreground/60">
          Scores here are plain cosine similarities of example vectors. Real detectors usually turn the similarity into a score with a learned scale and a sigmoid, so their numbers are on a different scale, but the threshold works the same way.
        </p>
      </div>
    </DemoFrame>
  );
}
