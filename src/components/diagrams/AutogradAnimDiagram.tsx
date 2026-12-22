"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

// The graph of the lesson's exercise: d = a * b + c with a = 2, b = -3, c = 10.
const a = 2;
const b = -3;
const c = 10;
const e = a * b;
const d = e + c;
const H = 0.001;
const dUp = (a + H) * b + c;
const GRAD = { d: 1, e: 1, c: 1, a: b * 1, b: a * 1 };

const m = (v: number) => String(v).replace("-", "−");

type Step = AnimStep & { code: string };
const STEPS: Step[] = [
  { label: `Three inputs: a = ${a}, b = ${m(b)} and c = ${c}. Every Value starts with grad 0.`, code: `a, b, c = Value(${a}.0), Value(${b}.0), Value(${c}.0)`, ms: 2200 },
  { label: `Forward: e = a · b = ${a} · (${m(b)}) = ${m(e)}. The new Value remembers its parents a and b.`, code: "e = a * b" },
  { label: `Forward: d = e + c = ${m(e)} + ${c} = ${d}.`, code: "d = e + c" },
  { label: `backward() starts at the output and sets d.grad = 1: a change in d changes d by the same amount.`, code: "d.grad = 1.0", ms: 2200 },
  { label: `Addition passes its gradient back unchanged: e.grad = 1 and c.grad = 1.`, code: "e.grad += d.grad\nc.grad += d.grad", ms: 2200 },
  {
    label: (
      <>
        Multiplication swaps its inputs: a.grad = b · e.grad = <b className="text-foreground">{m(GRAD.a)}</b> and b.grad = a · e.grad ={" "}
        <b className="text-foreground">{GRAD.b}</b>.
      </>
    ),
    code: "a.grad += b.data * e.grad\nb.grad += a.data * e.grad",
    ms: 2600,
  },
  {
    label: `Check: raise a from ${a} to ${a + H} and d goes from ${d} to ${Number(dUp.toFixed(6))}, a change of ${m(GRAD.a)} × ${H}, exactly as a.grad says.`,
    code: `(d(a + ${H}) − d(a)) / ${H} = ${m(Number(((dUp - d) / H).toFixed(6)))}`,
    ms: 3000,
  },
];

const VIOLET = "#7c5cff";
const PINK = "#f472b6";
const AMBER = "#fbbf24";
const GREEN = "#34d399";
const MONO = { fontFamily: "var(--font-geist-mono), ui-monospace, monospace" };

const NW = 100;
const NH = 64;
const NODES = {
  a: { x: 0, y: 8, op: "a", data: a, color: AMBER, fwd: 0, bwd: 5 },
  b: { x: 0, y: 86, op: "b", data: b, color: AMBER, fwd: 0, bwd: 5 },
  c: { x: 0, y: 164, op: "c", data: c, color: AMBER, fwd: 0, bwd: 4 },
  e: { x: 130, y: 46, op: "e = a · b", data: e, color: VIOLET, fwd: 1, bwd: 4 },
  d: { x: 252, y: 112, op: "d = e + c", data: d, color: GREEN, fwd: 2, bwd: 3 },
};
type Key = keyof typeof NODES;
const EDGES: { from: Key; to: Key; local: string; bwd: number }[] = [
  { from: "a", to: "e", local: "× b", bwd: 5 },
  { from: "b", to: "e", local: "× a", bwd: 5 },
  { from: "e", to: "d", local: "× 1", bwd: 4 },
  { from: "c", to: "d", local: "× 1", bwd: 4 },
];

function Graph({ s }: { s: number }) {
  return (
    <g fill="currentColor" fontSize={15}>
      {EDGES.map((ed) => {
        const f = NODES[ed.from];
        const t = NODES[ed.to];
        const x1 = f.x + NW;
        const y1 = f.y + NH / 2;
        const x2 = t.x;
        const y2 = t.y + NH / 2;
        const shown = s >= t.fwd;
        const flowing = s === ed.bwd;
        const flowed = s >= ed.bwd;
        return (
          <g key={`${ed.from}${ed.to}`}>
            <line x1={x1} y1={y1} x2={x2 - 6} y2={y2} stroke="currentColor" strokeWidth={1.5} opacity={shown ? 0.5 : 0} markerEnd="url(#ag-arrow)" />
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={PINK} strokeWidth={4} strokeLinecap="round" opacity={flowing ? 0.9 : flowed ? 0.35 : 0} />
            <text x={(x1 + x2) / 2} y={(y1 + y2) / 2 - 7} textAnchor="middle" fontSize={14} fontWeight={700} fill={PINK} opacity={flowed ? 1 : 0}>
              {ed.local}
            </text>
          </g>
        );
      })}
      {(Object.keys(NODES) as Key[]).map((k) => {
        const n = NODES[k];
        const on = s >= n.fwd;
        const g = s >= n.bwd;
        const now = s === n.bwd || (s === n.fwd && n.fwd > 0);
        return (
          <g key={k} opacity={on ? 1 : 0.15}>
            <rect x={n.x} y={n.y} width={NW} height={NH} rx={10} fill={n.color} fillOpacity={now ? 0.32 : 0.14} stroke={n.color} strokeWidth={now ? 2.5 : 1.5} />
            <text x={n.x + NW / 2} y={n.y + 18} textAnchor="middle" fontWeight={700}>
              {n.op}
            </text>
            <text x={n.x + 10} y={n.y + 39} fontSize={14} opacity={0.75}>
              data
            </text>
            <text x={n.x + NW - 10} y={n.y + 39} textAnchor="end" style={MONO}>
              {m(n.data)}
            </text>
            <text x={n.x + 10} y={n.y + 58} fontSize={14} fill={PINK} fontWeight={600}>
              grad
            </text>
            <text x={n.x + NW - 10} y={n.y + 58} textAnchor="end" style={MONO} fontWeight={g ? 700 : 400} opacity={g ? 1 : 0.45}>
              {g ? m(GRAD[k]) : "0"}
            </text>
          </g>
        );
      })}
      <g fontSize={14} fontWeight={600} opacity={0.8}>
        <text x={176} y={250} textAnchor="middle" fill={VIOLET} opacity={s <= 2 ? 1 : 0.4}>
          forward: left to right
        </text>
        <text x={176} y={268} textAnchor="middle" fill={PINK} opacity={s >= 3 ? 1 : 0.4}>
          backward: right to left
        </text>
      </g>
    </g>
  );
}

/** The forward and backward pass of a tiny autograd on d = a · b + c. */
export function AutogradAnimDiagram() {
  return (
    <AnimatedDiagram
      size="sm"
      title="Forward, then backward through a tiny graph"
      steps={STEPS}
      ariaLabel={`Animation of autograd on d = a times b plus c, with a = 2, b = −3 and c = 10. The forward pass computes e = a times b = −6, then d = e + c = 4. The backward pass sets the gradient of d to 1, passes 1 unchanged through the addition to e and c, and through the multiplication gives a the gradient b = −3 and b the gradient a = 2. A check shows that raising a by 0.001 lowers d by 0.003.`}
      caption="Each box is one Value: its number (data) and, after backward(), its gradient. The pink labels are the local derivatives that each operation multiplies in."
    >
      {(s) => (
        <div>
          <svg viewBox="0 0 354 274" className="mx-auto h-auto w-full max-w-md">
            <defs>
              <marker id="ag-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M0 0 L10 5 L0 10 z" fill="currentColor" />
              </marker>
            </defs>
            <Graph s={s} />
          </svg>
          <p className="mx-auto mt-2 flex min-h-[3.25rem] max-w-md items-center overflow-x-auto rounded-md bg-foreground/5 px-3 py-1.5 font-mono text-[13px] leading-5 whitespace-pre text-foreground/85">{STEPS[s].code}</p>
        </div>
      )}
    </AnimatedDiagram>
  );
}
