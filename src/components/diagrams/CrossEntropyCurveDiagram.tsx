import { DiagramFrame } from "../content/Layout";

// Lesson 7: the cross-entropy L = −log p as a function of the probability p given to the true class.
const P = { left: 58, top: 22, w: 480, h: 220 };
const L_MAX = 5;
const px = (p: number) => Math.round((P.left + p * P.w) * 100) / 100;
const py = (l: number) => Math.round((P.top + P.h - (l / L_MAX) * P.h) * 100) / 100;

// Sample evenly in the loss, so the steep part near p = 0 gets as many points as the flat part.
const curve = Array.from({ length: 101 }, (_, i) => {
  const l = (L_MAX * (100 - i)) / 100;
  return `${i ? "L" : "M"}${px(Math.exp(-l))},${py(l)}`;
}).join(" ");

const fmt = (v: number) => v.toFixed(2);

const VIOLET = "#7c5cff";
const CYAN = "#22d3ee";
const AMBER = "#fbbf24";
const PINK = "#f472b6";

const marks = [
  { p: 0.01, text: "confident, wrong", color: PINK, dx: 12, dy: 5, anchor: "start" as const },
  { p: 0.1, text: "wrong", color: PINK, dx: 12, dy: 5, anchor: "start" as const },
  { p: 0.5, text: "unsure", color: AMBER, dx: 0, dy: -14, anchor: "middle" as const },
  { p: 0.99, text: "confident, right", color: CYAN, dx: 0, dy: -14, anchor: "end" as const },
].map((m) => ({ ...m, l: -Math.log(m.p) }));

const unsure = marks[2].l;
const wrong = marks[0].l;
const right = marks[3].l;

/** The curve of −log p, with four marked answers: a confident wrong answer costs far more than an unsure one. */
export function CrossEntropyCurveDiagram() {
  return (
    <DiagramFrame
      caption={`The loss is minus the log of the probability p given to the true class. An unsure answer (p = 0.5) costs ${fmt(unsure)}. A confident wrong one (p = 0.01) costs ${fmt(wrong)}, ${(wrong / unsure).toFixed(1)} times as much, while a confident right one costs ${fmt(right)}.`}
    >
      <svg
        viewBox="0 0 560 290"
        className="mx-auto h-auto w-full max-w-2xl"
        role="img"
        aria-label={`A curve of the loss −log p against the probability p of the true class, from p = 0 to 1. The loss is 0 at p = 1 and rises steeply as p approaches 0. Marked points: p = 0.99 gives ${fmt(right)}, p = 0.5 gives ${fmt(unsure)}, p = 0.1 gives ${fmt(marks[1].l)} and p = 0.01 gives ${fmt(wrong)}.`}
      >
        <defs>
          <clipPath id="cec-clip">
            <rect x={P.left} y={P.top} width={P.w} height={P.h} />
          </clipPath>
        </defs>

        {/* grid and axes */}
        {[1, 2, 3, 4, 5].map((l) => (
          <line key={l} x1={P.left} x2={P.left + P.w} y1={py(l)} y2={py(l)} stroke="currentColor" strokeOpacity={0.12} />
        ))}
        <line x1={P.left} x2={P.left + P.w} y1={py(0)} y2={py(0)} stroke="currentColor" strokeOpacity={0.5} strokeWidth={1.5} />
        <line x1={P.left} x2={P.left} y1={P.top} y2={py(0)} stroke="currentColor" strokeOpacity={0.5} strokeWidth={1.5} />
        {[0, 1, 2, 3, 4, 5].map((l) => (
          <text key={l} x={P.left - 10} y={py(l) + 5} textAnchor="end" fontSize={13} fill="currentColor" opacity={0.7}>
            {l}
          </text>
        ))}
        {[0, 0.25, 0.5, 0.75, 1].map((p) => (
          <text key={p} x={px(p)} y={py(0) + 20} textAnchor="middle" fontSize={13} fill="currentColor" opacity={0.7}>
            {p}
          </text>
        ))}
        <text x={P.left + P.w / 2} y={py(0) + 42} textAnchor="middle" fontSize={14} fill="currentColor">
          p, the probability given to the true class
        </text>
        <text x={16} y={P.top + P.h / 2} textAnchor="middle" fontSize={14} fill="currentColor" transform={`rotate(-90 16 ${P.top + P.h / 2})`}>
          loss L = −log p
        </text>

        <path d={curve} fill="none" stroke={VIOLET} strokeWidth={3} clipPath="url(#cec-clip)" />

        {/* the marked answers */}
        {marks.map((m) => (
          <g key={m.p}>
            <line x1={px(m.p)} x2={px(m.p)} y1={py(m.l)} y2={py(0)} stroke={m.color} strokeWidth={1.5} strokeDasharray="4 4" />
            <circle cx={px(m.p)} cy={py(m.l)} r={6} fill={m.color} stroke="currentColor" strokeWidth={1.2} />
            <text x={px(m.p) + m.dx} y={py(m.l) + m.dy} textAnchor={m.anchor} fontSize={13} fontWeight={700} fill="currentColor">
              {fmt(m.l)}
            </text>
          </g>
        ))}

        {/* the same four answers as a table */}
        <rect x={282} y={30} width={262} height={142} rx={10} fill="currentColor" fillOpacity={0.04} stroke="currentColor" strokeOpacity={0.25} />
        <g fontSize={13} fill="currentColor">
          <text x={312} y={52} opacity={0.7}>p</text>
          <text x={358} y={52} opacity={0.7}>L</text>
          <text x={402} y={52} opacity={0.7}>the answer was</text>
          {[...marks].reverse().map((m, i) => (
            <g key={m.p}>
              <circle cx={298} cy={70 + i * 22} r={5} fill={m.color} />
              <text x={312} y={75 + i * 22}>{m.p}</text>
              <text x={358} y={75 + i * 22} fontWeight={700}>
                {fmt(m.l)}
              </text>
              <text x={402} y={75 + i * 22}>{m.text}</text>
            </g>
          ))}
          <text x={413} y={162} textAnchor="middle" fontWeight={700}>
            {`${fmt(wrong)} is ${(wrong / unsure).toFixed(1)} × the unsure ${fmt(unsure)}`}
          </text>
        </g>
      </svg>
    </DiagramFrame>
  );
}
