"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";
import { type Box, intersection, iou, nmsRounds } from "../demos/detection/geometry";

// The worked example of lesson 16: six boxes around three objects, IoU threshold 0.5.
const BOXES: Box[] = [
  { x1: 10, y1: 10, x2: 110, y2: 110 },
  { x1: 20, y1: 15, x2: 120, y2: 115 },
  { x1: 200, y1: 40, x2: 280, y2: 140 },
  { x1: 60, y1: 60, x2: 160, y2: 160 },
  { x1: 205, y1: 50, x2: 290, y2: 150 },
  { x1: 70, y1: 65, x2: 165, y2: 170 },
];
const SCORES = [0.95, 0.9, 0.85, 0.8, 0.7, 0.6];
const OBJECTS: Box[] = [
  { x1: 14, y1: 12, x2: 112, y2: 110 },
  { x1: 64, y1: 62, x2: 162, y2: 164 },
  { x1: 202, y1: 44, x2: 284, y2: 144 },
];
const NAMES = "ABCDEF";
const THR = 0.5;
const ROUNDS = nmsRounds(BOXES, SCORES, THR);
const KEPT = ROUNDS.map((r) => NAMES[r.keep]);

const f2 = (v: number) => v.toFixed(2);
const I = (a: number, b: number) => f2(iou(BOXES[a], BOXES[b]));

type Phase = { kind: "intro" | "result" } | { kind: "keep" | "iou" | "remove" | "iouremove"; r: number };
const PHASES: Phase[] = [
  { kind: "intro" },
  { kind: "keep", r: 0 },
  { kind: "iou", r: 0 },
  { kind: "remove", r: 0 },
  { kind: "keep", r: 1 },
  { kind: "iouremove", r: 1 },
  { kind: "keep", r: 2 },
  { kind: "iouremove", r: 2 },
  { kind: "result" },
];

const steps: AnimStep[] = [
  { label: `Six candidate boxes around three objects, sorted by score from A (${f2(SCORES[0])}) to F (${f2(SCORES[5])}). The IoU threshold is ${THR}.`, ms: 2600 },
  { label: <>Round 1: A has the highest score, {f2(SCORES[0])}, so A is <b className="text-foreground">kept</b>.</> },
  { label: `IoU of A with every box left: B ${I(0, 1)}, D ${I(0, 3)}, F ${I(0, 5)}. C and E do not touch A.`, ms: 2600 },
  { label: <>Only B is above {THR}, so B is <b className="text-foreground">removed</b>. D stays: {I(0, 3)} is far below {THR}, because D is a second object.</>, ms: 2800 },
  { label: `Round 2: C, D, E and F are left. C has the highest score, ${f2(SCORES[2])}, so C is kept.` },
  { label: `IoU of C with E is ${I(2, 4)}, above ${THR}: E is removed. D and F do not touch C.`, ms: 2400 },
  { label: `Round 3: D and F are left. D has the higher score, ${f2(SCORES[3])}, so D is kept.` },
  { label: `IoU of D with F is ${I(3, 5)}, above ${THR}: F is removed. No boxes are left.`, ms: 2200 },
  { label: <>Result: {KEPT.slice(0, -1).join(", ")} and {KEPT[KEPT.length - 1]} survive, <b className="text-foreground">one box per object</b>.</>, ms: 2800 },
];

type Status = "wait" | "keep" | "doomed" | "gone";
function stateAt(s: number) {
  const status: Status[] = BOXES.map(() => "wait");
  for (const p of PHASES.slice(0, s + 1)) {
    if (p.kind === "keep") status[ROUNDS[p.r].keep] = "keep";
    if (p.kind === "iou") ROUNDS[p.r].removed.forEach((i) => (status[i] = "doomed"));
    if (p.kind === "remove" || p.kind === "iouremove") ROUNDS[p.r].removed.forEach((i) => (status[i] = "gone"));
  }
  const p = PHASES[s];
  const round = "r" in p ? p.r : -1;
  const showIou = p.kind === "iou" || p.kind === "remove" || p.kind === "iouremove";
  return { status, round, showIou };
}

const VIOLET = "#7c5cff";
const AMBER = "#fbbf24";
const GREEN = "#34d399";
const PINK = "#f472b6";
const COLOR: Record<Status, string> = { wait: AMBER, keep: GREEN, doomed: PINK, gone: PINK };
const WORD: Record<Status, string> = { wait: "left", keep: "kept", doomed: "IoU > 0.5", gone: "removed" };

const K = 1.05;
const X = (v: number) => 18 + v * K;
const Y = (v: number) => 30 + v * K;
// Where each box's letter sits, so the six letters do not collide.
const LABEL_AT: ("tl" | "br")[] = ["tl", "br", "tl", "tl", "br", "br"];
const ROW = 30;

function Picture({ s }: { s: number }) {
  const { status, round, showIou } = stateAt(s);
  const keep = round >= 0 ? ROUNDS[round].keep : -1;
  return (
    <g>
      <text x={18} y={18} fontSize={14} fontWeight={600} fill="currentColor">
        The image
      </text>
      <rect x={X(0)} y={Y(0)} width={300 * K} height={180 * K} rx={6} fill="currentColor" fillOpacity={0.03} stroke="currentColor" strokeOpacity={0.3} />
      {OBJECTS.map((o, i) => (
        <rect key={i} x={X(o.x1) + 6} y={Y(o.y1) + 6} width={(o.x2 - o.x1) * K - 12} height={(o.y2 - o.y1) * K - 12} rx={18} fill="currentColor" fillOpacity={0.08} />
      ))}
      {ROUNDS.flatMap((r, ri) =>
        r.ious
          .filter((o) => o.iou > 0)
          .map((o) => {
            const b = intersection(BOXES[r.keep], BOXES[o.idx])!;
            return (
              <rect
                key={`${ri}-${o.idx}`}
                x={X(b.x1)}
                y={Y(b.y1)}
                width={(b.x2 - b.x1) * K}
                height={(b.y2 - b.y1) * K}
                fill={VIOLET}
                opacity={ri === round && showIou ? 0.35 : 0}
              />
            );
          }),
      )}
      {BOXES.map((_, j) => {
        const i = BOXES.length - 1 - j;
        const b = BOXES[i];
        const st = status[i];
        return (
          <rect
            key={i}
            x={X(b.x1)}
            y={Y(b.y1)}
            width={(b.x2 - b.x1) * K}
            height={(b.y2 - b.y1) * K}
            fill={COLOR[st]}
            fillOpacity={st === "keep" ? 0.12 : 0.04}
            stroke={COLOR[st]}
            strokeWidth={i === keep ? 3.5 : 2}
            strokeDasharray={st === "doomed" ? "7 4" : undefined}
            opacity={st === "gone" ? 0.14 : 1}
          />
        );
      })}
      {BOXES.map((b, i) => {
        const tl = LABEL_AT[i] === "tl";
        return (
          <text
            key={i}
            x={tl ? X(b.x1) + 5 : X(b.x2) - 5}
            y={tl ? Y(b.y1) + 16 : Y(b.y2) - 6}
            textAnchor={tl ? "start" : "end"}
            fontSize={15}
            fontWeight={700}
            fill="currentColor"
            opacity={status[i] === "gone" ? 0.25 : 1}
          >
            {NAMES[i]}
          </text>
        );
      })}
    </g>
  );
}

/** The table of boxes. Its top-left corner is at (0, 0); it is 316 wide and 200 high. */
function Table({ s }: { s: number }) {
  const { status, round, showIou } = stateAt(s);
  const keep = round >= 0 ? ROUNDS[round].keep : -1;
  const ious = round >= 0 && showIou ? ROUNDS[round].ious : [];
  return (
    <g fontSize={14} fill="currentColor">
      <g fontWeight={600} opacity={0.75}>
        <text x={12} y={14}>
          Box
        </text>
        <text x={100} y={14} textAnchor="end">
          Score
        </text>
        <text x={194} y={14} textAnchor="end">
          {keep >= 0 && showIou ? `IoU with ${NAMES[keep]}` : "IoU"}
        </text>
        <text x={222} y={14}>
          Status
        </text>
      </g>
      {BOXES.map((_, i) => {
        const y = 44 + i * ROW;
        const st = status[i];
        const v = ious.find((o) => o.idx === i);
        return (
          <g key={i} opacity={st === "gone" ? 0.45 : 1}>
            <rect x={0} y={y - 20} width={316} height={ROW - 3} rx={6} fill={COLOR[st]} fillOpacity={i === keep ? 0.24 : 0.07} />
            <text x={12} y={y} fontWeight={700}>
              {NAMES[i]}
            </text>
            <text x={100} y={y} textAnchor="end">
              {f2(SCORES[i])}
            </text>
            <text x={194} y={y} textAnchor="end" fontWeight={v && v.iou > THR ? 700 : 400}>
              {v ? (v.iou === 0 ? "0" : f2(v.iou)) : ""}
            </text>
            <circle cx={230} cy={y - 5} r={5} fill={COLOR[st]} />
            <text x={242} y={y}>
              {WORD[st]}
            </text>
          </g>
        );
      })}
    </g>
  );
}

/** Greedy NMS on the six boxes of the worked example, round by round. */
export function NmsAnimDiagram() {
  return (
    <AnimatedDiagram
      title="Non-maximum suppression, round by round"
      steps={steps}
      ariaLabel="Animation of non-maximum suppression on six boxes A to F with IoU threshold 0.5. Round 1 keeps A and removes B, whose IoU with A is 0.75. Round 2 keeps C and removes E, IoU 0.69. Round 3 keeps D and removes F, IoU 0.75. A, C and D survive, one box per object."
      caption="Green boxes are kept, pink boxes are removed. The violet areas are the overlaps that IoU measures."
    >
      {(s) => (
        <div>
          <svg viewBox="0 0 690 232" className="mx-auto hidden h-auto w-full max-w-4xl sm:block">
            <Picture s={s} />
            <g transform="translate(356 14)">
              <Table s={s} />
            </g>
          </svg>
          <svg viewBox="0 0 350 440" className="mx-auto block h-auto w-full max-w-sm sm:hidden">
            <Picture s={s} />
            <g transform="translate(18 232)">
              <Table s={s} />
            </g>
          </svg>
        </div>
      )}
    </AnimatedDiagram>
  );
}
