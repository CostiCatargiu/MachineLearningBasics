import { DiagramFrame } from "../content/Layout";

// Lesson 11: step decay with eta0 = 0.1, gamma = 0.1, k = 30 over 90 epochs, and linear warmup
// (example values: eta0 = 0.001 over T = 1000 steps, then constant).
const VIOLET = "#7c5cff";
const CYAN = "#22d3ee";

const W = 440;
const PL = 78;
const PW = 330;
const PH = 130;

const stepDecay = (e: number) => 0.1 * 0.1 ** Math.floor(e / 30);
const warm = (t: number) => (t < 1000 ? 0.001 * (t / 1000) : 0.001);

// Panel 1: log scale from 0.0005 to 0.2.
const T1 = 40;
const LOG_LO = Math.log10(0.0005);
const LOG_HI = Math.log10(0.2);
const x1 = (e: number) => Math.round(PL + (e / 90) * PW);
const y1 = (lr: number) => Math.round(T1 + PH - ((Math.log10(lr) - LOG_LO) / (LOG_HI - LOG_LO)) * PH);

// Panel 2: linear scale from 0 to 0.0012.
const T2 = 262;
const x2 = (t: number) => Math.round(PL + (t / 3000) * PW);
const y2 = (lr: number) => Math.round(T2 + PH - (lr / 0.0012) * PH);

const decayPath = [0, 30, 60, 90]
  .flatMap((e, i, a) => (i === 0 ? [`M${x1(e)},${y1(stepDecay(e))}`] : [`L${x1(e)},${y1(stepDecay(a[i - 1]))}`, `L${x1(e)},${y1(stepDecay(Math.min(e, 89)))}`]))
  .join(" ");
const warmPath = `M${x2(0)},${y2(warm(0))} L${x2(1000)},${y2(warm(1000))} L${x2(3000)},${y2(warm(3000))}`;

function Axes({ top, xs, xLabel, ys, title }: { top: number; xs: { v: string; x: number }[]; xLabel: string; ys: { v: string; y: number }[]; title: string }) {
  return (
    <g fill="currentColor">
      <text x={PL} y={top - 14} fontSize={15} fontWeight={600}>
        {title}
      </text>
      <line x1={PL} x2={PL + PW} y1={top + PH} y2={top + PH} stroke="currentColor" strokeOpacity={0.45} />
      <line x1={PL} x2={PL} y1={top} y2={top + PH} stroke="currentColor" strokeOpacity={0.45} />
      {xs.map((t) => (
        <text key={t.v} x={t.x} y={top + PH + 20} textAnchor="middle" fontSize={13} opacity={0.7}>
          {t.v}
        </text>
      ))}
      <text x={PL + PW} y={top + PH + 40} textAnchor="end" fontSize={13} opacity={0.8}>
        {xLabel}
      </text>
      {ys.map((t) => (
        <g key={t.v}>
          <line x1={PL} x2={PL + PW} y1={t.y} y2={t.y} stroke="currentColor" strokeOpacity={0.1} />
          <text x={PL - 8} y={t.y} textAnchor="end" dominantBaseline="central" fontSize={13} opacity={0.7}>
            {t.v}
          </text>
        </g>
      ))}
    </g>
  );
}

/** Two learning-rate schedules: step decay (log scale) and linear warmup. */
export function LrScheduleDiagram() {
  return (
    <DiagramFrame caption="Top: step decay divides the learning rate by 10 every 30 epochs (log scale). Bottom: warmup raises it in a straight line over the first T steps (here, as an example, T = 1000 and a final rate of 0.001); then the normal schedule takes over.">
      <svg
        viewBox={`0 0 ${W} 460`}
        className="mx-auto h-auto w-full max-w-md"
        role="img"
        aria-label="Two plots of the learning rate. The first, step decay, stays at 0.1 for epochs 0 to 29, drops to 0.01 for epochs 30 to 59 and to 0.001 for epochs 60 to 89. The second, warmup, rises in a straight line from 0 to 0.001 over the first 1000 steps, then stays flat."
      >
        <Axes
          top={T1}
          title="Step decay: η₀ = 0.1, γ = 0.1, k = 30"
          xs={[0, 30, 60, 90].map((e) => ({ v: String(e), x: x1(e) }))}
          xLabel="epoch"
          ys={[0.1, 0.01, 0.001].map((v) => ({ v: String(v), y: y1(v) }))}
        />
        <path d={decayPath} fill="none" stroke={VIOLET} strokeWidth={3} />

        <Axes
          top={T2}
          title="Warmup over the first T steps"
          xs={[0, 1000, 2000, 3000].map((t) => ({ v: t === 1000 ? "T = 1000" : String(t), x: x2(t) }))}
          xLabel="step"
          ys={[0, 0.0005, 0.001].map((v) => ({ v: String(v), y: y2(v) }))}
        />
        <path d={warmPath} fill="none" stroke={CYAN} strokeWidth={3} />
        <line x1={x2(1000)} x2={x2(1000)} y1={y2(0.001)} y2={T2 + PH} stroke="currentColor" strokeOpacity={0.4} strokeDasharray="4 4" />
        <text x={x2(1000) + 10} y={y2(0.001) - 10} fontSize={13} fill="currentColor" opacity={0.8}>
          then the normal schedule
        </text>
      </svg>
    </DiagramFrame>
  );
}
