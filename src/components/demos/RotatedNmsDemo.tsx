"use client";

import { useMemo, useState } from "react";
import { Button, DemoFrame, Slider, seeded } from "./ui";
import { corners } from "@/lib/rotated";
import { buildHarbor, HARBOR_H, HARBOR_W, N_SHIPS, runNms, SHIP_L, topPairs } from "./obb23/harbor";
import { place, pointsAttr, r1, shipShape } from "./obb23/shapes";

type Mode = "upright" | "rotated";
const GREEN = "#34d399";
const RED = "#f87171";
const CYAN = "#22d3ee";
const LETTERS = "ABCDEFG";

const HARBOR = buildHarbor(seeded(23));

export function RotatedNmsDemo() {
  const [mode, setMode] = useState<Mode>("upright");
  const [thr, setThr] = useState(0.5);
  const [ran, setRan] = useState(false);

  const harbor = HARBOR;
  const result = useMemo(() => runNms(harbor, mode, thr), [harbor, mode, thr]);
  const pairs = useMemo(() => topPairs(harbor, 4), [harbor]);
  const kept = new Set(result.kept);
  const labels = useMemo(() => {
    const seen: number[] = new Array(N_SHIPS).fill(0);
    return harbor.candidates.map((c) => `${LETTERS[c.ship]}${++seen[c.ship]}`);
  }, [harbor]);

  const s0 = harbor.ships[0];
  const sN = harbor.ships[N_SHIPS - 1];
  // the quay: a band behind the sterns, along the row of ships
  const quayA = place(s0, [[-SHIP_L / 2 - 14, -40]])[0];
  const quayB = place(sN, [[-SHIP_L / 2 - 14, 40]])[0];

  const pick = (m: Mode) => {
    setMode(m);
    setRan(false);
  };

  return (
    <DemoFrame
      title="Upright NMS against rotated NMS in a harbor"
      subtitle="Six ships moored side by side, each with two or three candidate detections (made with a fixed seed). Choose the box type and the IoU threshold, then run NMS."
    >
      <div className="grid gap-5 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div>
          <svg viewBox={`0 0 ${HARBOR_W} ${HARBOR_H}`} className="h-auto w-full rounded-xl border border-border text-foreground" role="img" aria-label="Six ships moored side by side at 45 degrees, with their candidate boxes">
            <rect width={HARBOR_W} height={HARBOR_H} fill="#0ea5e9" fillOpacity={0.12} />
            <line x1={r1(quayA[0])} y1={r1(quayA[1])} x2={r1(quayB[0])} y2={r1(quayB[1])} stroke="currentColor" strokeOpacity={0.35} strokeWidth={22} strokeLinecap="round" />
            {harbor.ships.map((s, i) => {
              const tag = place(s, [[-SHIP_L / 2 - 14, 0]])[0];
              return (
                <g key={i}>
                  <polygon points={pointsAttr(shipShape(s))} fill="currentColor" fillOpacity={0.4} />
                  <text x={r1(tag[0])} y={r1(tag[1]) + 6} textAnchor="middle" fontSize={17} fontWeight={700} fill="currentColor">
                    {LETTERS[i]}
                  </text>
                </g>
              );
            })}
            {harbor.candidates.map((c, i) => {
              const isKept = kept.has(i);
              const color = !ran ? CYAN : isKept ? GREEN : RED;
              const common = {
                fill: "none",
                stroke: color,
                strokeWidth: ran && isKept ? 3 : 1.6,
                strokeDasharray: ran && !isKept ? "6 5" : undefined,
                opacity: ran && !isKept ? 0.75 : 1,
              };
              return mode === "upright" ? (
                <rect key={i} x={r1(c.up.x1)} y={r1(c.up.y1)} width={r1(c.up.x2 - c.up.x1)} height={r1(c.up.y2 - c.up.y1)} {...common} />
              ) : (
                <polygon key={i} points={pointsAttr(corners(c.box))} {...common} />
              );
            })}
          </svg>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-foreground/70">
            <span>
              <span className="mr-1 inline-block h-2 w-4 rounded-sm border-2 border-cyan-500 align-middle" /> candidate
            </span>
            <span>
              <span className="mr-1 inline-block h-2 w-4 rounded-sm border-2 border-emerald-500 align-middle" /> kept
            </span>
            <span>
              <span className="mr-1 inline-block h-2 w-4 rounded-sm border-2 border-dashed border-red-500 align-middle" /> removed
            </span>
          </div>
        </div>

        <div className="min-w-0 space-y-4">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Box type">
            {(["upright", "rotated"] as Mode[]).map((m) => (
              <button
                key={m}
                type="button"
                data-testid={`nms-mode-${m}`}
                aria-pressed={mode === m}
                onClick={() => pick(m)}
                className={`rounded-lg border px-3 py-1.5 text-sm ${mode === m ? "border-accent bg-accent/20 font-semibold" : "border-border bg-soft hover:bg-soft-strong"}`}
              >
                {m === "upright" ? "Upright boxes" : "Rotated boxes"}
              </button>
            ))}
          </div>
          <Slider
            label="IoU threshold"
            value={thr}
            min={0.1}
            max={0.9}
            step={0.05}
            onChange={(v) => {
              setThr(Math.round(v * 100) / 100);
              setRan(false);
            }}
          />
          <div className="flex flex-wrap items-center gap-3">
            <span data-testid="nms-run">
              <Button primary onClick={() => setRan(true)}>
                Run NMS
              </Button>
            </span>
            <Button onClick={() => setRan(false)} disabled={!ran}>
              Show all candidates
            </Button>
          </div>

          <div className="rounded-lg border border-border bg-soft p-3 text-sm" aria-live="polite">
            {ran ? (
              <>
                <div className="text-lg font-semibold" data-testid="nms-found">
                  Ships found: {result.found} of {N_SHIPS}
                </div>
                <div className="text-foreground/75">
                  {result.kept.length} of {harbor.candidates.length} boxes kept
                  {result.duplicates > 0 ? `, ${result.duplicates} of them duplicates` : ", no duplicates"}.
                </div>
                {result.found < N_SHIPS && (
                  <p className="mt-1 text-red-600 dark:text-red-300">
                    {N_SHIPS - result.found} real {N_SHIPS - result.found === 1 ? "ship was" : "ships were"} deleted because {mode === "upright" ? "its upright box overlaps a neighbour's" : "its box overlaps a neighbour's"} by more than {thr.toFixed(2)}.
                  </p>
                )}
              </>
            ) : (
              <div className="text-foreground/75">
                {harbor.candidates.length} candidate boxes for {N_SHIPS} ships. Press Run NMS.
              </div>
            )}
          </div>

          <div>
            <div className="mb-1 text-xs text-foreground/60">Candidates of neighbouring ships with the largest upright IoU</div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-foreground/60">
                    <th className="py-1 pr-2 font-medium">Pair (scores)</th>
                    <th className="py-1 pr-2 font-medium">Upright IoU</th>
                    <th className="py-1 font-medium">Rotated IoU</th>
                  </tr>
                </thead>
                <tbody className="font-mono">
                  {pairs.map((p) => {
                    const A = harbor.candidates[p.a];
                    const B = harbor.candidates[p.b];
                    const hot = (v: number) => (v > thr ? "font-semibold text-red-600 dark:text-red-300" : "");
                    return (
                      <tr key={`${p.a}-${p.b}`} className="border-t border-border">
                        <td className="py-1.5 pr-2">
                          {labels[p.a]} ({A.score.toFixed(2)}), {labels[p.b]} ({B.score.toFixed(2)})
                        </td>
                        <td className={`pr-2 ${hot(p.upright)}`}>{p.upright.toFixed(3)}</td>
                        <td className={hot(p.rotated)}>{p.rotated.toFixed(3)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="mt-1 text-xs text-foreground/60">Red: above the threshold, so NMS would treat the two ships as one object.</p>
          </div>
        </div>
      </div>
    </DemoFrame>
  );
}
