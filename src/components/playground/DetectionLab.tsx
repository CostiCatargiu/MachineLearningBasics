"use client";

import { useState } from "react";
import { SCENES, SCENE_BY_ID } from "./detlab/scenes";
import type { SceneId } from "./detlab/scenes";
import { SceneCanvas } from "./detlab/ui";
import { DrawTool } from "./detlab/DrawTool";
import type { DrawMode } from "./detlab/DrawTool";
import { NmsTool } from "./detlab/NmsTool";
import type { NmsSettings } from "./detlab/NmsTool";
import { MetricsTool } from "./detlab/MetricsTool";
import { ExportTool } from "./detlab/ExportTool";
import { Tip } from "./Tip";

export type DetTool = "draw" | "nms" | "metrics" | "export";

/** A starting point for the lab, loaded by a mission; n changes on every click. */
export type DetPreset = { n: number; tool: DetTool; scene: SceneId; nms?: Partial<NmsSettings>; drawMode?: DrawMode; object?: number };

const TOOLS: [DetTool, string, string][] = [
  ["draw", "Fit a box", "How IoU scores a box"],
  ["nms", "Remove duplicates (NMS)", "Why real objects get deleted"],
  ["metrics", "Grade the detector", "Precision, recall, AP50"],
  ["export", "Write the labels", "YOLO and YOLO-OBB files"],
];

const DEFAULT_NMS: NmsSettings = { type: "upright", scoreThr: 0.25, iouThr: 0.5 };

/**
 * The Detection lab of the playground: procedural scenes with ground-truth boxes, where you draw boxes
 * and compare IoU, run NMS on simulated detections, measure precision, recall and AP50, and export labels,
 * each with upright and oriented boxes.
 */
export function DetectionLab({ preset }: { preset?: DetPreset | null }) {
  const [tool, setTool] = useState<DetTool>("draw");
  const [sceneId, setSceneId] = useState<SceneId>("harbor");
  const [nmsSettings, setNmsSettings] = useState<NmsSettings>(DEFAULT_NMS);
  const [draw, setDraw] = useState<{ mode: DrawMode; object: number; n: number }>({ mode: "oriented", object: 1, n: 0 });
  // a preset that opens the NMS tool shows the result at once; the plain tab starts on "Before NMS"
  const [nmsKey, setNmsKey] = useState(0);
  // apply a new preset while rendering (React's pattern for state that follows a prop)
  const [seen, setSeen] = useState<number | undefined>(undefined);
  if (preset && preset.n !== seen) {
    setSeen(preset.n);
    setTool(preset.tool);
    setSceneId(preset.scene);
    setNmsSettings({ ...DEFAULT_NMS, ...preset.nms });
    setDraw({ mode: preset.drawMode ?? "oriented", object: preset.object ?? (preset.scene === "harbor" ? 1 : 0), n: preset.n });
    setNmsKey(preset.n);
  }

  const scene = SCENE_BY_ID[sceneId];
  const pickScene = (id: SceneId) => {
    setSceneId(id);
    // the first object of an aerial scene is the pier or a plane; start on a ship in the harbor
    setDraw((d) => ({ ...d, object: id === "harbor" ? 1 : 0 }));
  };

  return (
    <section data-demo="detection-lab" aria-label="Detection lab" className="not-prose min-w-0 rounded-2xl border border-border bg-panel/80 shadow-xl shadow-black/20">
      <div className="flex flex-col gap-2 border-b border-border px-3 py-2.5 sm:px-4">
        <div role="tablist" aria-label="Tool" className="grid grid-cols-2 gap-1.5 lg:grid-cols-4">
          {TOOLS.map(([t, label, note], i) => (
            <Tip key={t} text={`Step ${i + 1} of 4: ${note}.`}>
            <button
              type="button"
              role="tab"
              id={`detlab-tab-${t}`}
              aria-selected={tool === t}
              aria-controls="detlab-panel"
              data-tool-tab={t}
              onClick={() => setTool(t)}
              className={`flex items-center gap-2 rounded-lg border px-2 py-1.5 text-left transition ${
                tool === t ? "border-accent bg-accent text-white" : "border-border bg-soft text-foreground/85 hover:bg-soft-strong"
              }`}
            >
              <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full text-[11px] font-bold ${tool === t ? "bg-white/25" : "bg-soft-strong"}`} aria-hidden>
                {i + 1}
              </span>
              <span className="min-w-0">
                <span className="block text-sm leading-tight font-semibold">{label}</span>
                <span className={`hidden truncate text-xs xl:block ${tool === t ? "text-white/85" : "text-foreground/70"}`}>{note}</span>
              </span>
            </button>
            </Tip>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <span className="shrink-0 text-xs font-semibold tracking-wider text-foreground/70 uppercase">Scene</span>
          <div role="group" aria-label="Scene" className="flex gap-1.5 overflow-x-auto pb-1">
            {SCENES.map((s) => (
              <Tip key={s.id} text={s.about}>
              <button
                type="button"
                data-scene={s.id}
                aria-pressed={sceneId === s.id}
                onClick={() => pickScene(s.id)}
                className={`flex w-20 shrink-0 flex-col gap-0.5 rounded-lg border p-1 text-left text-xs transition ${
                  sceneId === s.id ? "border-accent bg-accent/10" : "border-border bg-inset hover:bg-soft-strong"
                }`}
              >
                <span className="block overflow-hidden rounded bg-black">
                  <SceneCanvas scene={s} scale={0.2} label={`Scene: ${s.label}`} />
                </span>
                <span className="truncate px-0.5">{s.label}</span>
              </button>
              </Tip>
            ))}
          </div>
        </div>
      </div>

      <div className="p-3 sm:p-4" role="tabpanel" id="detlab-panel" aria-labelledby={`detlab-tab-${tool}`} data-scene-id={sceneId}>
        {tool === "draw" && <DrawTool key={`${sceneId}-${draw.n}`} scene={scene} initialMode={draw.mode} initialObject={draw.object} />}
        {tool === "nms" && <NmsTool key={`${sceneId}-${nmsKey}`} scene={scene} settings={nmsSettings} onSettings={setNmsSettings} startAfter={nmsKey > 0} />}
        {tool === "metrics" && <MetricsTool scene={scene} settings={nmsSettings} onSettings={setNmsSettings} />}
        {tool === "export" && <ExportTool scene={scene} />}
        {tool !== "export" && (
          <div className="mt-4 flex justify-end">
            <Tip text={`Go to the next tool, on the same scene: ${TOOLS[TOOLS.findIndex(([t]) => t === tool) + 1][2]}.`}>
              <button
                type="button"
                onClick={() => setTool(TOOLS[TOOLS.findIndex(([t]) => t === tool) + 1][0])}
                className="rounded-lg border border-border bg-soft px-3 py-1.5 text-sm font-medium hover:bg-soft-strong"
              >
                Next: {TOOLS[TOOLS.findIndex(([t]) => t === tool) + 1][1]} →
              </button>
            </Tip>
          </div>
        )}
      </div>
      <p className="border-t border-border px-3 py-2 text-xs text-foreground/70 sm:px-4">
        The scenes, true boxes and detections are drawn in code from fixed seeds, so everyone sees the same numbers. No real model runs here; the Labels tool has the code to run one in Colab.
      </p>
    </section>
  );
}
