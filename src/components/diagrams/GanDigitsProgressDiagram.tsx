import { asset } from "@/lib/site";
import { DiagramFrame } from "../content/Layout";

const ROWS = ["0", "50", "200", "780", "3,120", "9,360"];

export function GanDigitsProgressDiagram() {
  return (
    <DiagramFrame caption="The generator of the demo during its training. Every column keeps the same noise and the same requested digit, so you can follow one picture down.">
      <svg viewBox="0 0 960 520" className="h-auto w-full max-sm:min-w-[640px]!" role="img" aria-label="Generated digits after 0, 50, 200, 780, 3,120 and 9,360 training steps: from grey, to blobs, to strokes, to clear digits" fontSize={16}>
        <text x={132} y={20} textAnchor="end" fill="currentColor" opacity={0.75}>
          training steps
        </text>
        {ROWS.map((r, i) => (
          <text key={r} x={132} y={82 + i * 80} textAnchor="end" fill="currentColor" fontWeight={700}>
            {r}
          </text>
        ))}
        <image href={asset("/images/gan-digits.png")} x={150} y={34} width={800} height={480} style={{ imageRendering: "pixelated" }} />
      </svg>
    </DiagramFrame>
  );
}
