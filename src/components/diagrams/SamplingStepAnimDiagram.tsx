"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

// One generation step with example logits: divide by T, exponentiate, normalise, top-p cut, rescale, sample.
const WORDS = ["sunny", "cloudy", "rainy", "cold", "purple", "banana"];
const LOGITS = [3.0, 2.4, 2.0, 1.2, -1.0, -2.5];
const T = 0.7;
const TOP_P = 0.9;
const R = 0.7; // the random number of the example

const SCALED = LOGITS.map((z) => z / T);
const EXP = SCALED.map((z) => Math.exp(z));
const SUM = EXP.reduce((a, b) => a + b, 0);
const PROB = EXP.map((e) => e / SUM);
const CUM = PROB.map((_, i) => PROB.slice(0, i + 1).reduce((a, b) => a + b, 0));
const KEEP = CUM.findIndex((c) => c >= TOP_P) + 1;
const KEPT_SUM = CUM[KEEP - 1];
const FINAL = PROB.map((p, i) => (i < KEEP ? p / KEPT_SUM : 0));
const FCUM = FINAL.map((_, i) => FINAL.slice(0, i + 1).reduce((a, b) => a + b, 0));
const PICK = FCUM.findIndex((c) => R < c);

const f2 = (v: number) => v.toFixed(2);
const f3 = (v: number) => v.toFixed(3);
const list = (v: number[], f: (x: number) => string, n = v.length) => v.slice(0, n).map(f).join(", ");

type Stage = { title: string; values: number[]; fmt: (v: number) => string };
const STAGES: Stage[] = [
  { title: "Logits from the model", values: LOGITS, fmt: (v) => v.toFixed(1) },
  { title: `Logits divided by T = ${T}`, values: SCALED, fmt: f2 },
  { title: "e to the power of each", values: EXP, fmt: f2 },
  { title: `Divided by their sum, ${f2(SUM)}`, values: PROB, fmt: f3 },
  { title: `Top-p = ${TOP_P}: keep until the total reaches ${TOP_P}`, values: PROB.map((p, i) => (i < KEEP ? p : 0)), fmt: f3 },
  { title: `Rescaled: divided by ${f3(KEPT_SUM)}`, values: FINAL, fmt: f3 },
  { title: "Draw a random number between 0 and 1", values: FINAL, fmt: f3 },
  { title: `Draw: ${R} falls in "${WORDS[PICK]}"`, values: FINAL, fmt: f3 },
];

const steps: AnimStep[] = [
  { label: `The prompt is "The weather today is". The model gives one logit per token; 6 of them are shown: ${list(LOGITS, (v) => v.toFixed(1))}.`, ms: 2800 },
  { label: `Temperature: divide every logit by ${T}. The gaps grow 1.43 times, and the order stays the same.`, ms: 2400 },
  { label: `Take e to the power of each: ${list(EXP, f2)}. Every value is now positive.`, ms: 2600 },
  { label: `Softmax: divide by the sum ${f2(SUM)}. The probabilities add up to 1, and "sunny" gets ${f3(PROB[0])}.`, ms: 2600 },
  { label: `Top-p: the running total is ${list(CUM, f3, KEEP)}. It reaches ${TOP_P} at word ${KEEP}, so the other ${WORDS.length - KEEP} are set to 0.`, ms: 3000 },
  { label: `Divide the kept ones by ${f3(KEPT_SUM)} so they add up to 1 again: ${list(FINAL, f3, KEEP)}.`, ms: 2600 },
  { label: `Lay the probabilities end to end on a line from 0 to 1: "sunny" up to ${f3(FCUM[0])}, "cloudy" up to ${f3(FCUM[1])}, then "rainy".`, ms: 2800 },
  { label: <>The random number is {R}. It lands in the part of &quot;{WORDS[PICK]}&quot;, so <b className="text-foreground">&quot;{WORDS[PICK]}&quot;</b> is appended to the text.</>, ms: 3200 },
];

const VIOLET = "#7c5cff";
const CYAN = "#22d3ee";
const AMBER = "#fbbf24";
const PINK = "#f472b6";
const SEG = [VIOLET, CYAN, PINK];

const ZERO = 250; // x of the zero line
const POS_W = 270; // room for positive bars
const NEG_W = 140; // room for negative bars
const ROW = 27;
const TOP = 64;
const LINE_X = 100;
const LINE_W = 420;
const LINE_Y = TOP + WORDS.length * ROW + 30;

function unit(values: number[]) {
  const maxPos = Math.max(...values, 0.0001);
  const maxNeg = Math.max(...values.map((v) => -v), 0.0001);
  return Math.min(POS_W / maxPos, NEG_W / maxNeg);
}

/** One step of generation with every number: temperature, softmax, top-p, rescale and the random draw. */
export function SamplingStepAnimDiagram() {
  return (
    <AnimatedDiagram
      title="From logits to one chosen token"
      size="md"
      steps={steps}
      ariaLabel={`Animation of one generation step after the prompt "The weather today is". Six example logits ${list(LOGITS, (v) => v.toFixed(1))} for ${WORDS.join(", ")} are divided by the temperature ${T}, exponentiated and divided by their sum ${f2(SUM)}, giving the probabilities ${list(PROB, f3)}. Top-p ${TOP_P} keeps the first ${KEEP} words, rescaled to ${list(FINAL, f3, KEEP)}. They are laid end to end on a line from 0 to 1, and the random number ${R} falls in the part of "${WORDS[PICK]}", which is appended.`}
      caption="Example logits for 6 of the vocabulary's tokens. A real model computes one for every token, 50,257 for GPT-2, and the same steps run over all of them."
    >
      {(s) => {
        const st = STAGES[s];
        const u = unit(st.values);
        const showLine = s >= 6;
        return (
          <svg viewBox="0 0 640 310" className="mx-auto h-auto w-full max-w-3xl">
            <g fill="currentColor">
              <text x={10} y={22} fontSize={14} opacity={0.75}>
                Prompt:
              </text>
              <text x={70} y={22} fontSize={15} fontWeight={600}>
                The weather today is
              </text>
              <g opacity={s === 7 ? 1 : 0}>
                <rect x={250} y={6} width={66} height={24} rx={6} fill={VIOLET} fillOpacity={0.3} stroke={VIOLET} />
                <text x={283} y={23} textAnchor="middle" fontSize={15} fontWeight={700}>
                  {WORDS[PICK]}
                </text>
              </g>
              <text x={10} y={50} fontSize={14} fontWeight={700}>
                {st.title}
              </text>
              <line x1={ZERO} y1={TOP - 4} x2={ZERO} y2={TOP + WORDS.length * ROW} stroke="currentColor" strokeOpacity={0.35} />
              {WORDS.map((w, i) => {
                const v = st.values[i];
                const y = TOP + i * ROW;
                const cut = s >= 4 && i >= KEEP;
                const hot = s === 7 && i === PICK;
                return (
                  <g key={w} opacity={cut ? 0.4 : 1}>
                    <text x={90} y={y + 15} textAnchor="end" fontSize={14} fontWeight={hot ? 700 : 400} textDecoration={cut ? "line-through" : undefined}>
                      {w}
                    </text>
                    <rect
                      x={ZERO}
                      y={y + 3}
                      width={100}
                      height={16}
                      rx={2}
                      fill={v < 0 ? AMBER : i < KEEP && s >= 5 ? SEG[i] : CYAN}
                      fillOpacity={hot ? 0.95 : 0.6}
                      style={{ transformOrigin: "left", transform: `scaleX(${+((v * u) / 100).toFixed(3) || 0.001})` }}
                    />
                    <text x={630} y={y + 15} textAnchor="end" fontSize={14} fontWeight={hot ? 700 : 400}>
                      {st.fmt(v)}
                    </text>
                  </g>
                );
              })}
              <g opacity={showLine ? 1 : 0}>
                {FINAL.slice(0, KEEP).map((p, i) => {
                  const x0 = LINE_X + (i === 0 ? 0 : FCUM[i - 1]) * LINE_W;
                  const w = p * LINE_W;
                  return (
                    <g key={i}>
                      <rect x={+x0.toFixed(2)} y={LINE_Y} width={+w.toFixed(2)} height={22} fill={SEG[i]} fillOpacity={s === 7 && i === PICK ? 0.7 : 0.3} stroke={SEG[i]} />
                      <text x={+(x0 + w / 2).toFixed(2)} y={LINE_Y + 16} textAnchor="middle" fontSize={13} fontWeight={600}>
                        {WORDS[i]}
                      </text>
                    </g>
                  );
                })}
                <text x={LINE_X} y={LINE_Y + 40} textAnchor="middle" fontSize={12} opacity={0.7}>
                  0
                </text>
                {FCUM.slice(0, KEEP).map((c, i) => (
                  <text key={i} x={+(LINE_X + c * LINE_W).toFixed(2)} y={LINE_Y + 40} textAnchor="middle" fontSize={12} opacity={0.7}>
                    {i === KEEP - 1 ? "1" : f3(c)}
                  </text>
                ))}
                <g opacity={s === 7 ? 1 : 0}>
                  <line x1={+(LINE_X + R * LINE_W).toFixed(2)} y1={LINE_Y - 8} x2={+(LINE_X + R * LINE_W).toFixed(2)} y2={LINE_Y + 3} stroke="currentColor" strokeWidth={2.5} />
                  <text x={+(LINE_X + R * LINE_W).toFixed(2)} y={LINE_Y - 12} textAnchor="middle" fontSize={13} fontWeight={700}>
                    {R}
                  </text>
                </g>
              </g>
            </g>
          </svg>
        );
      }}
    </AnimatedDiagram>
  );
}
