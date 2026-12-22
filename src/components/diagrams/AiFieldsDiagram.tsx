import { DiagramFrame } from "../content/Layout";

type Region = {
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  title: string;
  subtitle: string;
  examples: string[][];
};

// Each region shows its name and examples in a band at the top; the next region sits below, inside it.
const regions: Region[] = [
  {
    x: 4, y: 4, w: 532, h: 412, color: "#7c5cff",
    title: "Artificial intelligence",
    subtitle: "Programs that do tasks we call intelligent",
    examples: [["Rule-based chess engine", "Hand-written spam rules"]],
  },
  {
    x: 22, y: 120, w: 496, h: 278, color: "#22d3ee",
    title: "Machine learning",
    subtitle: "Learns its rules from data",
    examples: [["Learned spam filter", "Linear regression"], ["Decision trees"]],
  },
  {
    x: 40, y: 260, w: 460, h: 120, color: "#f472b6",
    title: "Deep learning",
    subtitle: "Neural networks with many layers",
    examples: [["CNNs for images", "LLMs (chatbots)"]],
  },
];

export function AiFieldsDiagram() {
  return (
    <DiagramFrame caption="Deep learning is a part of machine learning, which is a part of artificial intelligence.">
      <svg
        viewBox="0 0 540 420"
        className="h-auto w-full min-w-[20rem]"
        role="img"
        aria-label="Three nested regions. Artificial intelligence, with examples rule-based chess engine and hand-written spam rules, contains machine learning, with examples learned spam filter, linear regression and decision trees, which contains deep learning, with examples CNNs for images and LLMs."
      >
        {regions.map((r) => (
          <g key={r.title}>
            <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={20} fill={r.color} fillOpacity={0.1} stroke={r.color} strokeWidth={2} />
            <text x={r.x + 20} y={r.y + 30} fill="currentColor" fontSize={18} fontWeight={600}>
              {r.title}
            </text>
            <text x={r.x + 20} y={r.y + 52} fill="currentColor" fontSize={14} opacity={0.7}>
              {r.subtitle}
            </text>
            {r.examples.map((line, j) =>
              line.map((ex, k) => {
                const cx = r.x + 26 + k * 220;
                const cy = r.y + 80 + j * 26;
                return (
                  <g key={ex}>
                    <circle cx={cx} cy={cy} r={4.5} fill={r.color} />
                    <text x={cx + 12} y={cy} dominantBaseline="central" fill="currentColor" fontSize={15}>
                      {ex}
                    </text>
                  </g>
                );
              }),
            )}
          </g>
        ))}
      </svg>
    </DiagramFrame>
  );
}
