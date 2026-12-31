import { asset } from "@/lib/site";
import { DiagramFrame } from "../content/Layout";

const STEPS = ["200", "90", "70", "50", "30", "15", "0"];

export function DiffusionDigitsDiagram() {
  return (
    <DiagramFrame caption="A small diffusion model at work, trained on 10,000 digits. Each row starts as pure noise and ends as a digit that nobody wrote. The digit is decided between 90 and 50 steps before the end; after that it only gets cleaner. These are four of its better results: a model this small also draws some strange ones.">
      <svg viewBox="0 0 900 540" className="h-auto w-full max-sm:min-w-[640px]!" role="img" aria-label="Four rows of pictures that turn from noise into the digits 2, 3, 6 and 8 in seven stages" fontSize={16}>
        <text x={92} y={22} textAnchor="end" fill="currentColor" opacity={0.75}>
          steps to go
        </text>
        {STEPS.map((s, i) => (
          <text key={s} x={160 + i * 114} y={22} textAnchor="middle" fill="currentColor" fontWeight={700}>
            {s}
          </text>
        ))}
        {["2", "3", "6", "8"].map((d, i) => (
          <text key={d} x={92} y={100 + i * 128} textAnchor="end" fill="currentColor">
            request: <tspan fontWeight={700}>{d}</tspan>
          </text>
        ))}
        <image href={asset("/images/diffusion-digits.png")} x={104} y={34} width={798} height={500} preserveAspectRatio="none" style={{ imageRendering: "pixelated" }} />
      </svg>
    </DiagramFrame>
  );
}
