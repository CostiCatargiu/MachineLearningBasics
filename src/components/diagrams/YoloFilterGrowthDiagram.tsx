import { asset } from "@/lib/site";
import { DiagramFrame } from "../content/Layout";

const STEPS = [0, 100, 300, 600, 1000, 2000, 6000];
const AP = ["1 %", "6 %", "76 %", "98 %", "99 %", "99 %", "99.6 %"];
const L = 118;
const C = 62;

/** The twelve filters of the first layer of the small YOLO at seven moments of its training (public/images/yolo-filters.png). */
export function YoloFilterGrowthDiagram() {
  return (
    <DiagramFrame caption="One training run, photographed seven times. Each square is a filter of 7 × 7 pixels; grey means a weight of 0. Nobody designed the edges and colour borders at the bottom.">
      <svg viewBox={`0 0 ${L + 12 * C + 86} ${34 + 7 * C}`} className="h-auto w-full max-sm:min-w-[640px]!" fontSize={15} role="img" aria-label="Twelve filters after 0, 100, 300, 600, 1,000, 2,000 and 6,000 training steps: coloured noise turns into smooth edges and colour borders">
        <text x={L - 12} y={20} textAnchor="end" fill="currentColor" opacity={0.8}>
          steps
        </text>
        <text x={L + 6 * C} y={20} textAnchor="middle" fill="currentColor" fontWeight={700}>
          the 12 filters of the first layer
        </text>
        <text x={L + 12 * C + 76} y={20} textAnchor="end" fill="currentColor" opacity={0.8}>
          AP50
        </text>
        {STEPS.map((s, r) => (
          <g key={s}>
            <text x={L - 12} y={34 + r * C + 34} textAnchor="end" fill="currentColor">
              {s.toLocaleString("en-US")}
            </text>
            {Array.from({ length: 12 }, (_, i) => (
              <svg key={i} x={L + i * C} y={34 + r * C} width={C - 6} height={C - 6} viewBox={`${i * 7} ${r * 7} 7 7`}>
                <image href={asset("/images/yolo-filters.png")} width={84} height={49} style={{ imageRendering: "pixelated" }} />
              </svg>
            ))}
            <text x={L + 12 * C + 76} y={34 + r * C + 34} textAnchor="end" fill="currentColor" fontWeight={700}>
              {AP[r]}
            </text>
          </g>
        ))}
      </svg>
    </DiagramFrame>
  );
}
