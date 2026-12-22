import { DiagramFrame } from "../content/Layout";

// Lesson 8: the hand-picked XOR network. h₁ = ReLU(x₁ + x₂), h₂ = ReLU(x₁ + x₂ − 1), z = 10h₁ − 20h₂ − 5.
const relu = (v: number) => Math.max(0, v);
const pts = [
  { x: [0, 0], y: 0 },
  { x: [0, 1], y: 1 },
  { x: [1, 0], y: 1 },
  { x: [1, 1], y: 0 },
].map((p) => {
  const s = p.x[0] + p.x[1];
  const h = [relu(s), relu(s - 1)];
  return { ...p, h, z: 10 * h[0] - 20 * h[1] - 5 };
});

const CYAN = "#22d3ee";
const VIOLET = "#7c5cff";
const AMBER = "#fbbf24";

// Left panel: x from −0.3 to 1.5. Right panel: h₁ from −0.3 to 2.5, h₂ from −0.3 to 1.5.
const LP = { left: 44, top: 34, w: 180, h: 180, lo: -0.3, hi: 1.5 };
const lx = (v: number) => Math.round(LP.left + ((v - LP.lo) / (LP.hi - LP.lo)) * LP.w);
const ly = (v: number) => Math.round(LP.top + LP.h - ((v - LP.lo) / (LP.hi - LP.lo)) * LP.h);
const RP = { left: 346, top: 34, w: 250, h: 180, xlo: -0.3, xhi: 2.5, ylo: -0.3, yhi: 1.5 };
const rx = (v: number) => Math.round(RP.left + ((v - RP.xlo) / (RP.xhi - RP.xlo)) * RP.w);
const ry = (v: number) => Math.round(RP.top + RP.h - ((v - RP.ylo) / (RP.yhi - RP.ylo)) * RP.h);
// Output line 10h₁ − 20h₂ − 5 = 0, that is h₂ = h₁ / 2 − 1/4.
const outLine = (h1: number) => h1 / 2 - 0.25;

/** The XOR network's hidden layer moves the four corners so that one straight line separates the classes. */
export function XorRemapDiagram() {
  // In x-space the output is positive for 0.5 < x₁ + x₂ < 1.5: a band between two lines.
  const band = [
    [lx(0.5 - LP.lo), ly(LP.lo)],
    [lx(LP.lo), ly(0.5 - LP.lo)],
    [lx(LP.lo), ly(1.5 - LP.lo)],
    [lx(1.5 - LP.hi), ly(LP.hi)],
    [lx(LP.hi), ly(LP.hi)],
    [lx(LP.hi), ly(1.5 - LP.hi)],
    [lx(1.5 - LP.lo), ly(LP.lo)],
  ];
  return (
    <DiagramFrame caption="Left: no straight line separates the XOR corners. Middle: the hidden layer computes h₁ = ReLU(x₁ + x₂) and h₂ = ReLU(x₁ + x₂ − 1). Right: in the new coordinates (0, 1) and (1, 0) land on the same point, and the output line 10h₁ − 20h₂ − 5 = 0 separates the classes. Drawn back on the left, that one line becomes the band 0.5 < x₁ + x₂ < 1.5.">
      <svg
        viewBox="0 0 620 262"
        className="mx-auto h-auto w-full max-w-3xl"
        role="img"
        aria-label="Two plots. Left: the four XOR inputs as corners of a square, with the class-1 corners (0, 1) and (1, 0) inside a shaded diagonal band between the lines x₁ + x₂ = 0.5 and x₁ + x₂ = 1.5. Right: the same four inputs after the hidden layer: (0, 0) goes to (0, 0), both (0, 1) and (1, 0) go to (1, 0), and (1, 1) goes to (2, 1). One straight line, h₂ = h₁ / 2 − 0.25, has the class-1 point on one side and both class-0 points on the other."
      >
        <defs>
          <marker id="xr-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M0 0 L10 5 L0 10 z" fill="currentColor" opacity={0.6} />
          </marker>
          <clipPath id="xr-lclip">
            <rect x={LP.left} y={LP.top} width={LP.w} height={LP.h} />
          </clipPath>
          <clipPath id="xr-rclip">
            <rect x={RP.left} y={RP.top} width={RP.w} height={RP.h} />
          </clipPath>
        </defs>

        <text x={LP.left + LP.w / 2} y={20} fontSize={14} fontWeight={700} fill="currentColor" textAnchor="middle">
          Inputs (x₁, x₂)
        </text>
        <g clipPath="url(#xr-lclip)">
          <polygon points={band.map((p) => p.join(",")).join(" ")} fill={CYAN} fillOpacity={0.18} />
          <line x1={lx(0.5 - LP.lo)} y1={ly(LP.lo)} x2={lx(LP.lo)} y2={ly(0.5 - LP.lo)} stroke={AMBER} strokeWidth={2} strokeDasharray="6 4" />
          <line x1={lx(1.5 - LP.hi)} y1={ly(LP.hi)} x2={lx(LP.hi)} y2={ly(1.5 - LP.hi)} stroke={AMBER} strokeWidth={2} strokeDasharray="6 4" />
        </g>
        <rect x={LP.left} y={LP.top} width={LP.w} height={LP.h} fill="none" stroke="currentColor" strokeOpacity={0.4} />
        {[0, 1].map((v) => (
          <g key={v} fontSize={12} fill="currentColor" opacity={0.7} textAnchor="middle">
            <text x={lx(v)} y={LP.top + LP.h + 15}>{v}</text>
            <text x={LP.left - 10} y={ly(v) + 4}>{v}</text>
          </g>
        ))}
        <text x={LP.left + LP.w} y={LP.top + LP.h + 30} fontSize={13} fill="currentColor" textAnchor="end" fontStyle="italic">
          x₁
        </text>
        <text x={LP.left - 26} y={LP.top + 12} fontSize={13} fill="currentColor" fontStyle="italic">
          x₂
        </text>
        {pts.map((p) => (
          <g key={p.x.join()}>
            <circle cx={lx(p.x[0])} cy={ly(p.x[1])} r={9} fill={p.y ? CYAN : VIOLET} stroke="currentColor" strokeWidth={1.2} />
            <text x={lx(p.x[0]) + (p.x[0] ? -12 : 12)} y={ly(p.x[1]) + (p.x[1] ? 22 : -14)} fontSize={12} fill="currentColor" textAnchor={p.x[0] ? "end" : "start"}>
              {`(${p.x.join(", ")})`}
            </text>
          </g>
        ))}

        <line x1={LP.left + LP.w + 14} x2={RP.left - 20} y1={LP.top + LP.h / 2} y2={LP.top + LP.h / 2} stroke="currentColor" strokeWidth={1.8} markerEnd="url(#xr-arrow)" />
        <g fontSize={12} fill="currentColor" textAnchor="middle">
          <text x={(LP.left + LP.w + RP.left) / 2} y={LP.top + LP.h / 2 - 30} fontWeight={700}>
            hidden layer
          </text>
          <text x={(LP.left + LP.w + RP.left) / 2} y={LP.top + LP.h / 2 - 12}>h₁ = ReLU(x₁+x₂)</text>
          <text x={(LP.left + LP.w + RP.left) / 2} y={LP.top + LP.h / 2 + 22}>h₂ = ReLU(x₁+x₂−1)</text>
        </g>

        <text x={RP.left + RP.w / 2} y={20} fontSize={14} fontWeight={700} fill="currentColor" textAnchor="middle">
          Hidden values (h₁, h₂)
        </text>
        <g clipPath="url(#xr-rclip)">
          <polygon
            points={[
              [rx(RP.xlo), ry(outLine(RP.xlo))],
              [rx(RP.xhi), ry(outLine(RP.xhi))],
              [rx(RP.xhi), ry(RP.ylo)],
              [rx(RP.xlo), ry(RP.ylo)],
            ]
              .map((p) => p.join(","))
              .join(" ")}
            fill={CYAN}
            fillOpacity={0.18}
          />
          <line x1={rx(RP.xlo)} y1={ry(outLine(RP.xlo))} x2={rx(RP.xhi)} y2={ry(outLine(RP.xhi))} stroke={AMBER} strokeWidth={2.2} strokeDasharray="6 4" />
        </g>
        <rect x={RP.left} y={RP.top} width={RP.w} height={RP.h} fill="none" stroke="currentColor" strokeOpacity={0.4} />
        {[0, 1, 2].map((v) => (
          <text key={v} x={rx(v)} y={RP.top + RP.h + 15} fontSize={12} fill="currentColor" opacity={0.7} textAnchor="middle">
            {v}
          </text>
        ))}
        {[0, 1].map((v) => (
          <text key={v} x={RP.left - 10} y={ry(v) + 4} fontSize={12} fill="currentColor" opacity={0.7} textAnchor="middle">
            {v}
          </text>
        ))}
        <text x={RP.left + RP.w} y={RP.top + RP.h + 30} fontSize={13} fill="currentColor" textAnchor="end" fontStyle="italic">
          h₁
        </text>
        <text x={RP.left - 26} y={RP.top + 12} fontSize={13} fill="currentColor" fontStyle="italic">
          h₂
        </text>
        <circle cx={rx(0)} cy={ry(0)} r={9} fill={VIOLET} stroke="currentColor" strokeWidth={1.2} />
        <text x={rx(0)} y={ry(0) - 32} fontSize={12} fill="currentColor">
          (0, 0)
        </text>
        <text x={rx(0)} y={ry(0) - 16} fontSize={12} fill="currentColor">
          {`z = ${pts[0].z}`.replace("-", "\u2212")}
        </text>
        <circle cx={rx(1) - 5} cy={ry(0)} r={9} fill={CYAN} stroke="currentColor" strokeWidth={1.2} />
        <circle cx={rx(1) + 5} cy={ry(0)} r={9} fill={CYAN} stroke="currentColor" strokeWidth={1.2} />
        <text x={rx(1) + 18} y={ry(0) - 4} fontSize={12} fill="currentColor">
          (0, 1), (1, 0)
        </text>
        <text x={rx(1) + 18} y={ry(0) + 12} fontSize={12} fill="currentColor">
          {`z = ${pts[1].z}`}
        </text>
        <circle cx={rx(2)} cy={ry(1)} r={9} fill={VIOLET} stroke="currentColor" strokeWidth={1.2} />
        <text x={rx(2) - 13} y={ry(1) - 12} fontSize={12} fill="currentColor" textAnchor="end">
          (1, 1): z = −5
        </text>
        <text x={rx(1.6)} y={ry(outLine(1.6)) + 18} fontSize={12} fill={AMBER} fontWeight={700} textAnchor="start">
          z = 0
        </text>
      </svg>
    </DiagramFrame>
  );
}
