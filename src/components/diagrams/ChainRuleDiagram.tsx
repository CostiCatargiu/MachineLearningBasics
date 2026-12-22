import { DiagramFrame } from "../content/Layout";

// One input, so that from w's point of view the rest of the weighted sum is a constant:
// with b = 0.7 (the lesson's m2 + b = 0.6 + 0.1) the numbers match the lesson's neuron.
const x = 1;
const w = 0.5;
const b = 0.7;
const y = 1;
const m = w * x;
const z = m + b;
const a = 1 / (1 + Math.exp(-z));
const L = (a - y) ** 2;
const dL_da = 2 * (a - y);
const da_dz = a * (1 - a);
const dz_dm = 1;
const dm_dw = x;
const dL_dw = dL_da * da_dz * dz_dm * dm_dw;

const f4 = (v: number) => v.toFixed(4).replace("-", "−");

const Y = 150;
const R = 24;
const xs = [50, 165, 280, 395, 510, 625, 740, 860, 975];

const values = [
  { x: xs[0], name: "x", fwd: `x = ${x}` },
  { x: xs[2], name: "m", fwd: `m = ${m}` },
  { x: xs[4], name: "z", fwd: `z = ${z.toFixed(1)}` },
  { x: xs[6], name: "a", fwd: `a ≈ ${f4(a)}` },
  { x: xs[8], name: "L", fwd: `L ≈ ${f4(L)}` },
];

const ops = [
  { x: xs[1], w: 84, label: "× w", param: `w = ${w}`, d: "∂m/∂w = x", dv: `= ${dm_dw}` },
  { x: xs[3], w: 84, label: "+ b", param: `b = ${b}`, d: "∂z/∂m = 1", dv: `= ${dz_dm}` },
  { x: xs[5], w: 84, label: "σ", param: "", d: "∂a/∂z = a(1 − a)", dv: `≈ ${f4(da_dz)}` },
  { x: xs[7], w: 104, label: "(a − y)²", param: `y = ${y}`, d: "∂L/∂a = 2(a − y)", dv: `≈ ${f4(dL_da)}` },
];

const CYAN = "#22d3ee";
const PINK = "#f472b6";

function Pill({ cx, cy, text, color, width }: { cx: number; cy: number; text: string; color: string; width: number }) {
  return (
    <g>
      <rect x={cx - width / 2} y={cy - 14} width={width} height={28} rx={14} fill={color} fillOpacity={0.15} stroke={color} strokeWidth={1.3} />
      <text x={cx} y={cy + 5} textAnchor="middle" fontSize={14} fill="currentColor">
        {text}
      </text>
    </g>
  );
}

export function ChainRuleDiagram() {
  // edges between consecutive elements: circle edge to box edge, or box edge to circle edge
  const halfWidth = (i: number) => (i % 2 === 0 ? R : ops[(i - 1) / 2].w / 2);
  const edges = xs.slice(0, -1).map((x0, i) => ({ x1: x0 + halfWidth(i) + 3, x2: xs[i + 1] - halfWidth(i + 1) - 4 }));

  return (
    <DiagramFrame caption="The chain rule on a one-input neuron. With b = 0.7 standing in for m₂ + b = 0.6 + 0.1, the numbers are those of the lesson's neuron, and the product gives its ∂L/∂w₁ ≈ −0.0824.">
      <svg
        viewBox="0 0 1030 380"
        className="h-auto w-full"
        role="img"
        aria-label={`Computational graph x, times w, m, plus b, z, sigmoid, a, squared error, L. Forward values: x = 1, m = 0.5, z = 1.2, a ≈ ${f4(a)}, L ≈ ${f4(L)}. Local derivatives: dm/dw = x = 1, dz/dm = 1, da/dz = a(1 − a) ≈ ${f4(da_dz)}, dL/da = 2(a − y) ≈ ${f4(dL_da)}. Their product dL/dw ≈ ${f4(dL_dw)}.`}
      >
        <defs>
          <marker id="cr-fwd" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0L10 5L0 10z" fill="currentColor" />
          </marker>
          <marker id="cr-back" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0L10 5L0 10z" fill={PINK} />
          </marker>
          <marker id="cr-param" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0 0L10 5L0 10z" fill="currentColor" opacity={0.6} />
          </marker>
        </defs>

        {/* legend */}
        <g fontSize={14} fill="currentColor">
          <rect x={20} y={14} width={26} height={16} rx={8} fill={CYAN} fillOpacity={0.15} stroke={CYAN} strokeWidth={1.3} />
          <text x={54} y={27}>forward pass: values</text>
          <rect x={240} y={14} width={26} height={16} rx={8} fill={PINK} fillOpacity={0.15} stroke={PINK} strokeWidth={1.3} />
          <text x={274} y={27}>backward pass: local derivatives</text>
        </g>

        {/* forward arrows */}
        {edges.map((e, i) => (
          <line key={i} x1={e.x1} y1={Y} x2={e.x2} y2={Y} stroke="currentColor" strokeWidth={1.6} markerEnd="url(#cr-fwd)" />
        ))}

        {/* value nodes with their forward values */}
        {values.map((v) => (
          <g key={v.name}>
            <circle cx={v.x} cy={Y} r={R} fill={CYAN} fillOpacity={0.12} stroke="currentColor" strokeOpacity={0.6} strokeWidth={1.5} />
            <text x={v.x} y={Y + 6} textAnchor="middle" fontSize={17} fontStyle="italic" fill="currentColor">
              {v.name}
            </text>
            <Pill cx={v.x} cy={82} text={v.fwd} color={CYAN} width={v.fwd.length * 8 + 22} />
          </g>
        ))}

        {/* operation nodes, their inputs, and their local derivatives */}
        {ops.map((o) => (
          <g key={o.label}>
            <rect x={o.x - o.w / 2} y={Y - 22} width={o.w} height={44} rx={10} fill="#7c5cff" fillOpacity={0.18} stroke="#7c5cff" strokeWidth={1.6} />
            <text x={o.x} y={Y + 6} textAnchor="middle" fontSize={16} fill="currentColor">
              {o.label}
            </text>
            {o.param && (
              <g>
                <text x={o.x} y={88} textAnchor="middle" fontSize={14} fill="currentColor" opacity={0.75}>
                  {o.param}
                </text>
                <line x1={o.x} y1={96} x2={o.x} y2={Y - 25} stroke="currentColor" strokeOpacity={0.6} strokeWidth={1.3} markerEnd="url(#cr-param)" />
              </g>
            )}
            <rect x={o.x - 76} y={226} width={152} height={50} rx={12} fill={PINK} fillOpacity={0.14} stroke={PINK} strokeWidth={1.3} />
            <text x={o.x} y={246} textAnchor="middle" fontSize={14} fill="currentColor">
              {o.d}
            </text>
            <text x={o.x} y={266} textAnchor="middle" fontSize={14} fill="currentColor" opacity={0.85}>
              {o.dv}
            </text>
          </g>
        ))}

        {/* backward pass arrow */}
        <line x1={1000} y1={198} x2={30} y2={198} stroke={PINK} strokeWidth={2} markerEnd="url(#cr-back)" />
        <text x={1000} y={190} textAnchor="end" fontSize={14} fill="currentColor" opacity={0.75}>
          backward: start at L, multiply from right to left
        </text>

        {/* the product */}
        <rect x={190} y={298} width={650} height={70} rx={14} fill="#7c5cff" fillOpacity={0.1} stroke="#7c5cff" strokeOpacity={0.7} strokeWidth={1.3} />
        <text x={515} y={327} textAnchor="middle" fontSize={17} fill="currentColor">
          ∂L/∂w = ∂L/∂a · ∂a/∂z · ∂z/∂m · ∂m/∂w
        </text>
        <text x={515} y={355} textAnchor="middle" fontSize={17} fill="currentColor">
          {`= (${f4(dL_da)}) · ${f4(da_dz)} · ${dz_dm} · ${dm_dw} ≈ ${f4(dL_dw)}`}
        </text>
      </svg>
    </DiagramFrame>
  );
}
