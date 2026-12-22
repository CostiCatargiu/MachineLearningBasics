import { DiagramFrame } from "../content/Layout";

// Made-up detectors, labelled as an example: speed in frames per second (log scale) against accuracy.
// Front: A (8, 78), D (30, 75), E (60, 70), G (150, 60). Dominated: B by A, C by D, F by E.
type P = { name: string; fps: number; acc: number; front: boolean; by?: string };
const PTS: P[] = [
  { name: "A", fps: 8, acc: 78, front: true },
  { name: "B", fps: 5, acc: 74, front: false, by: "A" },
  { name: "C", fps: 20, acc: 72, front: false, by: "D" },
  { name: "D", fps: 30, acc: 75, front: true },
  { name: "E", fps: 60, acc: 70, front: true },
  { name: "F", fps: 50, acc: 62, front: false, by: "E" },
  { name: "G", fps: 150, acc: 60, front: true },
];
const VIOLET = "#7c5cff";
const PINK = "#f472b6";
const GREEN = "#34d399";
const AMBER = "#fbbf24";

const L = 58;
const R = 600;
const T = 30;
const B = 262;
const LOG_MIN = Math.log10(3);
const LOG_MAX = Math.log10(300);
const r2 = (v: number) => Math.round(v * 100) / 100;
const px = (fps: number) => r2(L + ((Math.log10(fps) - LOG_MIN) / (LOG_MAX - LOG_MIN)) * (R - L));
const py = (acc: number) => r2(B - ((acc - 55) / (82 - 55)) * (B - T));

const front = PTS.filter((p) => p.front).sort((a, b) => a.fps - b.fps);
// The staircase: from each front point go right at its height, then down to the next one.
const stairs = front
  .map((p, i) => {
    const next = front[i + 1];
    return next ? `L${px(next.fps)} ${py(p.acc)} L${px(next.fps)} ${py(next.acc)}` : `L${R} ${py(p.acc)}`;
  })
  .join(" ");
const stairPath = `M${L} ${py(front[0].acc)} L${px(front[0].fps)} ${py(front[0].acc)} ${stairs}`;
const D = PTS.find((p) => p.name === "D")!;

/** How to read a speed-accuracy chart: the Pareto front of made-up detectors and the choice under a frame-rate limit. */
export function ParetoFrontDiagram() {
  return (
    <DiagramFrame caption="Made-up example points, not real detectors. Up and to the right is better. The front (violet) holds the models that no other model beats on both speed and accuracy. With a 30 FPS limit, pick the highest front point right of the green line: D.">
      <svg
        viewBox="0 0 620 318"
        className="mx-auto h-auto w-full max-w-3xl"
        role="img"
        aria-label="Example chart with seven made-up detectors, A to G, accuracy against frames per second on a log scale. A at 8 FPS and 78, B at 5 and 74, C at 20 and 72, D at 30 and 75, E at 60 and 70, F at 50 and 62, G at 150 and 60. A, D, E and G form the Pareto front. B is beaten by A, C by D and F by E on both speed and accuracy. The shaded area below and left of D holds everything D beats. A green line at 30 FPS marks a real-time limit; the best front point right of it is D."
      >
        <text x={L} y={18} fill="currentColor" fontSize={13} fontWeight={700} opacity={0.6}>
          EXAMPLE (made-up values)
        </text>
        {/* region that D dominates */}
        <rect x={L} y={py(D.acc)} width={px(D.fps) - L} height={B - py(D.acc)} fill={VIOLET} fillOpacity={0.08} />
        <text x={L + 8} y={B - 10} fill={VIOLET} fontSize={13} opacity={0.9}>
          everything here is slower and less accurate than D
        </text>
        {/* axes */}
        <line x1={L} y1={B} x2={R} y2={B} stroke="currentColor" strokeOpacity={0.5} />
        <line x1={L} y1={T} x2={L} y2={B} stroke="currentColor" strokeOpacity={0.5} />
        {[3, 10, 30, 100, 300].map((f) => (
          <g key={f}>
            <line x1={px(f)} y1={B} x2={px(f)} y2={B + 5} stroke="currentColor" strokeOpacity={0.5} />
            <text x={px(f)} y={B + 20} textAnchor="middle" fill="currentColor" fontSize={13} opacity={0.75}>
              {f}
            </text>
          </g>
        ))}
        <text x={(L + R) / 2} y={B + 40} textAnchor="middle" fill="currentColor" fontSize={13} opacity={0.75}>
          speed: frames per second (log scale), faster to the right →
        </text>
        {[60, 70, 80].map((a) => (
          <text key={a} x={L - 8} y={py(a) + 5} textAnchor="end" fill="currentColor" fontSize={13} opacity={0.75}>
            {a}
          </text>
        ))}
        <text x={16} y={(T + B) / 2} textAnchor="middle" fill="currentColor" fontSize={13} opacity={0.75} transform={`rotate(-90 16 ${(T + B) / 2})`}>
          accuracy (mAP %) →
        </text>
        {/* real-time limit */}
        <line x1={px(30)} y1={T} x2={px(30)} y2={B} stroke={GREEN} strokeWidth={2} strokeDasharray="6 4" />
        <text x={px(30) + 6} y={T + 12} fill={GREEN} fontSize={13} fontWeight={700}>
          job needs 30 FPS or more
        </text>
        {/* the front */}
        <path d={stairPath} fill="none" stroke={VIOLET} strokeWidth={2.5} strokeOpacity={0.8} />
        {PTS.map((p) => {
          const color = p.front ? VIOLET : PINK;
          const chosen = p.name === "D";
          return (
            <g key={p.name}>
              {chosen && <circle cx={px(p.fps)} cy={py(p.acc)} r={13} fill="none" stroke={AMBER} strokeWidth={2.5} />}
              <circle cx={px(p.fps)} cy={py(p.acc)} r={7} fill={color} fillOpacity={p.front ? 0.6 : 0.25} stroke={color} strokeWidth={2} />
              <text x={px(p.fps) + 11} y={py(p.acc) + (p.front ? -9 : 18)} fill="currentColor" fontSize={14} fontWeight={700}>
                {p.name}
              </text>
              {!p.front && (
                <text x={px(p.fps) + 25} y={py(p.acc) + 18} fill={PINK} fontSize={12}>
                  {`beaten by ${p.by}`}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </DiagramFrame>
  );
}
