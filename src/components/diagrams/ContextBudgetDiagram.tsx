import { DiagramFrame } from "../content/Layout";

// Example token budget of an 8,192-token context window, before and after a conversation grows.
const WINDOW = 8192;
const VIOLET = "#7c5cff";
const CYAN = "#22d3ee";
const AMBER = "#fbbf24";
const PINK = "#f472b6";
const GREEN = "#34d399";

type Part = { name: string; tokens: number; color: string };

const BEFORE: Part[] = [
  { name: "System message", tokens: 300, color: AMBER },
  { name: "Chat history", tokens: 2500, color: CYAN },
  { name: "Pasted document", tokens: 4400, color: PINK },
  { name: "Room for the answer", tokens: 992, color: GREEN },
];
const AFTER: Part[] = [
  { name: "System message", tokens: 300, color: AMBER },
  { name: "Recent history", tokens: 1000, color: CYAN },
  { name: "Pasted document", tokens: 4400, color: PINK },
  { name: "New messages", tokens: 1500, color: VIOLET },
  { name: "Answer", tokens: 992, color: GREEN },
];
const DROPPED = 1500;

const X0 = 20;
const W = 820;
const scale = W / WINDOW;
const CHAR = 7.4; // approximate width of one character at font size 13
const fmt = (t: number) => t.toLocaleString("en-US");

type Placed = Part & { x: number; w: number; lx: number };
function layout(parts: Part[]): Placed[] {
  const out: Placed[] = [];
  let x = X0;
  let lx = X0;
  for (const p of parts) {
    const w = p.tokens * scale;
    out.push({ ...p, x: +x.toFixed(2), w: +w.toFixed(2), lx: +lx.toFixed(2) });
    x += w;
    lx += 20 + `${p.name} ${fmt(p.tokens)}`.length * CHAR + 12;
  }
  return out;
}
const BEFORE_L = layout(BEFORE);
const AFTER_L = layout(AFTER);

function Bar({ parts, y, title }: { parts: Placed[]; y: number; title: string }) {
  return (
    <g fill="currentColor">
      <text x={X0} y={y - 10} fontSize={15} fontWeight={700}>
        {title}
      </text>
      <text x={X0 + W} y={y - 10} textAnchor="end" fontSize={13} opacity={0.75}>
        window: {fmt(WINDOW)} tokens
      </text>
      {parts.map((p) => (
        <g key={p.name}>
          <rect x={p.x} y={y} width={p.w} height={34} fill={p.color} fillOpacity={0.25} stroke={p.color} />
          {p.w > fmt(p.tokens).length * CHAR + 6 && (
            <text x={+(p.x + p.w / 2).toFixed(2)} y={y + 22} textAnchor="middle" fontSize={13} fontWeight={600}>
              {fmt(p.tokens)}
            </text>
          )}
          <rect x={p.lx} y={y + 46} width={14} height={14} rx={3} fill={p.color} fillOpacity={0.35} stroke={p.color} />
          <text x={p.lx + 20} y={y + 58} fontSize={13}>
            {p.name} {fmt(p.tokens)}
          </text>
        </g>
      ))}
      <rect x={X0} y={y} width={W} height={34} fill="none" stroke="currentColor" strokeOpacity={0.6} strokeWidth={1.5} />
    </g>
  );
}

/** What fills a context window, and what is dropped when the conversation grows. */
export function ContextBudgetDiagram() {
  const yA = 132;
  return (
    <DiagramFrame
      caption={
        <>
          Example values for a window of {fmt(WINDOW)} tokens. Everything counts, including the answer being written: {BEFORE[3].tokens} tokens are about {Math.round(BEFORE[3].tokens * 0.75)} words. When new messages
          arrive, the app drops the oldest part of the history, and the model can no longer see it.
        </>
      }
    >
      <svg
        viewBox="0 0 860 250"
        className="h-auto w-full"
        role="img"
        aria-label={`Two bars of ${fmt(WINDOW)} tokens each. Early in the chat: system message 300, chat history 2,500, pasted document 4,400 and 992 tokens left for the answer. Later: 1,500 tokens of new messages arrive, so the oldest 1,500 tokens of history are dropped and no longer seen by the model.`}
      >
        <Bar parts={BEFORE_L} y={30} title="Early in the chat" />
        <Bar parts={AFTER_L} y={yA} title="Later: 1,500 new tokens arrive" />
        <g fill="currentColor">
          <rect x={X0} y={yA + 70} width={14} height={14} rx={3} fill={CYAN} fillOpacity={0.08} stroke={CYAN} strokeDasharray="3 2" />
          <text x={X0 + 20} y={yA + 82} fontSize={13}>
            Dropped: the oldest {fmt(DROPPED)} tokens of history. The model no longer sees them.
          </text>
        </g>
      </svg>
    </DiagramFrame>
  );
}
