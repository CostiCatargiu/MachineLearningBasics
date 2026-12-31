import type { ReactNode } from "react";
import { DiagramFrame } from "../content/Layout";

const VIOLET = "#7c5cff";
const CYAN = "#22d3ee";
const AMBER = "#fbbf24";
const GREEN = "#34d399";

const MONO = { fontFamily: "var(--font-geist-mono), ui-monospace, monospace" };
const TOP_Y = 44; // top row of cards
const BOT_Y = 244; // bottom row of cards
const CARD_H = 120;

const tokens = [
  { t: "The", id: 464 },
  { t: "␣cat", id: 3797 },
  { t: "␣sat", id: 3332 },
  { t: "␣on", id: 319 },
  { t: "␣the", id: 262 },
];

// Logits are drawn as a sketch: positive and negative scores, no values.
const logitBars = [0.3, -0.4, 0.9, -0.2, 0.1, 1.6, -0.6, 0.4, -0.1, 0.7, -0.5, 0.2, 2.2, -0.3, 0.5, -0.7, 0.0, 0.8, -0.2, 1.1, -0.4, 0.3, -0.6, 0.6];

const probs = [
  { t: "␣mat", p: 0.41 },
  { t: "␣floor", p: 0.18 },
  { t: "␣bed", p: 0.09 },
  { t: "␣couch", p: 0.05 },
  { t: "50,253 others", p: 0.27 },
];

function Card({ x, y, w, title, children }: { x: number; y: number; w: number; title: string; children?: ReactNode }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={CARD_H} rx={12} fill="currentColor" fillOpacity={0.04} stroke="currentColor" strokeOpacity={0.3} />
      <text x={x + 16} y={y + 24} fill="currentColor" fillOpacity={0.6} fontSize={13.5} fontWeight={600} letterSpacing={0.6}>
        {title.toUpperCase()}
      </text>
      {children}
    </g>
  );
}

function Op({ cx, cy, w, label }: { cx: number; cy: number; w: number; label: string }) {
  return (
    <g>
      <rect x={cx - w / 2} y={cy - 16} width={w} height={32} rx={16} style={{ fill: "var(--panel)" }} />
      <rect x={cx - w / 2} y={cy - 16} width={w} height={32} rx={16} fill={VIOLET} fillOpacity={0.22} stroke={VIOLET} strokeWidth={1.5} />
      <text x={cx} y={cy + 5} textAnchor="middle" fill="currentColor" fontSize={14.5} fontWeight={600}>
        {label}
      </text>
    </g>
  );
}

export function LlmLoopDiagram() {
  const arrow = { stroke: "currentColor", strokeWidth: 1.5, fill: "none", markerEnd: "url(#llml-arrow)" };
  const topMid = TOP_Y + CARD_H / 2;
  const botMid = BOT_Y + CARD_H / 2;
  return (
    <DiagramFrame caption="The generation loop. Token ids are those of the GPT-2 tokenizer (␣ marks a space); the probabilities are made up for the example.">
      <svg
        viewBox="0 30 1200 346"
        className="h-auto w-full max-sm:min-w-[760px]!"
        role="img"
        aria-label="The generation loop. The text The cat sat on the is split by the tokenizer into token ids. The transformer outputs one logit for every vocabulary token. Softmax with temperature turns them into probabilities, for example mat 0.41, floor 0.18, bed 0.09, couch 0.05 and all others 0.27. One token is sampled, mat, and appended to the text, which becomes the input of the next step."
        fontSize={14}
      >
        <defs>
          <marker id="llml-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 z" fill="currentColor" />
          </marker>
        </defs>

        {/* Arrows first, so the operation pills sit on top of them */}
        <line x1={270} y1={topMid} x2={398} y2={topMid} {...arrow} />
        <line x1={660} y1={topMid} x2={788} y2={topMid} {...arrow} />
        <line x1={980} y1={TOP_Y + CARD_H} x2={980} y2={BOT_Y - 2} {...arrow} />
        <line x1={790} y1={botMid} x2={662} y2={botMid} {...arrow} />
        <line x1={400} y1={botMid} x2={272} y2={botMid} {...arrow} />
        <path d={`M150 ${BOT_Y} V${TOP_Y + CARD_H + 2}`} {...arrow} stroke={GREEN} strokeWidth={2.5} />
        <g fill="currentColor" fontSize={14.5}>
          <text x={164} y={topMid + CARD_H / 2 + 36}>repeat: the longer text</text>
          <text x={164} y={topMid + CARD_H / 2 + 54}>is the next input</text>
        </g>

        {/* 1. text */}
        <Card x={30} y={TOP_Y} w={240} title="text">
          <text x={46} y={topMid + 14} fill="currentColor" fontSize={16} style={MONO}>
            The cat sat on the
          </text>
        </Card>
        <Op cx={334} cy={topMid} w={104} label="tokenizer" />

        {/* 2. token ids */}
        <Card x={400} y={TOP_Y} w={260} title="token ids">
          {tokens.map((k, i) => {
            const x = 408 + i * 50;
            return (
              <g key={i}>
                <rect x={x} y={TOP_Y + 40} width={46} height={28} rx={6} fill={AMBER} fillOpacity={0.2} stroke={AMBER} strokeWidth={1.25} />
                <text x={x + 23} y={TOP_Y + 59} textAnchor="middle" fill="currentColor" fontSize={14.5} style={MONO}>
                  {k.t}
                </text>
                <text x={x + 23} y={TOP_Y + 90} textAnchor="middle" fill="currentColor" fillOpacity={0.8} fontSize={13.5} style={MONO}>
                  {k.id}
                </text>
              </g>
            );
          })}
        </Card>
        <Op cx={724} cy={topMid} w={112} label="transformer" />

        {/* 3. logits */}
        <Card x={790} y={TOP_Y} w={380} title="logits: one score per vocabulary token">
          <line x1={810} x2={1150} y1={TOP_Y + 78} y2={TOP_Y + 78} stroke="currentColor" strokeOpacity={0.35} />
          {logitBars.map((v, i) => {
            const h = Math.abs(v) * 15;
            return (
              <rect
                key={i}
                x={814 + i * 13.6}
                y={v >= 0 ? TOP_Y + 78 - h : TOP_Y + 78}
                width={8}
                height={Math.max(h, 1)}
                fill={CYAN}
                fillOpacity={0.6}
              />
            );
          })}
          <text x={980} y={TOP_Y + 110} textAnchor="middle" fill="currentColor" fillOpacity={0.7} fontSize={13.5}>
            50,257 scores for GPT-2, one per token it knows
          </text>
        </Card>
        <Op cx={980} cy={(TOP_Y + CARD_H + BOT_Y) / 2} w={196} label="softmax, logits ÷ T" />

        {/* 4. probabilities */}
        <Card x={790} y={BOT_Y} w={380} title="probabilities for the next token">
          {probs.map((r, i) => {
            const y = BOT_Y + 44 + i * 16;
            const hot = i === 0;
            return (
              <g key={i}>
                <text x={810} y={y + 4} fill="currentColor" fillOpacity={hot ? 1 : 0.75} fontSize={13.5} fontWeight={hot ? 700 : 400} style={MONO}>
                  {r.t}
                </text>
                <rect x={930} y={y - 6} width={r.p * 400} height={11} rx={2} fill={hot ? VIOLET : CYAN} fillOpacity={hot ? 0.7 : 0.4} />
                <text x={930 + r.p * 400 + 8} y={y + 4} fill="currentColor" fillOpacity={0.8} fontSize={13.5}>
                  {r.p.toFixed(2)}
                </text>
              </g>
            );
          })}
        </Card>
        <Op cx={724} cy={botMid} w={96} label="sample" />

        {/* 5. next token */}
        <Card x={400} y={BOT_Y} w={260} title="next token">
          <rect x={485} y={BOT_Y + 44} width={90} height={36} rx={8} fill={VIOLET} fillOpacity={0.3} stroke={VIOLET} strokeWidth={1.5} />
          <text x={530} y={BOT_Y + 68} textAnchor="middle" fill="currentColor" fontSize={16} fontWeight={700} style={MONO}>
            ␣mat
          </text>
          <text x={530} y={BOT_Y + 102} textAnchor="middle" fill="currentColor" fillOpacity={0.7} fontSize={13.5}>
            id 2603
          </text>
        </Card>
        <Op cx={334} cy={botMid} w={96} label="append" />

        {/* 6. the longer text */}
        <Card x={30} y={BOT_Y} w={240} title="new input">
          <text x={46} y={botMid + 14} fill="currentColor" fontSize={14} style={MONO}>
            The cat sat on the <tspan fill={VIOLET} fontWeight={700}>mat</tspan>
          </text>
        </Card>
      </svg>
    </DiagramFrame>
  );
}
