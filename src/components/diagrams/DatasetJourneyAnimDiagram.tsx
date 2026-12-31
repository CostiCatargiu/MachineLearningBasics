"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";
import { AMBER, CYAN, GREEN, PINK, VIOLET } from "./palette";

// An example with 100 photos: 10 without a usable license, 6 duplicates, 84 kept from 14 clips of 6 photos.
const DROP_LICENSE = new Set([7, 15, 23, 38, 41, 56, 62, 74, 85, 93]);
const DROP_DUP = new Set([12, 29, 47, 58, 71, 96]);
const kept = Array.from({ length: 100 }, (_, i) => i).filter((i) => !DROP_LICENSE.has(i) && !DROP_DUP.has(i));
// The split takes whole clips: 10 clips for training, 2 for validation, 2 for testing.
const PARTS = [
  { name: "Train", clips: 10, c: VIOLET },
  { name: "Validation", clips: 2, c: AMBER },
  { name: "Test", clips: 2, c: GREEN },
];
const count = PARTS.map((p) => p.clips * 6);

const steps: AnimStep[] = [
  { label: <><b>Collect</b> photos that look like the real use, or find a public dataset (34.2). Here: 100 photos.</> },
  { label: <><b>Read the licenses</b> (34.3). Ten photos may not be used for this product, so they go.</> },
  { label: <><b>Label</b> every photo with a written guide (34.4). Pink is a defect, blue is a good part.</> },
  { label: <><b>Check</b> the quality (34.6). Six photos are near-copies of others and leave too: {kept.length} are left.</> },
  { label: <><b>Split</b> by clip, not by photo (34.5): {count[0]} to train, {count[1]} to validate, {count[2]} to test. Each small block is one clip.</> },
  { label: <><b>Train</b> a first model and look at its mistakes on the validation photos, never on the test photos.</> },
  { label: <>Its mistakes show what is missing, so you <b>go back and collect more of that</b> (34.7). A dataset is never made in one pass.</> },
];
const STAGES = ["Collect", "License", "Label", "Check", "Split", "Train", "Improve"];

const D = 17;
const gridAt = (i: number) => [226 + (i % 20) * D, 92 + Math.floor(i / 20) * 24];
/** Position of the k-th kept photo after the split: clips are 3 x 2 blocks. */
function splitAt(k: number): [number, number, number] {
  const clip = Math.floor(k / 6);
  const j = k % 6;
  const part = clip < 10 ? 0 : clip < 12 ? 1 : 2;
  const local = part === 0 ? clip : part === 1 ? clip - 10 : clip - 12;
  const x0 = [48, 420, 584][part] + (part === 0 ? local % 5 : local) * 66;
  const y0 = part === 0 ? 100 + Math.floor(local / 5) * 58 : 128;
  return [x0 + (j % 3) * D, y0 + Math.floor(j / 3) * D, part];
}
const defect = (i: number) => (i * 37 + 11) % 5 === 0;

export function DatasetJourneyAnimDiagram() {
  return (
    <AnimatedDiagram
      phoneScroll
      title="The life of a dataset"
      steps={steps}
      ariaLabel="100 photos as dots. Ten are dropped for their license, all are labelled, six near-copies are removed, and the 84 left are split by clip into 60 for training, 12 for validation and 12 for testing. The mistakes of the first model lead back to collecting more data."
      caption="The counts are an example. The numbers in brackets are the sections of this lesson."
    >
      {(s) => (
        <svg viewBox="0 0 760 270" className="mx-auto h-auto w-full max-w-4xl">
          <defs>
            <marker id="dj-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="13" markerHeight="13" orient="auto" markerUnits="userSpaceOnUse">
              <path d="M0 0 L10 5 L0 10 z" fill={AMBER} />
            </marker>
          </defs>
          {STAGES.map((t, i) => {
            const x = 12 + i * 106;
            const on = i === s;
            return (
              <g key={t}>
                <rect x={x} y={16} width={98} height={32} rx={16} fill={on ? AMBER : "currentColor"} fillOpacity={on ? 0.35 : i < s ? 0.12 : 0.04} stroke={on ? AMBER : "currentColor"} strokeOpacity={on ? 1 : 0.3} strokeWidth={on ? 2.5 : 1.2} />
                <text x={x + 49} y={37} textAnchor="middle" fontSize={14.5} fontWeight={on ? 700 : 500} fill="currentColor" opacity={i <= s ? 1 : 0.5}>
                  {t}
                </text>
              </g>
            );
          })}
          <path d="M697 52 C 697 74, 61 74, 61 54" fill="none" stroke={AMBER} strokeWidth={2.5} strokeDasharray="8 5" markerEnd="url(#dj-arrow)" opacity={s === 6 ? 1 : 0} />
          {PARTS.map((p, i) => (
            <g key={p.name} opacity={s >= 4 ? 1 : 0}>
              <rect x={[30, 402, 566][i]} y={82} width={[352, 146, 146][i]} height={124} rx={12} fill={p.c} fillOpacity={0.09} stroke={p.c} strokeWidth={s === 5 && i === 1 ? 3.5 : 2} />
              <text x={[206, 475, 639][i]} y={230} textAnchor="middle" fontSize={15} fontWeight={700} fill="currentColor">
                {p.name}: {count[i]}
              </text>
              <text x={[206, 475, 639][i]} y={250} textAnchor="middle" fontSize={13.5} fill="currentColor" opacity={0.7}>
                {["the model learns from these", "find mistakes here", "locked until the end"][i]}
              </text>
            </g>
          ))}
          {Array.from({ length: 100 }, (_, i) => {
            const [x, y] = gridAt(i);
            const gone = (s >= 1 && DROP_LICENSE.has(i)) || (s >= 3 && DROP_DUP.has(i));
            const k = kept.indexOf(i);
            const [sx, sy] = s >= 4 && k >= 0 ? splitAt(k) : [x, y];
            const c = s >= 2 ? (defect(i) ? PINK : CYAN) : "currentColor";
            const wrong = s >= 5 && k >= 60 && k < 72 && k % 5 === 1;
            return (
              <g key={i} opacity={gone ? (s === 1 && DROP_LICENSE.has(i)) || (s === 3 && DROP_DUP.has(i)) ? 0.2 : 0 : 1} style={{ transform: `translate(${sx}px, ${sy}px)` }}>
                <circle r={6} fill={c} fillOpacity={s >= 2 ? 0.85 : 0.45} />
                <circle r={9.5} fill="none" stroke={AMBER} strokeWidth={3} opacity={wrong ? 1 : 0} />
              </g>
            );
          })}
          <text x={387} y={250} textAnchor="middle" fontSize={16} fontWeight={700} fill="currentColor" opacity={s < 4 ? 1 : 0}>
            {[100, 90, 90, 84][Math.min(s, 3)]} photos
          </text>
        </svg>
      )}
    </AnimatedDiagram>
  );
}
