import { DiagramFrame } from "../content/Layout";

const classes = ["cat", "dog", "bird"];
const logits = [2.0, 1.0, 0.1];
const exps = logits.map((z) => Math.exp(z));
const total = exps.reduce((s, v) => s + v, 0);
const probs = exps.map((e) => e / total);
const TRUE_CLASS = 0;
const loss = -Math.log(probs[TRUE_CLASS]);
const roundedTotal = probs.reduce((s, p) => s + Number(p.toFixed(3)), 0);

const CYAN = "#22d3ee";
const VIOLET = "#7c5cff";
const GREEN = "#34d399";
const PINK = "#f472b6";

const ROW_Y = [112, 166, 220];
const BOX_H = 38;

type Box = { x: number; w: number };
type Layout = {
  id: string;
  viewBox: string;
  className: string;
  label: number;
  z: Box;
  e: Box;
  p: Box;
  /** The cross-entropy box and the pink path from the true class to it. */
  loss: { x: number; y: number; w: number; h: number; path: string; header?: { x: number; y: number } };
};

// Wide screens: the loss box sits to the right of the probabilities.
const WIDE: Layout = {
  id: "sp-w",
  viewBox: "0 0 790 300",
  className: "mx-auto hidden h-auto w-full max-w-4xl sm:block",
  label: 46,
  z: { x: 96, w: 84 },
  e: { x: 250, w: 96 },
  p: { x: 416, w: 132 },
  loss: { x: 606, y: 70, w: 168, h: 116, path: `M552 ${ROW_Y[TRUE_CLASS]} L601 ${ROW_Y[TRUE_CLASS]}`, header: { x: 690, y: 44 } },
};

// Phones: the same columns, closer together, with the loss box below.
const COMPACT: Layout = {
  id: "sp-c",
  viewBox: "0 0 400 420",
  className: "h-auto w-full sm:hidden",
  label: 24,
  z: { x: 52, w: 64 },
  e: { x: 148, w: 80 },
  p: { x: 262, w: 112 },
  loss: { x: 52, y: 308, w: 322, h: 100, path: `M378 ${ROW_Y[TRUE_CLASS]} H392 V358 H379` },
};

function ValueBox({ x, y, w, color, text, fillRatio, strong }: { x: number; y: number; w: number; color: string; text: string; fillRatio?: number; strong?: boolean }) {
  return (
    <g>
      <rect x={x} y={y - BOX_H / 2} width={w} height={BOX_H} rx={9} fill={color} fillOpacity={0.1} stroke={color} strokeWidth={strong ? 2.5 : 1.5} />
      {fillRatio !== undefined && (
        <rect x={x + 3} y={y - BOX_H / 2 + 3} width={(w - 6) * fillRatio} height={BOX_H - 6} rx={6} fill={color} fillOpacity={0.35} />
      )}
      <text x={x + w / 2} y={y} textAnchor="middle" dominantBaseline="central" fill="currentColor" fontSize={16} fontWeight={strong ? 700 : 400}>
        {text}
      </text>
    </g>
  );
}

const ariaLabel = `Logits 2.0, 1.0 and 0.1 for cat, dog and bird. Exponentiating gives ${exps.map((e) => e.toFixed(3)).join(", ")}, which add up to ${total.toFixed(2)}. Dividing by the sum gives the probabilities ${probs.map((p) => p.toFixed(3)).join(", ")}. The true class is cat, so the cross-entropy is minus log ${probs[0].toFixed(3)}, which is ${loss.toFixed(3)}.`;

function Pipeline({ l }: { l: Layout }) {
  const marker = `${l.id}-arrow`;
  const arrow = (x1: number, x2: number, y: number) => (
    <line x1={x1 + 4} x2={x2 - 5} y1={y} y2={y} stroke="currentColor" strokeOpacity={0.6} strokeWidth={1.6} markerEnd={`url(#${marker})`} />
  );
  const compact = l === COMPACT;
  const lb = l.loss;
  return (
    <svg viewBox={l.viewBox} className={l.className} role="img" aria-label={ariaLabel}>
      <defs>
        <marker id={marker} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 0 L10 5 L0 10 z" fill="currentColor" />
        </marker>
      </defs>

      {/* column headers */}
      <text x={l.z.x + l.z.w / 2} y={44} textAnchor="middle" fill="currentColor" fontSize={15} fontWeight={600}>
        logits <tspan fontStyle="italic">z</tspan>
      </text>
      <text x={l.e.x + l.e.w / 2} y={44} textAnchor="middle" fill="currentColor" fontSize={15} fontWeight={600}>
        <tspan fontStyle="italic">e</tspan>
        <tspan fontSize={11} dy={-6} fontStyle="italic">
          z
        </tspan>
      </text>
      <text x={l.p.x + l.p.w / 2} y={44} textAnchor="middle" fill="currentColor" fontSize={15} fontWeight={600}>
        {compact ? "probability" : "probabilities"} <tspan fontStyle="italic">p</tspan>
      </text>
      {lb.header && (
        <text x={lb.header.x} y={lb.header.y} textAnchor="middle" fill="currentColor" fontSize={15} fontWeight={600}>
          cross-entropy
        </text>
      )}

      {/* operations between the columns */}
      <text x={(l.z.x + l.z.w + l.e.x) / 2} y={78} textAnchor="middle" fill="currentColor" fontSize={14} opacity={0.75}>
        exp
      </text>
      <text x={(l.e.x + l.e.w + l.p.x) / 2} y={78} textAnchor="middle" fill="currentColor" fontSize={14} opacity={0.75}>
        ÷ sum
      </text>

      {classes.map((name, i) => {
        const y = ROW_Y[i];
        const isTrue = i === TRUE_CLASS;
        return (
          <g key={name}>
            <text x={l.label} y={y} textAnchor="middle" dominantBaseline="central" fill="currentColor" fontSize={15} fontWeight={isTrue ? 700 : 400}>
              {name}
            </text>
            <ValueBox x={l.z.x} y={y} w={l.z.w} color={CYAN} text={logits[i].toFixed(1)} />
            {arrow(l.z.x + l.z.w, l.e.x, y)}
            <ValueBox x={l.e.x} y={y} w={l.e.w} color={VIOLET} text={exps[i].toFixed(3)} />
            {arrow(l.e.x + l.e.w, l.p.x, y)}
            <ValueBox x={l.p.x} y={y} w={l.p.w} color={GREEN} text={probs[i].toFixed(3)} fillRatio={probs[i]} strong={isTrue} />
          </g>
        );
      })}

      {/* the sum under the e^z column */}
      <line x1={l.e.x} x2={l.e.x + l.e.w} y1={252} y2={252} stroke="currentColor" strokeOpacity={0.5} />
      <text x={l.e.x + l.e.w / 2} y={274} textAnchor="middle" fill="currentColor" fontSize={15}>
        sum = {total.toFixed(2)}
      </text>
      <text x={l.p.x + l.p.w / 2} y={274} textAnchor="middle" fill="currentColor" fontSize={14} opacity={0.75}>
        total = {roundedTotal.toFixed(3)}
      </text>

      {/* cross-entropy for the true class */}
      <path d={lb.path} fill="none" stroke={PINK} strokeWidth={2} markerEnd={`url(#${marker})`} />
      <rect x={lb.x} y={lb.y} width={lb.w} height={lb.h} rx={12} fill={PINK} fillOpacity={0.14} stroke={PINK} strokeWidth={2} />
      <text x={lb.x + 14} y={lb.y + 26} fill="currentColor" fontSize={14} opacity={0.8}>
        {compact ? `cross-entropy, true class: ${classes[TRUE_CLASS]}` : `true class: ${classes[TRUE_CLASS]}`}
      </text>
      <text x={lb.x + 14} y={lb.y + 52} fill="currentColor" fontSize={15}>
        L = −log <tspan fontStyle="italic">p</tspan>
        <tspan fontSize={11} dy={4}>
          {classes[TRUE_CLASS]}
        </tspan>
        {compact && <tspan dy={-4}>{` = −log ${probs[TRUE_CLASS].toFixed(3)}`}</tspan>}
      </text>
      {!compact && (
        <text x={lb.x + 14} y={lb.y + 78} fill="currentColor" fontSize={15}>
          = −log {probs[TRUE_CLASS].toFixed(3)}
        </text>
      )}
      <text x={lb.x + 14} y={lb.y + (compact ? 80 : 104)} fill="currentColor" fontSize={16} fontWeight={700}>
        = {loss.toFixed(3)}
      </text>
    </svg>
  );
}

export function SoftmaxPipelineDiagram() {
  return (
    <DiagramFrame
      caption={`Softmax and cross-entropy for the logits (2.0, 1.0, 0.1). The bars show the probabilities. The photo shows a cat, so the loss is −log ${probs[0].toFixed(3)} = ${loss.toFixed(3)}.`}
    >
      <Pipeline l={WIDE} />
      <Pipeline l={COMPACT} />
    </DiagramFrame>
  );
}
