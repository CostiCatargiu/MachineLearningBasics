import type { ReactNode } from "react";
import { DiagramFrame } from "../content/Layout";

const VIOLET = "#7c5cff";
const CYAN = "#22d3ee";
const PINK = "#f472b6";
const AMBER = "#fbbf24";
const GREEN = "#34d399";

const MONO = { fontFamily: "var(--font-geist-mono), ui-monospace, monospace" };
const S_TOP = 40;
const S_H = 200;
const MID = S_TOP + S_H / 2;
const BAR_Y = 270;

function Stage({ x, w, n, title, color, children }: { x: number; w: number; n: number; title: string; color: string; children?: ReactNode }) {
  return (
    <g>
      <rect x={x} y={S_TOP} width={w} height={S_H} rx={14} fill={color} fillOpacity={0.1} stroke={color} strokeWidth={1.5} />
      <circle cx={x + 24} cy={S_TOP + 26} r={12} fill={color} fillOpacity={0.35} stroke={color} />
      <text x={x + 24} y={S_TOP + 31} textAnchor="middle" fill="currentColor" fontSize={13} fontWeight={700}>
        {n}
      </text>
      <text x={x + 44} y={S_TOP + 31} fill="currentColor" fontSize={16} fontWeight={700}>
        {title}
      </text>
      {children}
    </g>
  );
}

function Lines({ x, y, lines, size = 13, opacity = 0.85 }: { x: number; y: number; lines: string[]; size?: number; opacity?: number }) {
  return (
    <text fill="currentColor" fillOpacity={opacity} fontSize={size}>
      {lines.map((l, i) => (
        <tspan key={i} x={x} y={y + i * (size + 6)}>
          {l}
        </tspan>
      ))}
    </text>
  );
}

function Model({ x, w, lines, note, color }: { x: number; w: number; lines: string[]; note: string[]; color?: string }) {
  const c = color ?? "currentColor";
  return (
    <g>
      <rect x={x} y={MID - 32} width={w} height={64} rx={32} fill={c} fillOpacity={color ? 0.25 : 0.07} stroke={c} strokeOpacity={color ? 1 : 0.6} strokeWidth={1.5} />
      {lines.map((l, i) => (
        <text key={i} x={x + w / 2} y={MID + 5 - ((lines.length - 1) * 17) / 2 + i * 17} textAnchor="middle" fill="currentColor" fontSize={14} fontWeight={600}>
          {l}
        </text>
      ))}
      {note.map((l, i) => (
        <text key={i} x={x + w / 2} y={MID + 54 + i * 16} textAnchor="middle" fill="currentColor" fillOpacity={0.6} fontSize={13}>
          {l}
        </text>
      ))}
    </g>
  );
}

function DataBar({ x, w, size, text }: { x: number; w: number; size: string; text: string }) {
  return (
    <g>
      <rect x={x} y={BAR_Y} width={w} height={14} rx={3} fill={AMBER} fillOpacity={0.45} stroke={AMBER} />
      <text x={x} y={BAR_Y + 36} fill="currentColor" fontSize={13}>
        <tspan fontWeight={700}>{size}</tspan>
        <tspan fillOpacity={0.7}> {text}</tspan>
      </text>
    </g>
  );
}

export function LlmTrainingPipelineDiagram() {
  const arrow = { stroke: "currentColor", strokeWidth: 1.5, fill: "none", markerEnd: "url(#llmt-arrow)" };
  return (
    <DiagramFrame caption="The three training stages. The amber bars show how much data each stage uses, not to scale: pretraining uses by far the most.">
      <svg
        viewBox="0 26 1280 296"
        className="h-auto w-full max-sm:min-w-[800px]!"
        role="img"
        aria-label="Three training stages. Stage 1, pretraining: next-token prediction on huge amounts of web pages, books and code, on thousands of GPUs for weeks to months, gives a base model. Stage 2, supervised fine-tuning on many thousands of example conversations, gives an instruction-tuned model. Stage 3, RLHF: people rank answers, a reward model learns the rankings, and the LLM is optimized for high reward, gives the assistant. Pretraining uses by far the most data."
        fontSize={14}
      >
        <defs>
          <marker id="llmt-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 z" fill="currentColor" />
          </marker>
        </defs>

        <Stage x={20} w={270} n={1} title="Pretraining" color={CYAN}>
          <Lines x={40} y={S_TOP + 62} lines={["Predict the next token on", "web pages, books and code.", "The text is its own label.", "Thousands of GPUs run for", "weeks to months."]} />
          <rect x={36} y={S_TOP + 150} width={238} height={34} rx={8} fill="currentColor" fillOpacity={0.05} />
          <text x={155} y={S_TOP + 172} textAnchor="middle" fill="currentColor" fontSize={13} style={MONO}>
            the cat sat on the → mat
          </text>
        </Stage>
        <line x1={290} y1={MID} x2={318} y2={MID} {...arrow} />
        <Model x={320} w={100} lines={["base", "model"]} note={["continues", "text"]} />
        <line x1={420} y1={MID} x2={448} y2={MID} {...arrow} />

        <Stage x={450} w={230} n={2} title="Fine-tuning (SFT)" color={VIOLET}>
          <Lines x={470} y={S_TOP + 62} lines={["Same next-token loss, on", "example conversations:", "a prompt and a good answer,", "written or checked by people."]} />
          <rect x={466} y={S_TOP + 142} width={198} height={44} rx={8} fill="currentColor" fillOpacity={0.05} />
          <Lines x={478} y={S_TOP + 160} size={12} opacity={0.9} lines={["user: What is 2 + 2?", "assistant: 2 + 2 is 4."]} />
        </Stage>
        <line x1={680} y1={MID} x2={708} y2={MID} {...arrow} />
        <Model x={710} w={100} lines={["instruction-", "tuned model"]} note={["follows the", "chat format"]} />
        <line x1={810} y1={MID} x2={838} y2={MID} {...arrow} />

        <Stage x={840} w={280} n={3} title="RLHF" color={PINK}>
          {["People rank several answers", "A reward model learns the ranks", "Optimize the LLM for high reward"].map((t, i) => {
            const y = S_TOP + 48 + i * 46;
            return (
              <g key={i}>
                <rect x={856} y={y} width={248} height={30} rx={8} fill={PINK} fillOpacity={0.15} stroke={PINK} strokeOpacity={0.7} />
                <text x={980} y={y + 20} textAnchor="middle" fill="currentColor" fontSize={13}>
                  {t}
                </text>
                {i < 2 && <line x1={980} y1={y + 30} x2={980} y2={y + 44} {...arrow} />}
              </g>
            );
          })}
          <text x={980} y={S_TOP + 186} textAnchor="middle" fill="currentColor" fillOpacity={0.65} fontSize={13}>
            a penalty keeps it close to the SFT model
          </text>
        </Stage>
        <line x1={1120} y1={MID} x2={1148} y2={MID} {...arrow} />
        <Model x={1150} w={112} lines={["assistant"]} note={["answers people", "prefer"]} color={GREEN} />

        {/* How much data each stage uses */}
        <DataBar x={20} w={270} size="huge:" text="up to trillions of tokens" />
        <DataBar x={450} w={34} size="small:" text="many thousands of chats" />
        <DataBar x={840} w={30} size="small:" text="rankings of answers" />
      </svg>
    </DiagramFrame>
  );
}
