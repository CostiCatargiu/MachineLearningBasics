import { DiagramFrame } from "../content/Layout";

const VIOLET = "#7c5cff";
const CYAN = "#22d3ee";
const GREEN = "#34d399";

type Row = {
  title: string;
  y: number; // vertical centre of the row's boxes
  color: string;
  inputs: string[];
  process: string;
  output: string[];
  outputColor: string;
  outputStrong?: boolean;
};

const rows: Row[] = [
  { title: "Classic programming", y: 92, color: VIOLET, inputs: ["Rules", "Data"], process: "Program", output: ["Answers"], outputColor: VIOLET },
  { title: "Machine learning", y: 250, color: CYAN, inputs: ["Data", "Answers"], process: "Training", output: ["Model", "(the rules)"], outputColor: GREEN, outputStrong: true },
  { title: "Using the model", y: 398, color: GREEN, inputs: ["New data"], process: "Model", output: ["Answers"], outputColor: GREEN },
];

const IN = { x: 8, w: 112, h: 36 };
const PROC = { x: 172, w: 136, h: 64 };
const OUT = { x: 360, w: 172, h: 58 };

function Box({ x, y, w, h, color, strong, lines }: { x: number; y: number; w: number; h: number; color: string; strong?: boolean; lines: string[] }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={10} fill={color} fillOpacity={strong ? 0.28 : 0.14} stroke={color} strokeWidth={strong ? 2.5 : 1.5} />
      {lines.map((t, i) => (
        <text
          key={t}
          x={x + w / 2}
          y={y + h / 2 + (i - (lines.length - 1) / 2) * 20}
          textAnchor="middle"
          dominantBaseline="central"
          fill="currentColor"
          fontSize={i === 0 ? 16 : 14}
          fontWeight={i === 0 && strong ? 600 : 400}
          opacity={i === 0 ? 1 : 0.75}
        >
          {t}
        </text>
      ))}
    </g>
  );
}

export function RulesVsLearningDiagram() {
  const ml = rows[1];
  const use = rows[2];
  const from = { x: OUT.x + OUT.w / 2, y: ml.y + OUT.h / 2 + 2 };
  const to = { x: PROC.x + PROC.w / 2, y: use.y - PROC.h / 2 - 3 };
  return (
    <DiagramFrame caption="Classic programming turns rules into answers. Machine learning turns examples with answers into rules, a model, which then answers new questions.">
      <svg
        viewBox="0 0 540 440"
        className="h-auto w-full min-w-[20rem]"
        role="img"
        aria-label="Three rows. Classic programming: rules and data go into a program, which gives answers. Machine learning: data and answers go into training, which gives a model, the rules. Using the model: new data goes into the model, which gives answers."
      >
        <defs>
          <marker id="rvl-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 z" fill="currentColor" />
          </marker>
          <marker id="rvl-arrow-green" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 z" fill={GREEN} />
          </marker>
        </defs>

        <line x1={0} x2={540} y1={166} y2={166} stroke="currentColor" strokeOpacity={0.15} />

        {rows.map((r) => {
          const inYs = r.inputs.length === 2 ? [r.y - 46, r.y + 10] : [r.y - IN.h / 2];
          return (
            <g key={r.title}>
              <text x={IN.x} y={r.y - 66} fill="currentColor" fontSize={16} fontWeight={700}>
                {r.title}
              </text>
              {r.inputs.map((t, i) => (
                <g key={t}>
                  <Box x={IN.x} y={inYs[i]} w={IN.w} h={IN.h} color={r.color} lines={[t]} />
                  <line
                    x1={IN.x + IN.w}
                    y1={inYs[i] + IN.h / 2}
                    x2={PROC.x - 3}
                    y2={r.y + (r.inputs.length === 2 ? (i === 0 ? -14 : 14) : 0)}
                    stroke="currentColor"
                    strokeOpacity={0.7}
                    strokeWidth={1.6}
                    markerEnd="url(#rvl-arrow)"
                  />
                </g>
              ))}
              <Box x={PROC.x} y={r.y - PROC.h / 2} w={PROC.w} h={PROC.h} color={r.color} strong lines={[r.process]} />
              <line x1={PROC.x + PROC.w} y1={r.y} x2={OUT.x - 3} y2={r.y} stroke="currentColor" strokeOpacity={0.7} strokeWidth={1.6} markerEnd="url(#rvl-arrow)" />
              <Box x={OUT.x} y={r.y - OUT.h / 2} w={OUT.w} h={OUT.h} color={r.outputColor} strong={r.outputStrong} lines={r.output} />
            </g>
          );
        })}

        {/* The trained model is reused in the third row. */}
        <path
          d={`M${from.x} ${from.y} C${from.x} ${from.y + 40} ${to.x} ${to.y - 34} ${to.x} ${to.y}`}
          fill="none"
          stroke={GREEN}
          strokeWidth={2}
          strokeDasharray="6 5"
          markerEnd="url(#rvl-arrow-green)"
        />
        <text x={from.x + 12} y={from.y + 32} fill="currentColor" fontSize={14} opacity={0.75}>
          <tspan x={from.x + 12}>reuse</tspan>
          <tspan x={from.x + 12} dy={18}>
            the model
          </tspan>
        </text>
      </svg>
    </DiagramFrame>
  );
}
