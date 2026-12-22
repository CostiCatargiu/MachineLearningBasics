"use client";

import { useMemo, useState } from "react";
import { DemoFrame, Slider, Button } from "./ui";
import { Choice, ChoiceRow } from "./toolbox/Choice";
import { CLASSES, CLIPS_PER_CLASS, FRAMES, runAll, type Pt, type Split } from "./data34/splitLeakage";

const COLORS = ["#f59e0b", "#22d3ee", "#f472b6"];
const NAMES = ["class A", "class B", "class C"];
const SIZE = 300;
const LIM = 3.2;
const pct = (v: number) => `${Math.round(v * 100)} %`;
const points = (n: number) => `${n} ${n === 1 ? "point" : "points"}`;

function Scatter({ data, split, fresh, showFresh, lim, label }: { data: Pt[]; split: Split; fresh: Pt[]; showFresh: boolean; lim: number; label: string }) {
  const edge = (v: number) => Math.max(-lim + 0.05, Math.min(lim - 0.05, v));
  // Rounded so the server and the browser print the same attribute values (no hydration mismatch).
  const sx = (x: number) => Math.round(((edge(x) + lim) / (2 * lim)) * SIZE * 100) / 100;
  const sy = (y: number) => Math.round((SIZE - ((edge(y) + lim) / (2 * lim)) * SIZE) * 100) / 100;
  const wrongN = split.wrong.filter(Boolean).length;
  const freshWrong = split.newWrong.filter(Boolean).length;
  return (
    <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="mx-auto block h-auto w-full max-w-[400px] rounded-lg border border-border bg-inset text-foreground" role="img" aria-label={label}>
      {showFresh
        ? fresh.map((p, i) => (
            <circle key={`f${i}`} cx={sx(p.x)} cy={sy(p.y)} r={2.6} fill={COLORS[p.label]} fillOpacity={split.newWrong[i] ? 0.95 : 0.35} stroke={split.newWrong[i] ? "currentColor" : "none"} strokeWidth={0.8} />
          ))
        : data.map((p, i) =>
            split.test[i] ? null : <circle key={i} cx={sx(p.x)} cy={sy(p.y)} r={2.2} fill={COLORS[p.label]} fillOpacity={0.3} />,
          )}
      {!showFresh &&
        data.map((p, i) => {
          if (!split.test[i]) return null;
          const x = sx(p.x);
          const y = sy(p.y);
          return split.wrong[i] ? (
            <g key={i} stroke="currentColor" strokeWidth={1.6}>
              <circle cx={x} cy={y} r={3.6} fill={COLORS[p.label]} />
              <line x1={x - 5} y1={y - 5} x2={x + 5} y2={y + 5} />
              <line x1={x - 5} y1={y + 5} x2={x + 5} y2={y - 5} />
            </g>
          ) : (
            <circle key={i} cx={x} cy={y} r={3.6} fill={COLORS[p.label]} stroke="currentColor" strokeWidth={1} />
          );
        })}
      <text x={6} y={SIZE - 6} fontSize={11} fill="currentColor" fillOpacity={0.7}>
        {showFresh ? `${freshWrong} of ${fresh.length} new frames wrong` : `${wrongN} of ${split.testN} test frames wrong`}
      </text>
    </svg>
  );
}

function Panel({ title, note, split, data, fresh, showFresh, lim, leak }: { title: string; note: string; split: Split; data: Pt[]; fresh: Pt[]; showFresh: boolean; lim: number; leak: number }) {
  const gap = split.testAcc - split.newAcc;
  return (
    <div className="min-w-0 space-y-2 rounded-xl border border-border bg-soft p-3">
      <div>
        <div className="font-semibold">{title}</div>
        <div className="text-xs text-foreground/70">{note}</div>
      </div>
      <Scatter data={data} split={split} fresh={fresh} showFresh={showFresh} lim={lim} label={`${title}: ${split.testN} test frames from ${split.testClips} clips, test accuracy ${pct(split.testAcc)}, new clips ${pct(split.newAcc)}`} />
      <div className="grid grid-cols-2 gap-2 text-center">
        <div className="rounded-lg border border-border bg-panel px-1 py-1.5">
          <div className="text-[11px] text-foreground/70">Test accuracy</div>
          <div className="font-mono text-xl font-semibold" data-acc="test">{pct(split.testAcc)}</div>
        </div>
        <div className="rounded-lg border border-border bg-panel px-1 py-1.5">
          <div className="text-[11px] text-foreground/70">New clips</div>
          <div className="font-mono text-xl font-semibold" data-acc="new">{pct(split.newAcc)}</div>
        </div>
      </div>
      <p className="text-xs text-foreground/75">
        {split.testN} test frames from {split.testClips} clips. {Math.round(leak * 100)} % of them have a frame of the same clip in training.{" "}
        <span className={Math.abs(gap) >= 0.15 ? "font-semibold text-pink-700 dark:text-pink-300" : "text-emerald-700 dark:text-emerald-300"}>
          Test minus new clips: {gap >= 0 ? "+" : ""}
          {points(Math.round(gap * 100))}.
        </span>
      </p>
    </div>
  );
}

/** Frames from video clips split two ways: a random split of frames lets near-twins leak into the test set, a split by clip does not. */
export function SplitLeakageDemo() {
  const [share, setShare] = useState(0.2);
  const [seed, setSeed] = useState(1);
  const [showFresh, setShowFresh] = useState(false);
  const r = useMemo(() => runAll(seed, share), [seed, share]);

  const lim = LIM;

  const leakShare = (s: Split) => {
    const trainClips = new Set(r.data.filter((_, i) => !s.test[i]).map((p) => p.clip));
    const leaked = r.data.filter((p, i) => s.test[i] && trainClips.has(p.clip)).length;
    return s.testN ? leaked / s.testN : 0;
  };
  const leakR = leakShare(r.random);
  const leakG = leakShare(r.group);

  const gapR = r.random.testAcc - r.random.newAcc;
  const gapG = Math.abs(r.group.testAcc - r.group.newAcc);
  const verdict =
    gapR >= 0.1
      ? `The random split reports ${pct(r.random.testAcc)} but new clips get ${pct(r.random.newAcc)}: the test frames had near-twins in training. The split by clip reports ${pct(r.group.testAcc)}, ${points(Math.round(gapG * 100))} from the new-clips score.`
      : `This time the random split reports ${pct(r.random.testAcc)} and new clips get ${pct(r.random.newAcc)}, a gap of only ${points(Math.round(gapR * 100))}. Try other seeds: on most of them the random split promises far more than new clips deliver.`;

  return (
    <DemoFrame
      title="Why a random split can lie"
      subtitle={`${CLASSES * CLIPS_PER_CLASS} short clips of ${FRAMES} frames each. Frames of one clip are almost identical and share one label. A 1-nearest-neighbour model labels each test frame like its closest training frame.`}
    >
      <div data-demo="split-leakage" className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
          <Slider label="Test share" value={share} min={0.1} max={0.5} step={0.05} onChange={setShare} format={(v) => `${Math.round(v * 100)} %`} />
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-sm text-foreground/80" data-seed={seed}>
              seed {seed}
            </span>
            <Button onClick={() => setSeed((s) => Math.max(1, s - 1))} disabled={seed <= 1}>
              Previous data
            </Button>
            <Button onClick={() => setSeed((s) => s + 1)}>New data</Button>
          </div>
        </div>
        <ChoiceRow label="Points shown">
          <Choice active={!showFresh} onClick={() => setShowFresh(false)}>
            Train and test frames
          </Choice>
          <Choice active={showFresh} onClick={() => setShowFresh(true)}>
            New clips
          </Choice>
        </ChoiceRow>

        <div className="grid gap-4 md:grid-cols-2">
          <Panel title="Random split of frames" note="Each frame goes to test by chance, so most test frames have twins from the same clip in training." split={r.random} data={r.data} fresh={r.fresh} showFresh={showFresh} lim={lim} leak={leakR} />
          <Panel title="Split by clip (group split)" note="Whole clips go to test, so the model never saw any frame of a test clip." split={r.group} data={r.data} fresh={r.fresh} showFresh={showFresh} lim={lim} leak={leakG} />
        </div>

        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-foreground/80">
          {NAMES.map((n, i) => (
            <span key={n} className="flex items-center gap-1.5">
              <span className="inline-block h-3 w-3 rounded-full" style={{ background: COLORS[i] }} />
              {n}
            </span>
          ))}
          {showFresh ? (
            <span>faint: right, outlined: wrong ({r.fresh.length} frames from {r.fresh.length / FRAMES} new clips)</span>
          ) : (
            <span>faint: training frame, outlined: test frame, crossed: test frame labelled wrong</span>
          )}
        </div>

        <p className={`rounded-lg border px-3 py-2 text-sm ${gapR >= 0.1 ? "border-pink-400/50 bg-pink-400/10" : "border-border bg-soft"}`} data-verdict>
          {verdict}
        </p>
      </div>
    </DemoFrame>
  );
}
