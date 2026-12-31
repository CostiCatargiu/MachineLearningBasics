"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

// Generation of 4 tokens after a 4-token prompt, with and without a key-value cache.
const PROMPT = ["The", "weather", "today", "is"];
const NEW = ["sunny", "and", "warm", "."];
const ALL = [...PROMPT, ...NEW];

// Step s (1 to 4) produces NEW[s - 1] from the first PROMPT.length + s - 1 tokens.
const inputLen = (s: number) => PROMPT.length + s - 1;
const workNoCache = (s: number) => Array.from({ length: s }, (_, i) => inputLen(i + 1)).reduce((a, b) => a + b, 0);
const workCache = (s: number) => (s === 0 ? 0 : PROMPT.length + (s - 1));

const steps: AnimStep[] = [
  { label: `The prompt has ${PROMPT.length} tokens. Each box is one token run through all the layers of the model.`, ms: 2400 },
  ...NEW.map((w, i) => {
    const s = i + 1;
    return {
      label:
        s === 1
          ? `Token 5, "${w}": both ways run the ${PROMPT.length} prompt tokens. With a cache, their keys and values are stored.`
          : `Token ${PROMPT.length + s}, "${w}": without a cache all ${inputLen(s)} tokens run again; with a cache only the newest one runs, and it reads the stored keys and values.`,
      ms: 2600,
    };
  }),
  {
    label: <>Total for 4 new tokens: <b className="text-foreground">{workNoCache(4)}</b> token runs without a cache, <b className="text-foreground">{workCache(4)}</b> with one. The gap grows with every token.</>,
    ms: 3400,
  },
];

const VIOLET = "#7c5cff";
const CYAN = "#22d3ee";
const AMBER = "#fbbf24";
const GREEN = "#34d399";

const BOX = 64;
const GAP = 6;
const X0 = 140;
const bx = (i: number) => X0 + i * (BOX + GAP);

function Row({ y, s, cached, title }: { y: number; s: number; cached: boolean; title: string }) {
  const step = Math.min(s, NEW.length);
  const shown = step === 0 ? PROMPT.length : inputLen(step) + 1; // tokens visible, including the one just produced
  const total = cached ? workCache(step) : workNoCache(step);
  return (
    <g fill="currentColor">
      <text x={10} y={y + 20} fontSize={14} fontWeight={700}>
        {title}
      </text>
      <text x={10} y={y + 40} fontSize={13} opacity={0.75}>
        runs so far: {total}
      </text>
      {ALL.map((w, i) => {
        const isNew = i >= PROMPT.length;
        const visible = i < shown;
        const produced = step > 0 && i === shown - 1 && s <= NEW.length;
        // which tokens run through the model in this step
        const runs = step > 0 && s <= NEW.length && i < inputLen(step) && (!cached || step === 1 || i === inputLen(step) - 1);
        const stored = cached && step > 0 && i < inputLen(step) && !runs;
        return (
          <g key={i} opacity={visible ? 1 : 0}>
            <rect
              x={bx(i)}
              y={y}
              width={BOX}
              height={30}
              rx={6}
              fill={runs ? VIOLET : isNew ? CYAN : AMBER}
              fillOpacity={runs ? 0.55 : produced ? 0.45 : 0.15}
              stroke={produced ? CYAN : runs ? VIOLET : isNew ? CYAN : AMBER}
              strokeWidth={produced ? 2.5 : 1.2}
            />
            <text x={bx(i) + BOX / 2} y={y + 20} textAnchor="middle" fontSize={13} fontWeight={600}>
              {w}
            </text>
            <g opacity={stored ? 1 : 0}>
              <rect x={bx(i) + 6} y={y + 36} width={BOX - 12} height={20} rx={4} fill={GREEN} fillOpacity={0.25} stroke={GREEN} />
              <text x={bx(i) + BOX / 2} y={y + 50} textAnchor="middle" fontSize={12}>
                K, V
              </text>
            </g>
          </g>
        );
      })}
    </g>
  );
}

/** Why generation gets slower with length, and how a key-value cache avoids running earlier tokens again. */
export function KvCacheAnimDiagram() {
  return (
    <AnimatedDiagram
      phoneScroll
      title="Generating with and without a key-value cache"
      size="md"
      steps={steps}
      ariaLabel={`Animation: after the prompt "${PROMPT.join(" ")}", the model writes ${NEW.map((w) => `"${w}"`).join(", ")}. Without a cache every step runs all tokens so far through the model again: ${PROMPT.length}, ${inputLen(2)}, ${inputLen(3)} and ${inputLen(4)} tokens, ${workNoCache(4)} runs in total. With a key-value cache the prompt runs once, its keys and values are stored, and each later step runs only the newest token: ${workCache(4)} runs in total.`}
      caption="Violet: tokens that run through the layers in this step. Green: keys and values kept in memory from earlier steps. Each new token still attends to all of them."
    >
      {(s) => (
        <svg viewBox="0 0 700 186" className="mx-auto h-auto w-full max-w-3xl">
          <Row y={8} s={s} cached={false} title="Without a cache" />
          <line x1={10} x2={690} y1={84} y2={84} stroke="currentColor" strokeOpacity={0.15} />
          <Row y={98} s={s} cached title="With a cache" />
        </svg>
      )}
    </AnimatedDiagram>
  );
}
