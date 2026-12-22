import { DiagramFrame } from "../content/Layout";

const CYAN = "#22d3ee";
const VIOLET = "#7c5cff";
const AMBER = "#fbbf24";
const PINK = "#f472b6";
const GREEN = "#34d399";

const inputs = [70, 150, 230]; // y of x1, x2, x3
const IN_X = 42;
const IN_R = 24;
const SUM = { x: 252, y: 150, r: 38 };
const ACT = { x: 338, y: 118, w: 72, h: 64 };
const OUT = { x: 490, y: 150, r: 28 };

/** A letter with a subscript, for example x₁. */
function Sub({ base, sub, x, y, size = 18, anchor = "middle", weight }: { base: string; sub: string; x: number; y: number; size?: number; anchor?: "start" | "middle" | "end"; weight?: number }) {
  return (
    <text x={x} y={y} textAnchor={anchor} dominantBaseline="central" fill="currentColor" fontSize={size} fontStyle="italic" fontWeight={weight}>
      {base}
      <tspan fontSize={size * 0.7} dy={size * 0.3} fontStyle="normal">
        {sub}
      </tspan>
    </text>
  );
}

export function NeuronDiagram() {
  return (
    <DiagramFrame caption="A neuron with three inputs: multiply each input by its weight, add them up with the bias, and pass the sum through the activation function.">
      <svg
        viewBox="0 0 540 322"
        className="h-auto w-full min-w-[20rem]"
        role="img"
        aria-label="Three inputs x1, x2 and x3 each send an arrow, labelled with the weights w1, w2 and w3, into a sum node. A bias b also enters the sum node. The sum z goes into the activation function sigma, which gives the output y hat. Below: z equals w times x plus b, and y hat equals sigma of z."
      >
        <defs>
          <marker id="nd-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 z" fill="currentColor" />
          </marker>
        </defs>

        <text x={IN_X} y={24} textAnchor="middle" fill="currentColor" fontSize={16} opacity={0.75}>
          inputs
        </text>

        {inputs.map((y, i) => {
          const dx = SUM.x - IN_X;
          const dy = SUM.y - y;
          const len = Math.hypot(dx, dy);
          const ux = dx / len;
          const uy = dy / len;
          const x1 = IN_X + ux * (IN_R + 2);
          const y1 = y + uy * (IN_R + 2);
          const x2 = SUM.x - ux * (SUM.r + 3);
          const y2 = SUM.y - uy * (SUM.r + 3);
          const lx = IN_X + dx * 0.5;
          const ly = y + dy * 0.5 - 14;
          return (
            <g key={y}>
              <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="currentColor" strokeOpacity={0.75} strokeWidth={1.8} markerEnd="url(#nd-arrow)" />
              <circle cx={IN_X} cy={y} r={IN_R} fill={CYAN} fillOpacity={0.18} stroke={CYAN} strokeWidth={2} />
              <Sub base="x" sub={String(i + 1)} x={IN_X - 2} y={y - 3} />
              <g>
                <Sub base="w" sub={String(i + 1)} x={lx} y={ly} size={17} weight={600} />
              </g>
            </g>
          );
        })}

        {/* bias */}
        <rect x={SUM.x - 22} y={22} width={44} height={36} rx={10} fill={AMBER} fillOpacity={0.2} stroke={AMBER} strokeWidth={2} />
        <text x={SUM.x} y={40} textAnchor="middle" dominantBaseline="central" fill="currentColor" fontSize={18} fontStyle="italic">
          b
        </text>
        <text x={SUM.x + 32} y={40} dominantBaseline="central" fill="currentColor" fontSize={16} opacity={0.75}>
          bias
        </text>
        <line x1={SUM.x} y1={60} x2={SUM.x} y2={SUM.y - SUM.r - 3} stroke="currentColor" strokeOpacity={0.75} strokeWidth={1.8} markerEnd="url(#nd-arrow)" />

        {/* sum */}
        <circle cx={SUM.x} cy={SUM.y} r={SUM.r} fill={VIOLET} fillOpacity={0.2} stroke={VIOLET} strokeWidth={2.5} />
        <text x={SUM.x} y={SUM.y + 1} textAnchor="middle" dominantBaseline="central" fill="currentColor" fontSize={30}>
          Σ
        </text>
        <text x={SUM.x} y={SUM.y + SUM.r + 22} textAnchor="middle" fill="currentColor" fontSize={16} opacity={0.75}>
          weighted sum
        </text>

        {/* sum -> activation */}
        <line x1={SUM.x + SUM.r + 2} y1={SUM.y} x2={ACT.x - 3} y2={SUM.y} stroke="currentColor" strokeOpacity={0.75} strokeWidth={1.8} markerEnd="url(#nd-arrow)" />
        <text x={(SUM.x + SUM.r + ACT.x) / 2} y={SUM.y - 14} textAnchor="middle" fill="currentColor" fontSize={17} fontStyle="italic">
          z
        </text>

        {/* activation */}
        <rect x={ACT.x} y={ACT.y} width={ACT.w} height={ACT.h} rx={12} fill={PINK} fillOpacity={0.2} stroke={PINK} strokeWidth={2.5} />
        <path
          d={`M${ACT.x + 12} ${ACT.y + ACT.h - 14} C${ACT.x + 34} ${ACT.y + ACT.h - 14} ${ACT.x + 42} ${ACT.y + 14} ${ACT.x + ACT.w - 12} ${ACT.y + 14}`}
          fill="none"
          stroke="currentColor"
          strokeOpacity={0.35}
          strokeWidth={2}
        />
        <text x={ACT.x + ACT.w / 2} y={ACT.y + ACT.h / 2 + 1} textAnchor="middle" dominantBaseline="central" fill="currentColor" fontSize={26} fontStyle="italic">
          σ
        </text>
        <text x={ACT.x + ACT.w / 2} y={SUM.y + SUM.r + 22} textAnchor="middle" fill="currentColor" fontSize={16} opacity={0.75}>
          activation
        </text>

        {/* activation -> output */}
        <line x1={ACT.x + ACT.w} y1={SUM.y} x2={OUT.x - OUT.r - 3} y2={SUM.y} stroke="currentColor" strokeOpacity={0.75} strokeWidth={1.8} markerEnd="url(#nd-arrow)" />
        <circle cx={OUT.x} cy={OUT.y} r={OUT.r} fill={GREEN} fillOpacity={0.2} stroke={GREEN} strokeWidth={2.5} />
        <text x={OUT.x} y={OUT.y} textAnchor="middle" dominantBaseline="central" fill="currentColor" fontSize={20} fontStyle="italic">
          ŷ
        </text>
        <text x={OUT.x} y={SUM.y + SUM.r + 22} textAnchor="middle" fill="currentColor" fontSize={16} opacity={0.75}>
          output
        </text>

        {/* formulas */}
        <line x1={10} x2={530} y1={268} y2={268} stroke="currentColor" strokeOpacity={0.15} />
        <text x={270} y={304} textAnchor="middle" fill="currentColor" fontSize={21}>
          <tspan fontStyle="italic">z</tspan> = <tspan fontWeight={700}>w</tspan> · <tspan fontWeight={700}>x</tspan> + <tspan fontStyle="italic">b</tspan>
          <tspan dx={36} fontStyle="italic">ŷ</tspan> = <tspan fontStyle="italic">σ</tspan>(<tspan fontStyle="italic">z</tspan>)
        </text>
      </svg>
    </DiagramFrame>
  );
}
