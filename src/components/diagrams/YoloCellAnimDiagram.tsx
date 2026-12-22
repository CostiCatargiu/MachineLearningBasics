"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";
import { ObjShape } from "../demos/onestage/scene";

// The worked example of lesson 18: a person in a 448 × 448 image, S = 7.
const IMG = 448;
const S = 7;
const CELL = IMG / S;
const BOX = { x1: 244, y1: 38, x2: 356, y2: 262 };
const CX = (BOX.x1 + BOX.x2) / 2;
const CY = (BOX.y1 + BOX.y2) / 2;
const COL = Math.floor(CX / CELL);
const ROWI = Math.floor(CY / CELL);
const TX = (CX - COL * CELL) / CELL;
const TY = (CY - ROWI * CELL) / CELL;
const TW = (BOX.x2 - BOX.x1) / IMG;
const TH = (BOX.y2 - BOX.y1) / IMG;
const CONF = 0.9;
const P_PERSON = 0.8;
const SCORE = CONF * P_PERSON;
const THR = 0.2;
const B = 2;

const n = (v: number, d = 2) => String(Number(v.toFixed(d)));

const steps: AnimStep[] = [
  { label: `The image is ${IMG} × ${IMG} pixels. A person has the box (${BOX.x1}, ${BOX.y1}, ${BOX.x2}, ${BOX.y2}).`, ms: 2200 },
  { label: `YOLO splits the image into a ${S} × ${S} grid, so each cell is ${IMG} / ${S} = ${CELL} pixels wide and high.` },
  { label: `The center of the box is ((${BOX.x1} + ${BOX.x2}) / 2, (${BOX.y1} + ${BOX.y2}) / 2) = (${CX}, ${CY}).` },
  {
    label: (
      <>
        Column ⌊{CX} / {CELL}⌋ = ⌊{n(CX / CELL)}⌋ = {COL} and row ⌊{CY} / {CELL}⌋ = ⌊{n(CY / CELL)}⌋ = {ROWI}: this cell is{" "}
        <b className="text-foreground">responsible</b> for the person.
      </>
    ),
    ms: 2600,
  },
  {
    label: `The cell covers x from ${COL * CELL} to ${(COL + 1) * CELL} and y from ${ROWI * CELL} to ${(ROWI + 1) * CELL}. The center sits at x = ${CX - COL * CELL} / ${CELL} = ${n(TX, 4)} and y = ${CY - ROWI * CELL} / ${CELL} = ${n(TY, 5)} inside it.`,
    ms: 3000,
  },
  { label: `The size is measured on the whole image: w = ${BOX.x2 - BOX.x1} / ${IMG} = ${n(TW)} and h = ${BOX.y2 - BOX.y1} / ${IMG} = ${n(TH)}. The box is much larger than its cell.`, ms: 2600 },
  { label: `These four numbers and a confidence, here ${CONF}, are one of the cell's B = ${B} boxes.` },
  {
    label: (
      <>
        The cell&apos;s class probabilities give P(person | object) = {P_PERSON}, so the person score is {CONF} × {P_PERSON} = <b className="text-foreground">{n(SCORE)}</b>.
      </>
    ),
    ms: 2400,
  },
  { label: `${n(SCORE)} is above the threshold ${THR}, so the box goes on to NMS. All ${S * S} cells do this in the same pass: ${S * S * B} boxes in total.`, ms: 2800 },
];

const PINK = "#f472b6";
const AMBER = "#fbbf24";
const VIOLET = "#7c5cff";
const GREEN = "#34d399";
const MONO = { fontFamily: "var(--font-geist-mono), ui-monospace, monospace" };

const G = 0.6; // image scale
const OX = 26;
const OY = 26;
const ix = (v: number) => OX + v * G;
const iy = (v: number) => OY + v * G;

/** The image with the grid, 300 × 300. */
function Picture({ s }: { s: number }) {
  const cell = CELL * G;
  return (
    <g fill="currentColor">
      <rect x={ix(0)} y={iy(0)} width={IMG * G} height={IMG * G} rx={4} fill="currentColor" fillOpacity={0.04} stroke="currentColor" strokeOpacity={0.4} />
      <rect x={ix(0)} y={iy(280)} width={IMG * G} height={168 * G} fill="currentColor" fillOpacity={0.05} />
      <ObjShape o={{ kind: "person", name: "person", color: PINK, box: { x1: ix(BOX.x1 + 26), y1: iy(BOX.y1 + 6), x2: ix(BOX.x2 - 26), y2: iy(BOX.y2 - 4) } }} />
      <rect x={ix(BOX.x1)} y={iy(BOX.y1)} width={(BOX.x2 - BOX.x1) * G} height={(BOX.y2 - BOX.y1) * G} fill="none" stroke={PINK} strokeWidth={2.5} />

      {Array.from({ length: S * S }, (_, k) => {
        const r = Math.floor(k / S);
        const c = k % S;
        const resp = r === ROWI && c === COL;
        return (
          <rect
            key={k}
            x={ix(c * CELL)}
            y={iy(r * CELL)}
            width={cell}
            height={cell}
            fill={resp ? AMBER : VIOLET}
            fillOpacity={resp ? (s >= 3 ? 0.4 : 0) : s === 8 ? 0.16 : 0}
            stroke="currentColor"
            strokeOpacity={s >= 1 ? 0.3 : 0}
          />
        );
      })}
      <rect x={ix(COL * CELL)} y={iy(ROWI * CELL)} width={cell} height={cell} fill="none" stroke={AMBER} strokeWidth={2.5} opacity={s >= 3 ? 1 : 0} />

      <g fontSize={13} textAnchor="middle" opacity={s >= 1 ? 0.75 : 0}>
        {Array.from({ length: S }, (_, i) => (
          <g key={i}>
            <text x={ix(i * CELL + CELL / 2)} y={OY - 8} fontWeight={i === COL && s >= 3 ? 700 : 400}>
              {i}
            </text>
            <text x={OX - 10} y={iy(i * CELL + CELL / 2) + 4} fontWeight={i === ROWI && s >= 3 ? 700 : 400}>
              {i}
            </text>
          </g>
        ))}
      </g>

      <g opacity={s >= 2 ? 1 : 0}>
        <line x1={ix(CX)} x2={ix(CX)} y1={iy(0)} y2={iy(CY)} stroke="currentColor" strokeOpacity={0.5} strokeDasharray="4 3" />
        <line x1={ix(0)} x2={ix(CX)} y1={iy(CY)} y2={iy(CY)} stroke="currentColor" strokeOpacity={0.5} strokeDasharray="4 3" />
        <circle cx={ix(CX)} cy={iy(CY)} r={5} fill={AMBER} stroke="currentColor" strokeWidth={1.2} />
        <text x={ix(CX) + 8} y={iy(CY) + 18} fontSize={13} fontWeight={600}>
          ({CX}, {CY})
        </text>
      </g>

      <g opacity={s >= 5 && s <= 6 ? 1 : 0} fontSize={13} fontWeight={600}>
        <line x1={ix(BOX.x1)} x2={ix(BOX.x2)} y1={iy(BOX.y2) + 12} y2={iy(BOX.y2) + 12} stroke={PINK} strokeWidth={2} />
        <text x={ix(CX)} y={iy(BOX.y2) + 28} textAnchor="middle">
          w = {n(TW)}
        </text>
        <line x1={ix(BOX.x2) + 10} x2={ix(BOX.x2) + 10} y1={iy(BOX.y1)} y2={iy(BOX.y2)} stroke={PINK} strokeWidth={2} />
        <text x={ix(BOX.x2) + 16} y={iy(BOX.y2) - 30}>h = {n(TH)}</text>
      </g>
    </g>
  );
}

const Z = 2.4; // zoom of the cell inset
const ZS = CELL * Z;

/** The zoomed cell, 154 × 190. */
function Inset({ s }: { s: number }) {
  const on = s >= 4;
  const dx = (CX - COL * CELL) * Z;
  const dy = (CY - ROWI * CELL) * Z;
  return (
    <g fill="currentColor" opacity={s >= 3 ? 1 : 0.25}>
      <text x={0} y={12} fontSize={13} fontWeight={600}>
        Cell (row {ROWI}, column {COL})
      </text>
      <rect x={0} y={24} width={ZS} height={ZS} fill={AMBER} fillOpacity={0.15} stroke={AMBER} strokeWidth={2} />
      <g opacity={on ? 1 : 0}>
        <line x1={0} x2={dx} y1={24 + dy} y2={24 + dy} stroke={VIOLET} strokeWidth={2} />
        <line x1={dx} x2={dx} y1={24} y2={24 + dy} stroke={VIOLET} strokeWidth={2} />
        <text x={dx / 2} y={24 + dy - 6} fontSize={13} textAnchor="middle">
          {CX - COL * CELL} px
        </text>
        <text x={dx + 5} y={24 + dy / 2 + 4} fontSize={13}>
          {CY - ROWI * CELL} px
        </text>
      </g>
      <circle cx={dx} cy={24 + dy} r={6} fill={AMBER} stroke="currentColor" strokeWidth={1.2} opacity={s >= 3 ? 1 : 0} />
      <text x={0} y={24 + ZS + 18} fontSize={13} opacity={0.75}>
        {COL * CELL} to {(COL + 1) * CELL} across
      </text>
      <text x={0} y={24 + ZS + 34} fontSize={13} opacity={0.75}>
        {ROWI * CELL} to {(ROWI + 1) * CELL} down
      </text>
    </g>
  );
}

const ROWS = [
  { k: "x", v: n(TX, 4), at: 4 },
  { k: "y", v: n(TY, 5), at: 4 },
  { k: "w", v: n(TW), at: 5 },
  { k: "h", v: n(TH), at: 5 },
  { k: "conf", v: String(CONF), at: 6 },
  { k: "P(person)", v: String(P_PERSON), at: 7 },
  { k: "score", v: n(SCORE), at: 7 },
];

/** The cell's numbers, 150 × 190. */
function Vector({ s }: { s: number }) {
  return (
    <g fill="currentColor" fontSize={13}>
      <text x={0} y={12} fontWeight={600}>
        The cell outputs
      </text>
      {ROWS.map((r, i) => {
        const y = 24 + i * 24;
        const on = s >= r.at;
        const score = r.k === "score";
        return (
          <g key={r.k} opacity={on ? 1 : 0.2}>
            <rect x={0} y={y} width={146} height={21} rx={4} fill={score ? GREEN : i < 5 ? AMBER : VIOLET} fillOpacity={on ? (score ? 0.35 : 0.15) : 0.05} />
            <text x={8} y={y + 15}>
              {r.k}
            </text>
            <text x={138} y={y + 15} textAnchor="end" fontWeight={700} style={MONO} opacity={on ? 1 : 0}>
              {r.v}
            </text>
          </g>
        );
      })}
    </g>
  );
}

/** One object in YOLOv1: its responsible cell, the numbers that cell predicts, and the score. */
export function YoloCellAnimDiagram() {
  return (
    <AnimatedDiagram
      title="Which cell predicts the person, and what it outputs"
      steps={steps}
      ariaLabel={`Animation of the worked example. A 448 by 448 image with a person box from (244, 38) to (356, 262) is split into a 7 by 7 grid of 64 pixel cells. The box center (300, 150) falls in row 2, column 4, which is highlighted. A zoom of that cell shows the center at 44 and 22 pixels from its corner, so x = 0.6875 and y = 0.34375. The size relative to the image is w = 0.25 and h = 0.5. With confidence 0.9 and P(person) = 0.8, the score is 0.72, above the threshold 0.2.`}
      caption="x and y are measured inside the responsible cell, w and h on the whole image. Rows and columns count from 0."
    >
      {(s) => (
        <div>
          <svg viewBox="0 0 660 312" className="mx-auto hidden h-auto w-full max-w-4xl sm:block">
            <Picture s={s} />
            <g transform="translate(330 26)">
              <Inset s={s} />
            </g>
            <g transform="translate(500 26)">
              <Vector s={s} />
            </g>
          </svg>
          <svg viewBox="0 0 340 538" className="mx-auto block h-auto w-full max-w-sm sm:hidden">
            <Picture s={s} />
            <g transform="translate(10 318)">
              <Inset s={s} />
            </g>
            <g transform="translate(186 318)">
              <Vector s={s} />
            </g>
          </svg>
        </div>
      )}
    </AnimatedDiagram>
  );
}
