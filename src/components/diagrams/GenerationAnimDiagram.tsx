"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";
import { VOCAB, distribution, predict, sample } from "../demos/llm/ngram";

// The small word model of the lesson's demo, sampled at temperature 1 with a fixed random seed.
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const PROMPT = ["the", "cat"];
const N_NEW = 6;
const TOP = 5;
const SETTINGS = { temperature: 1, topK: null, topP: null };

const ROUNDS = (() => {
  const rnd = mulberry32(8);
  const ctx = [...PROMPT];
  return Array.from({ length: N_NEW }, () => {
    const d = distribution(predict(ctx).probs, SETTINGS);
    const pick = sample(d, rnd());
    const top = d.order.slice(0, TOP).map((i) => ({ w: VOCAB[i], p: d.final[i] }));
    const rest = 1 - top.reduce((a, t) => a + t.p, 0);
    const round = { context: ctx.slice(-2).join(" "), top, rest, pick: VOCAB[pick], p: d.final[pick], rank: d.order.indexOf(pick) + 1 };
    ctx.push(VOCAB[pick]);
    return round;
  });
})();
const WORDS = [...PROMPT, ...ROUNDS.map((r) => r.pick)];
const RANK = ["", "most likely", "second most likely", "third most likely", "fourth most likely", "fifth most likely"];

const f2 = (v: number) => v.toFixed(2);

const steps: AnimStep[] = [
  { label: `The prompt is "${PROMPT.join(" ")}". The model gives every word in its vocabulary of ${VOCAB.length} a probability of coming next.`, ms: 2400 },
  ...ROUNDS.flatMap((r, i) => [
    {
      label:
        i === 0
          ? `After "${r.context}", four words are almost equally likely: ${r.top
              .slice(0, 4)
              .map((t) => `${t.w} ${f2(t.p)}`)
              .join(", ")}.`
          : `After "${r.context}", "${r.top[0].w}" leads with ${f2(r.top[0].p)}${r.top[0].p > 0.9 ? ": the model is almost sure" : `, ahead of "${r.top[1].w}" with ${f2(r.top[1].p)}`}.`,
      ms: 1700,
    },
    {
      label: (
        <>
          Sampling picks <b className="text-foreground">&quot;{r.pick}&quot;</b> ({f2(r.p)}, the {RANK[r.rank]}) and appends it. The text now has {PROMPT.length + i + 1} words.
        </>
      ),
      ms: 1900,
    },
  ]),
  { label: `"${WORDS.join(" ")}": each word was chosen from the probabilities given all the words before it.`, ms: 3000 },
];

const VIOLET = "#7c5cff";
const CYAN = "#22d3ee";
const AMBER = "#fbbf24";

const CHIP_GAP = 6;
const CHIP_H = 30;
const chipW = (w: string) => Math.max(26, w.length * 8.4 + 14);
const CHIP_X = WORDS.reduce<number[]>((xs, w, i) => [...xs, i === 0 ? 0 : xs[i - 1] + chipW(WORDS[i - 1]) + CHIP_GAP], []);
const TEXT_W = CHIP_X[WORDS.length - 1] + chipW(WORDS[WORDS.length - 1]);

function Chips({ s }: { s: number }) {
  const shown = s === 0 ? PROMPT.length : Math.min(WORDS.length, PROMPT.length + Math.floor(s / 2));
  return (
    <g fill="currentColor">
      {WORDS.map((w, i) => {
        const isNew = i >= PROMPT.length;
        const justAdded = i === shown - 1 && isNew && s % 2 === 0 && s < steps.length - 1;
        return (
          <g key={i} opacity={i < shown ? 1 : 0}>
            <rect x={CHIP_X[i]} y={0} width={chipW(w)} height={CHIP_H} rx={7} fill={isNew ? VIOLET : AMBER} fillOpacity={justAdded ? 0.45 : 0.2} stroke={isNew ? VIOLET : AMBER} strokeWidth={justAdded ? 2.5 : 1.3} />
            <text x={CHIP_X[i] + chipW(w) / 2} y={20} textAnchor="middle" fontSize={14} fontWeight={600}>
              {w}
            </text>
          </g>
        );
      })}
      <rect x={CHIP_X[shown] ?? TEXT_W + CHIP_GAP} y={4} width={3} height={CHIP_H - 8} fill={VIOLET} opacity={shown < WORDS.length ? 0.9 : 0} />
    </g>
  );
}

const BAR = 170;
const ROWH = 25;

function Bars({ s }: { s: number }) {
  const ri = s === 0 ? 0 : Math.min(ROUNDS.length - 1, Math.floor((s - 1) / 2));
  const r = ROUNDS[ri];
  const picked = s > 0 && s % 2 === 0 && s < steps.length - 1;
  const hidden = s === 0 || s === steps.length - 1;
  const rows = [...r.top.map((t) => ({ ...t, other: false })), { w: "all others", p: r.rest, other: true }];
  return (
    <g fill="currentColor" fontSize={14} opacity={hidden ? 0.25 : 1}>
      <text x={0} y={12} fontSize={14} fontWeight={600} opacity={0.75}>
        Next word after &quot;{r.context}&quot;
      </text>
      {rows.map((t, i) => {
        const y = 26 + i * ROWH;
        const hot = picked && t.w === r.pick && !t.other;
        return (
          <g key={i}>
            <text x={96} y={y + 15} textAnchor="end" fontWeight={hot ? 700 : 400} opacity={t.other ? 0.7 : 1}>
              {t.w}
            </text>
            <rect x={104} y={y + 3} width={BAR} height={16} rx={3} fill="currentColor" fillOpacity={0.06} />
            <rect x={104} y={y + 3} width={BAR} height={16} rx={3} fill={hot ? VIOLET : CYAN} fillOpacity={hot ? 0.85 : t.other ? 0.3 : 0.55} style={{ transformOrigin: "left", transform: `scaleX(${Math.max(0.004, t.p)})` }} />
            <text x={104 + BAR + 8} y={y + 15} fontWeight={hot ? 700 : 400}>
              {f2(t.p)}
            </text>
          </g>
        );
      })}
    </g>
  );
}

/** Autoregressive generation: probabilities for the next word, one sampled word appended, repeated. */
export function GenerationAnimDiagram() {
  return (
    <AnimatedDiagram
      size="sm"
      title="Writing one word at a time"
      steps={steps}
      ariaLabel={`Animation of the generation loop with the small word model of the demo. Starting from "the cat", the model shows the probabilities of the five most likely next words as bars. One word is sampled, highlighted and appended to the text, and the bars change for the new context. After six rounds the text reads "${WORDS.join(" ")}".`}
      caption="The model of the demo below predicts from the last two words. Most picks are the most likely word, but sampling sometimes takes the second or third."
    >
      {(s) => (
        <div>
          <svg viewBox={`0 0 ${Math.max(TEXT_W, 340) + 12} 226`} className="mx-auto h-auto w-full max-w-xl">
            <g transform="translate(6 6)">
              <Chips s={s} />
            </g>
            <g transform="translate(6 50)">
              <Bars s={s} />
            </g>
          </svg>
        </div>
      )}
    </AnimatedDiagram>
  );
}
