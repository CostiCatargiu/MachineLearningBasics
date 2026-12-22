"use client";

import { useEffect, useMemo, useState } from "react";
import type { ReactNode, SVGProps } from "react";
import { DemoFrame, Button, seeded } from "./ui";
import { type Box, boxH, boxW, intersection, area, iou, jitter, lerpBox, nms, round } from "./detection/geometry";
import { Scene, SCENE_H, SCENE_W, type SceneObject } from "./detection/Scene";

const CYAN = "#22d3ee";
const GREEN = "#34d399";
const AMBER = "#fbbf24";

type Cls = "car" | "person";
const CLASS_COLOR: Record<Cls, string> = { car: GREEN, person: CYAN };

const OBJECTS: (SceneObject & { cls: Cls })[] = [
  { kind: "car", cls: "car", box: { x1: 30, y1: 122, x2: 170, y2: 202 }, color: "#7c5cff" },
  { kind: "person", cls: "person", box: { x1: 194, y1: 96, x2: 226, y2: 192 }, color: "#f472b6" },
  { kind: "car", cls: "car", box: { x1: 258, y1: 112, x2: 378, y2: 178 }, color: "#f472b6" },
];

const TWO_STAGES = ["Backbone", "Proposals", "RoI pooling", "Classify, refine", "NMS"];
const ONE_STAGES = ["Backbone", "Grid predictions", "NMS"];
const LAST = TWO_STAGES.length;
const SUB_MS = 130;

/* ---------------------------------------------------------------- feature map */

const FM_COLS = 16;
const FM_ROWS = 9;
const FM_W = SCENE_W / FM_COLS;
const FM_H = SCENE_H / FM_ROWS;

/** Fraction of box b covered by objects: a stand-in for how strongly the feature map responds there. */
function activation(b: Box) {
  let v = 0;
  for (const o of OBJECTS) {
    const inter = intersection(b, o.box);
    if (inter) v = Math.max(v, area(inter) / area(b));
  }
  return v;
}

function makeFeatureMap() {
  const rand = seeded(3);
  const cells: { r: number; c: number; v: number }[] = [];
  for (let r = 0; r < FM_ROWS; r++)
    for (let c = 0; c < FM_COLS; c++) {
      const b = { x1: c * FM_W, y1: r * FM_H, x2: (c + 1) * FM_W, y2: (r + 1) * FM_H };
      cells.push({ r, c, v: round(Math.min(1, 0.08 + 0.85 * activation(b) + rand() * 0.12), 2) });
    }
  return cells;
}

const FEATURE_MAP = makeFeatureMap();

function FeatureMap({ opacity }: { opacity: number }) {
  return (
    <g opacity={opacity} pointerEvents="none">
      {FEATURE_MAP.map((cell) => (
        <rect
          key={`${cell.r}-${cell.c}`}
          x={cell.c * FM_W + 0.5}
          y={cell.r * FM_H + 0.5}
          width={FM_W - 1}
          height={FM_H - 1}
          fill={CYAN}
          fillOpacity={round(cell.v * 0.75, 3)}
        />
      ))}
    </g>
  );
}

/* ---------------------------------------------------------------- two-stage data */

type Proposal = { box: Box; cls: Cls | null; refined: Box; score: number };

function makeProposals(n: number): Proposal[] {
  const rand = seeded(11);
  const raw: Box[] = [];
  const perObject = n >= 12 ? 3 : 2;
  for (const o of OBJECTS) for (let k = 0; k < perObject; k++) raw.push(jitter(o.box, rand, 0.15));
  while (raw.length < n) {
    const w = 30 + rand() * 80;
    const h = 24 + rand() * 60;
    const x1 = rand() * (SCENE_W - w);
    const y1 = 30 + rand() * (SCENE_H - 30 - h);
    raw.push({ x1: round(x1), y1: round(y1), x2: round(x1 + w), y2: round(y1 + h) });
  }
  // Shuffle, so the region head meets objects and background in a mixed order.
  for (let i = raw.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [raw[i], raw[j]] = [raw[j], raw[i]];
  }
  return raw.map((box) => {
    let best = -1;
    let bestIou = 0;
    OBJECTS.forEach((o, i) => {
      const v = iou(box, o.box);
      if (v > bestIou) {
        bestIou = v;
        best = i;
      }
    });
    const hit = best >= 0 && bestIou >= 0.4;
    return {
      box,
      cls: hit ? OBJECTS[best].cls : null,
      refined: hit ? lerpBox(box, OBJECTS[best].box, 0.75) : box,
      score: hit ? round(0.6 + bestIou * 0.37, 2) : round(0.05 + rand() * 0.2, 2),
    };
  });
}

/* ---------------------------------------------------------------- one-stage data */

type GridCell = { r: number; c: number; obj: number };
type GridPred = { box: Box; cls: Cls; score: number; cell: { r: number; c: number } };

function makeGrid(g: number) {
  const rand = seeded(23);
  const cw = SCENE_W / g;
  const ch = SCENE_H / g;
  const cells: GridCell[] = [];
  const preds: GridPred[] = [];
  for (let r = 0; r < g; r++)
    for (let c = 0; c < g; c++) {
      const cell = { x1: c * cw, y1: r * ch, x2: (c + 1) * cw, y2: (r + 1) * ch };
      const owner = OBJECTS.find((o) => {
        const cx = (o.box.x1 + o.box.x2) / 2;
        const cy = (o.box.y1 + o.box.y2) / 2;
        return cx >= cell.x1 && cx < cell.x2 && cy >= cell.y1 && cy < cell.y2;
      });
      if (owner) {
        const b = owner.box;
        const w = boxW(b);
        const h = boxH(b);
        const s1 = round(0.86 + rand() * 0.1, 2);
        const s2 = round(0.45 + rand() * 0.25, 2);
        preds.push({ box: jitter(b, rand, 0.03), cls: owner.cls, score: s1, cell: { r, c } });
        // The second box of the same cell: a slightly different shape around the same object.
        preds.push({
          box: {
            x1: round(b.x1 - 0.08 * w),
            y1: round(b.y1 + 0.06 * h),
            x2: round(b.x2 - 0.04 * w),
            y2: round(b.y2 + 0.08 * h),
          },
          cls: owner.cls,
          score: s2,
          cell: { r, c },
        });
        cells.push({ r, c, obj: s1 });
      } else {
        cells.push({ r, c, obj: round(Math.min(0.25, 0.3 * activation(cell) + rand() * 0.05), 2) });
      }
    }
  return { cells, preds, cw, ch };
}

/* ---------------------------------------------------------------- drawing helpers */

function Tag({ box, color, children }: { box: Box; color: string; children: string }) {
  const w = children.length * 6.8 + 6;
  const above = box.y1 >= 16;
  return (
    <g pointerEvents="none">
      <rect x={box.x1} y={above ? box.y1 - 16 : box.y1} width={w} height={16} rx={2} fill={color} />
      <text x={box.x1 + 3} y={above ? box.y1 - 4 : box.y1 + 12} fontSize={12} fontWeight={600} fill="#0b1020">
        {children}
      </text>
    </g>
  );
}

function Rect({ box, ...rest }: { box: Box } & SVGProps<SVGRectElement>) {
  return <rect x={box.x1} y={box.y1} width={boxW(box)} height={boxH(box)} fill="none" {...rest} />;
}

function StageChips({ names, stage }: { names: string[]; stage: number }) {
  return (
    <div className="mb-2 flex flex-wrap gap-1.5">
      {names.map((name, i) => {
        const n = i + 1;
        const cls =
          n === stage
            ? "bg-accent text-white"
            : n < stage
              ? "bg-emerald-500/15 text-emerald-300"
              : "bg-soft text-foreground/55";
        return (
          <span key={name} className={`rounded-md px-2 py-0.5 text-xs font-medium transition ${cls}`}>
            {n < stage ? "✓ " : `${n}. `}
            {name}
          </span>
        );
      })}
    </div>
  );
}

function Panel({
  title,
  chips,
  caption,
  counter,
  children,
}: {
  title: string;
  chips: ReactNode;
  caption: string;
  counter: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col rounded-xl border border-border bg-soft p-3">
      <h5 className="mb-2 text-sm font-semibold">{title}</h5>
      {chips}
      <svg viewBox={`0 0 ${SCENE_W} ${SCENE_H}`} className="w-full select-none rounded-lg bg-inset text-foreground">
        {children}
      </svg>
      <p className="mt-2 min-h-[4.5rem] text-sm text-foreground/80">{caption}</p>
      <div className="mt-auto rounded-lg bg-inset px-3 py-2 text-sm">{counter}</div>
    </div>
  );
}

/* ---------------------------------------------------------------- demo */

export function DetectorPipelines({ proposals = 16, grid = 5 }: { proposals?: number; grid?: number }) {
  const nProp = Math.round(Math.min(30, Math.max(8, proposals)));
  const g = Math.round(Math.min(7, Math.max(3, grid)));
  const props = useMemo(() => makeProposals(nProp), [nProp]);
  const yolo = useMemo(() => makeGrid(g), [g]);

  const [t, setT] = useState(0);
  const [sub, setSub] = useState(0);
  const [playing, setPlaying] = useState(false);

  const busy = (t === 3 || t === 4) && sub < nProp;

  // Inside the RoI pooling and the head stages, visit the proposals one at a time.
  useEffect(() => {
    if (!busy) return;
    const id = setTimeout(() => setSub((v) => v + 1), SUB_MS);
    return () => clearTimeout(id);
  }, [busy, sub]);

  useEffect(() => {
    if (!playing || t >= LAST || busy) return;
    const id = setTimeout(
      () => {
        setT((v) => v + 1);
        setSub(0);
      },
      t === 0 ? 300 : 1900,
    );
    return () => clearTimeout(id);
  }, [playing, t, busy]);

  const step = () => {
    setT((v) => Math.min(LAST, v + 1));
    setSub(0);
  };
  const reset = () => {
    setPlaying(false);
    setT(0);
    setSub(0);
  };

  const twoStage = t;
  const oneStage = Math.min(t, ONE_STAGES.length);
  const oneDone = t >= ONE_STAGES.length;
  const twoDone = t >= LAST;

  const final2 = useMemo(() => {
    const objs = props.filter((p) => p.cls !== null);
    const keep = nms(
      objs.map((p) => p.refined),
      objs.map((p) => p.score),
      0.5,
    );
    return keep.map((i) => objs[i]);
  }, [props]);
  const final1 = useMemo(() => {
    const keep = nms(
      yolo.preds.map((p) => p.box),
      yolo.preds.map((p) => p.score),
      0.5,
    );
    return keep.map((i) => yolo.preds[i]);
  }, [yolo]);

  const regionsDone = t < 4 ? 0 : t === 4 ? Math.min(sub, nProp) : nProp;
  const cur = Math.min(sub, nProp - 1);

  /* ---------------- two-stage picture */
  let twoPic: ReactNode = null;
  let twoCaption = "The input image. Press Play or Step to run both detectors on it.";
  if (twoStage === 1) {
    twoCaption = "A CNN backbone runs once over the whole image and gives a feature map: a coarse grid with many channels.";
    twoPic = <FeatureMap opacity={0.85} />;
  } else if (twoStage === 2) {
    twoCaption = `The region proposal network slides over the feature map. At each position it scores anchor boxes and keeps ${nProp} proposals that might contain an object.`;
    twoPic = (
      <>
        <FeatureMap opacity={0.25} />
        {props.map((p, i) => (
          <Rect key={i} box={p.box} stroke={AMBER} strokeWidth={1.5} strokeDasharray="5 3" />
        ))}
      </>
    );
  } else if (twoStage === 3) {
    const p = props[cur];
    twoCaption = `RoI pooling cuts the part of the feature map under each proposal and pools it to a fixed size, here 4 × 4 (7 × 7 in Faster R-CNN). Region ${Math.min(sub + 1, nProp)} of ${nProp}.`;
    const cells: ReactNode[] = [];
    for (let r = 0; r < 4; r++)
      for (let c = 0; c < 4; c++) {
        const cb = {
          x1: p.box.x1 + (c * boxW(p.box)) / 4,
          y1: p.box.y1 + (r * boxH(p.box)) / 4,
          x2: p.box.x1 + ((c + 1) * boxW(p.box)) / 4,
          y2: p.box.y1 + ((r + 1) * boxH(p.box)) / 4,
        };
        cells.push(
          <rect
            key={`${r}-${c}`}
            x={322 + c * 18}
            y={8 + r * 18}
            width={17}
            height={17}
            fill={CYAN}
            fillOpacity={round(0.1 + 0.8 * activation(cb), 3)}
          />,
        );
      }
    twoPic = (
      <>
        <FeatureMap opacity={0.25} />
        {props.map((q, i) => (
          <Rect key={i} box={q.box} stroke={AMBER} strokeWidth={1} strokeOpacity={i === cur ? 0 : 0.35} strokeDasharray="5 3" />
        ))}
        <Rect box={p.box} stroke={AMBER} strokeWidth={3} fill={AMBER} fillOpacity={0.15} />
        <line x1={p.box.x2} y1={p.box.y1} x2={318} y2={42} stroke={AMBER} strokeOpacity={0.7} strokeDasharray="3 3" />
        <rect x={318} y={4} width={80} height={80} rx={4} className="fill-panel" stroke="currentColor" strokeOpacity={0.3} />
        {cells}
        <text x={358} y={97} textAnchor="middle" fontSize={12} fill="currentColor" fillOpacity={0.7}>
          4 × 4 crop
        </text>
      </>
    );
  } else if (twoStage === 4) {
    twoCaption = `A small head network runs once per region. It gives class probabilities (or "background") and a correction that moves the box onto the object. Region ${regionsDone} of ${nProp}.`;
    twoPic = (
      <>
        <FeatureMap opacity={0.15} />
        {props.map((p, i) => {
          if (i >= sub) {
            const active = i === sub;
            return (
              <Rect
                key={i}
                box={p.box}
                stroke={AMBER}
                strokeWidth={active ? 3 : 1}
                strokeOpacity={active ? 1 : 0.35}
                strokeDasharray="5 3"
              />
            );
          }
          if (p.cls === null) return <Rect key={i} box={p.box} stroke="currentColor" strokeOpacity={0.2} strokeWidth={1} />;
          return <Rect key={i} box={p.refined} stroke={CLASS_COLOR[p.cls]} strokeWidth={1.8} />;
        })}
      </>
    );
  } else if (twoStage === 5) {
    twoCaption = `Several regions found the same object. Non-maximum suppression keeps the best box for each one: ${final2.length} detections.`;
    twoPic = (
      <>
        {final2.map((p, i) => (
          <g key={i}>
            <Rect box={p.refined} stroke={CLASS_COLOR[p.cls!]} strokeWidth={3} />
            <Tag box={p.refined} color={CLASS_COLOR[p.cls!]}>{`${p.cls} ${p.score.toFixed(2)}`}</Tag>
          </g>
        ))}
      </>
    );
  }

  /* ---------------- one-stage picture */
  let onePic: ReactNode = null;
  let oneCaption = "The same input image.";
  if (oneStage === 1) {
    oneCaption = "The same kind of backbone runs once over the whole image and gives a feature map.";
    onePic = <FeatureMap opacity={0.85} />;
  } else if (oneStage === 2) {
    oneCaption = `The image is split into a ${g} × ${g} grid. In the same pass, every cell predicts box offsets, an objectness score (the number) and class probabilities. The cell that holds an object's center is responsible for it. Low scores are dropped.`;
    onePic = (
      <>
        <FeatureMap opacity={0.15} />
        {yolo.cells.map((cell) => {
          const hot = cell.obj >= 0.5;
          return (
            <g key={`${cell.r}-${cell.c}`}>
              <rect
                x={cell.c * yolo.cw}
                y={cell.r * yolo.ch}
                width={yolo.cw}
                height={yolo.ch}
                fill={hot ? AMBER : "none"}
                fillOpacity={0.18}
                stroke="currentColor"
                strokeOpacity={0.35}
              />
              <text
                x={cell.c * yolo.cw + 4}
                y={cell.r * yolo.ch + 13}
                fontSize={11}
                fontWeight={hot ? 700 : 400}
                fill="currentColor"
                fillOpacity={hot ? 0.95 : 0.5}
              >
                {cell.obj.toFixed(2)}
              </text>
            </g>
          );
        })}
        {yolo.preds.map((p, i) => {
          const cx = (p.cell.c + 0.5) * yolo.cw;
          const cy = (p.cell.r + 0.5) * yolo.ch;
          const strong = p.score >= 0.8;
          return (
            <g key={i}>
              <Rect box={p.box} stroke={CLASS_COLOR[p.cls]} strokeWidth={strong ? 2 : 1.5} strokeDasharray={strong ? undefined : "5 3"} />
              <circle cx={cx} cy={cy} r={3.5} fill={AMBER} />
            </g>
          );
        })}
      </>
    );
  } else if (oneStage === 3) {
    oneCaption = oneDone && !twoDone
      ? `Done. Non-maximum suppression removed the duplicate boxes: ${final1.length} detections. The two-stage detector is still working.`
      : `Done. Non-maximum suppression removed the duplicate boxes: ${final1.length} detections.`;
    onePic = (
      <>
        {final1.map((p, i) => (
          <g key={i}>
            <Rect box={p.box} stroke={CLASS_COLOR[p.cls]} strokeWidth={3} />
            <Tag box={p.box} color={CLASS_COLOR[p.cls]}>{`${p.cls} ${p.score.toFixed(2)}`}</Tag>
          </g>
        ))}
      </>
    );
  }

  return (
    <DemoFrame
      title="Two-stage and one-stage detectors"
      subtitle="Both detectors look at the same street scene. The two-stage detector first proposes regions, then examines each one. The one-stage detector predicts every box in a single pass."
    >
      <div data-demo="detector-pipelines">
        <div className="grid gap-4 md:grid-cols-2">
          <Panel
            title="Two-stage (Faster R-CNN style)"
            chips={<StageChips names={TWO_STAGES} stage={twoStage} />}
            caption={twoCaption}
            counter={
              <span>
                Network passes per image:{" "}
                <span className="whitespace-nowrap font-mono font-semibold text-amber-300">
                  {t === 0 ? "0" : `1 + ${regionsDone} region${regionsDone === 1 ? "" : "s"}`}
                </span>
              </span>
            }
          >
            <Scene objects={OBJECTS} opacity={twoStage === 0 || twoStage === LAST ? 1 : 0.55} />
            {twoPic}
          </Panel>
          <Panel
            title="One-stage (YOLO style)"
            chips={<StageChips names={ONE_STAGES} stage={t > ONE_STAGES.length ? ONE_STAGES.length + 1 : oneStage} />}
            caption={oneCaption}
            counter={
              <span>
                Network passes per image:{" "}
                <span className="font-mono font-semibold text-emerald-300">{t === 0 ? "0" : "1"}</span>
                {oneDone && <span className="ml-2 text-xs text-foreground/60">finished after step {ONE_STAGES.length}</span>}
              </span>
            }
          >
            <Scene objects={OBJECTS} opacity={oneStage === 0 || oneStage === ONE_STAGES.length ? 1 : 0.55} />
            {onePic}
          </Panel>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Button primary onClick={() => (twoDone ? (reset(), setPlaying(true)) : setPlaying(!playing))}>
            {playing && !twoDone ? "❚❚ Pause" : twoDone ? "↺ Replay" : "▶ Play"}
          </Button>
          <Button onClick={step} disabled={(playing && !twoDone) || twoDone}>
            Step
          </Button>
          <Button onClick={reset}>Reset</Button>
          <span className="text-sm text-foreground/60">
            Step {t} of {LAST}
          </span>
        </div>
        <p className="mt-3 rounded-lg border border-border bg-inset px-3 py-2 text-xs text-foreground/60">
          Illustrative numbers, not benchmarks. Real two-stage detectors examine hundreds of proposals per image (R-CNN used
          about 2,000), and real one-stage detectors predict thousands of boxes before non-maximum suppression.
        </p>
      </div>
    </DemoFrame>
  );
}
