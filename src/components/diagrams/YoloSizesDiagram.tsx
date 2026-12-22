import { DiagramFrame } from "../content/Layout";
import { VERSIONS } from "../demos/yolo/versions";

// Nano and small models of Table 2.1.2 of the source chapter: COCO val2017 AP, parameters and GFLOPs.
const ROWS = VERSIONS.filter((v) => v.apS !== undefined).map((v) => ({
  name: v.id === "yolox" ? "YOLOX" : (v.tableName ?? v.name),
  year: v.tableYear ?? v.year,
  apN: v.apN,
  parN: v.parN,
  apS: v.apS as number,
  parS: v.parS as number,
  flopsS: v.flopsS as number,
}));

const MIN = 25;
const MAX = 50;
const pct = (ap: number) => `${((ap - MIN) / (MAX - MIN)) * 100}%`;

export function YoloSizesDiagram() {
  return (
    <DiagramFrame caption="COCO val2017 AP at 640 × 640, from the source chapter (Table 2.1.2). The bars start at 25% AP. The last column compares s with n: the AP gained and how many times more parameters it costs.">
      <div className="min-w-[34rem]" role="img" aria-label="Nano and small models of ten YOLO versions: AP of the n and s models as bars, their parameters, the GFLOPs of the s model and the gain from n to s">
        <div className="mb-2 flex flex-wrap items-center gap-4 text-xs text-foreground/70">
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-5 rounded-sm bg-[#22d3ee]/40" /> n (nano)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-5 rounded-sm bg-[#7c5cff]" /> s (small)
          </span>
        </div>
        <div className="grid grid-cols-[6.5rem_minmax(0,1fr)_6.5rem_3.5rem_6.5rem] items-center gap-x-3 gap-y-1.5 text-xs sm:text-sm">
          <span className="font-semibold">Model</span>
          <span className="font-semibold">AP (%)</span>
          <span className="text-right font-semibold">Params (M)</span>
          <span className="text-right font-semibold">GFLOPs</span>
          <span className="text-right font-semibold">s vs n</span>
          {ROWS.map((r) => (
            <div key={r.name} className="contents">
              <span>
                {r.name} <span className="text-foreground/50">{r.year}</span>
              </span>
              <span className="space-y-0.5">
                <span className="flex items-center gap-1.5">
                  <span className="relative block h-2.5 flex-1 rounded-sm bg-foreground/5">
                    {r.apN !== undefined && <span className="absolute inset-y-0 left-0 rounded-sm bg-[#22d3ee]/40" style={{ width: pct(r.apN) }} />}
                  </span>
                  <span className="w-8 text-right font-mono text-[11px] leading-none text-foreground/60">{r.apN?.toFixed(1) ?? "n/a"}</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="relative block h-2.5 flex-1 rounded-sm bg-foreground/5">
                    <span className="absolute inset-y-0 left-0 rounded-sm bg-[#7c5cff]" style={{ width: pct(r.apS) }} />
                  </span>
                  <span className="w-8 text-right font-mono text-[11px] leading-none">{r.apS.toFixed(1)}</span>
                </span>
              </span>
              <span className="text-right font-mono">
                {r.parN?.toFixed(1) ?? "n/a"} / {r.parS.toFixed(1)}
              </span>
              <span className="text-right font-mono">{r.flopsS.toFixed(1)}</span>
              <span className="text-right font-mono">{r.apN !== undefined && r.parN !== undefined ? `+${(r.apS - r.apN).toFixed(1)}, ${(r.parS / r.parN).toFixed(1)}×` : "n/a"}</span>
            </div>
          ))}
        </div>
      </div>
    </DiagramFrame>
  );
}
