"use client";

import { useState } from "react";
import { DemoFrame } from "./ui";
import { EXAMPLES, STAGES } from "./llm/stages";

const ACCENT = "#7c5cff";
const NODE_W = 124;
const NODE_Y = 34;
const NODE_H = 42;
const NODES = ["Random weights", "Base model", "SFT model", "Final model"];
const nodeX = (i: number) => 2 + i * 212;
const ARROW_Y = NODE_Y + NODE_H / 2;
const STAGE_LABELS = ["1. Pretraining", "2. Instruction tuning", "3. RLHF"];
const DATA_LABELS = [["web pages,", "books, code"], ["example", "conversations"], []];
const RM = { x: 534, y: 104, w: 120, h: 32 };

function Pipeline({ stage, onPick }: { stage: number; onPick: (s: number) => void }) {
  return (
    <div className="overflow-x-auto rounded-lg bg-inset p-2">
      <svg viewBox="0 0 766 162" className="w-full min-w-[560px] text-foreground" role="group" aria-label="Training pipeline">
        {[0, 1, 2].map((s) => {
          const x1 = nodeX(s) + NODE_W + 2;
          const x2 = nodeX(s + 1) - 3;
          const cx = (x1 + x2) / 2;
          const on = s === stage;
          const done = s < stage;
          const col = on ? ACCENT : "currentColor";
          const op = on ? 1 : done ? 0.6 : 0.25;
          return (
            <g key={s} onClick={() => onPick(s)} className="cursor-pointer">
              <rect x={x1} y={6} width={x2 - x1} height={100} fill="transparent" />
              <text x={cx} y={18} textAnchor="middle" fontSize={13.5} fontWeight={700} fill={col} fillOpacity={on ? 1 : 0.7}>
                {STAGE_LABELS[s]}
              </text>
              <line x1={x1} x2={x2 - 8} y1={ARROW_Y} y2={ARROW_Y} stroke={col} strokeOpacity={op} strokeWidth={on ? 3.5 : 2} />
              <polygon
                points={`${x2},${ARROW_Y} ${x2 - 10},${ARROW_Y - 6} ${x2 - 10},${ARROW_Y + 6}`}
                fill={col}
                fillOpacity={op}
              />
              {DATA_LABELS[s].map((t, k) => (
                <text key={t} x={cx} y={95 + k * 14} textAnchor="middle" fontSize={12} fill="currentColor" fillOpacity={0.65}>
                  {t}
                </text>
              ))}
            </g>
          );
        })}
        {NODES.map((name, i) => {
          const on = i === stage + 1;
          const later = i > stage + 1;
          return (
            <g key={name} onClick={() => i > 0 && onPick(i - 1)} className={i > 0 ? "cursor-pointer" : undefined}>
              <rect
                x={nodeX(i)}
                y={NODE_Y}
                width={NODE_W}
                height={NODE_H}
                rx={8}
                fill={on ? ACCENT : "currentColor"}
                fillOpacity={on ? 1 : 0.07}
                stroke="currentColor"
                strokeOpacity={later ? 0.15 : 0.35}
              />
              <text
                x={nodeX(i) + NODE_W / 2}
                y={NODE_Y + 26.5}
                textAnchor="middle"
                fontSize={14}
                fontWeight={on ? 700 : 500}
                fill={on ? "white" : "currentColor"}
                fillOpacity={on ? 1 : later ? 0.4 : 0.85}
              >
                {name}
              </text>
            </g>
          );
        })}
        <g onClick={() => onPick(2)} className="cursor-pointer" opacity={stage === 2 ? 1 : 0.4}>
          <line x1={RM.x + RM.w / 2} x2={RM.x + RM.w / 2} y1={RM.y} y2={ARROW_Y + 10} stroke="currentColor" strokeOpacity={0.6} strokeWidth={1.5} />
          <polygon
            points={`${RM.x + RM.w / 2},${ARROW_Y + 4} ${RM.x + RM.w / 2 - 5},${ARROW_Y + 13} ${RM.x + RM.w / 2 + 5},${ARROW_Y + 13}`}
            fill="currentColor"
            fillOpacity={0.6}
          />
          <rect x={RM.x} y={RM.y} width={RM.w} height={RM.h} rx={8} fill="#f59e0b" fillOpacity={0.25} stroke="#f59e0b" strokeOpacity={0.8} />
          <text x={RM.x + RM.w / 2} y={RM.y + 21} textAnchor="middle" fontSize={13} fill="currentColor">
            Reward model
          </text>
          <text x={RM.x + RM.w / 2} y={RM.y + RM.h + 16} textAnchor="middle" fontSize={12} fill="currentColor" fillOpacity={0.65}>
            learned from people&apos;s rankings
          </text>
          <text x={RM.x + RM.w / 2 + 10} y={ARROW_Y + 32} fontSize={11.5} fill="currentColor" fillOpacity={0.65}>
            scores answers
          </text>
        </g>
      </svg>
    </div>
  );
}

export function LlmTrainingStages({ initialStage = 0 }: { initialStage?: number }) {
  const [stage, setStage] = useState(Math.max(0, Math.min(2, Math.round(initialStage))));
  const [ex, setEx] = useState(0);
  const s = STAGES[stage];
  const e = EXAMPLES[ex];

  return (
    <DemoFrame
      title="The same prompt after each training stage"
      subtitle="Pick a stage and a prompt. Each stage starts from the model of the stage before."
    >
      <div data-demo="llm-training" className="space-y-4">
        <Pipeline stage={stage} onPick={setStage} />

        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Training stage">
          {STAGES.map((x, i) => (
            <button
              key={x.id}
              role="tab"
              aria-selected={i === stage}
              onClick={() => setStage(i)}
              className={`rounded-md px-3 py-1.5 text-sm font-medium ${
                i === stage ? "bg-accent text-white" : "bg-soft text-foreground/70 hover:bg-soft-strong"
              }`}
            >
              {x.tab}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-foreground/60">Prompt:</span>
          {EXAMPLES.map((x, i) => (
            <button
              key={x.prompt}
              onClick={() => setEx(i)}
              className={`rounded-md px-2.5 py-1 text-left text-xs font-medium ${
                i === ex ? "bg-accent-2 text-black" : "bg-soft text-foreground/70 hover:bg-soft-strong"
              }`}
            >
              {x.prompt}
            </button>
          ))}
        </div>

        <div className="grid gap-5 md:grid-cols-[3fr_2fr]">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-semibold">{s.model}</span>
              <span className="rounded-md border border-dashed border-border px-2 py-0.5 text-[11px] text-foreground/60">
                Illustrative examples, written by hand
              </span>
            </div>
            {stage === 0 ? (
              <div className="rounded-lg bg-inset p-3">
                <p className="mb-2 text-xs text-foreground/60">The base model sees a document and writes what comes next (colored).</p>
                <p className="whitespace-pre-wrap font-mono text-[13px] leading-relaxed">
                  <span>{e.prompt}</span>
                  <span className="text-accent-2">{e.answers[0]}</span>
                  <span className="text-foreground/40"> …</span>
                </p>
              </div>
            ) : (
              <div className="space-y-2 rounded-lg bg-inset p-3">
                <div className="ml-auto w-fit max-w-[85%] rounded-lg bg-accent/20 px-3 py-2 text-sm">
                  <div className="mb-0.5 text-[10px] font-semibold uppercase text-foreground/50">You</div>
                  {e.prompt}
                </div>
                <div className="w-fit max-w-[95%] rounded-lg bg-soft-strong px-3 py-2 text-sm">
                  <div className="mb-0.5 text-[10px] font-semibold uppercase text-foreground/50">Assistant</div>
                  <p className="whitespace-pre-wrap leading-relaxed">{e.answers[stage]}</p>
                </div>
              </div>
            )}
            <p className="text-sm text-foreground/70">
              <span className="font-semibold text-accent-2">What to notice: </span>
              {e.notes[stage]}
            </p>
          </div>

          <dl className="space-y-2 rounded-lg bg-inset p-3 text-sm">
            {(
              [
                ["Data", s.data],
                ["Objective", s.objective],
                ["What changes", s.changes],
                ["Typical behavior", s.behavior],
              ] as const
            ).map(([k, v]) => (
              <div key={k}>
                <dt className="text-xs font-semibold uppercase tracking-wide text-accent">{k}</dt>
                <dd className="text-foreground/80">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </DemoFrame>
  );
}
