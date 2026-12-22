"use client";

import { useMemo, useState } from "react";
import { enclosingBox } from "@/lib/rotated";
import { Slider } from "../../demos/ui";
import type { Scene } from "./scenes";
import { makeCandidates, match, runNms } from "./detect";
import type { BoxType } from "./detect";
import { COL, Guide, Legend, Outline, SceneView, Segmented, Stat, Tag, Verdict, polyPoints } from "./ui";
import { Tip } from "../Tip";

export type NmsSettings = { type: BoxType; scoreThr: number; iouThr: number };

type Show = "after" | "before";

/** The NMS lab. The settings belong to the parent, so the Metrics tool uses the same thresholds. */
export function NmsTool({ scene, settings, onSettings, startAfter = false }: { scene: Scene; settings: NmsSettings; onSettings: (s: NmsSettings) => void; startAfter?: boolean }) {
  const { type, scoreThr, iouThr } = settings;
  const setType = (v: BoxType) => onSettings({ ...settings, type: v });
  const setScoreThr = (v: number) => onSettings({ ...settings, scoreThr: v });
  const setIouThr = (v: number) => onSettings({ ...settings, iouThr: v });
  const [show, setShow] = useState<Show>(startAfter ? "after" : "before");
  const [truth, setTruth] = useState(true);
  // step-through: null = off, otherwise the number of NMS steps done
  const [step, setStep] = useState<number | null>(null);

  const cands = useMemo(() => makeCandidates(scene), [scene]);
  const res = useMemo(() => runNms(cands, type, scoreThr, iouThr), [cands, type, scoreThr, iouThr]);
  const m = useMemo(() => match(scene, cands, res.kept, type), [scene, cands, res.kept, type]);
  const oriented = type === "oriented";

  const count = (s: string) => [...m.status.values()].filter((v) => v === s).length;
  const tp = count("tp");
  const dups = count("dup");
  const fps = count("fp");
  // objects lost to NMS: a removed box covered them, but no kept box does
  const lostByNms = useMemo(() => {
    const before = match(scene, cands, res.live, type);
    return m.missed.filter((i) => [...before.object.entries()].some(([id, o]) => o === i && before.status.get(id) === "tp"));
  }, [scene, cands, res.live, type, m.missed]);

  const change = (f: () => void) => {
    f();
    setStep(null);
  };

  // what to draw
  const stepping = step !== null;
  const doneSteps = stepping ? res.steps.slice(0, step) : res.steps;
  const keptNow = new Set(doneSteps.map((s) => s.kept));
  const removedNow = new Set(doneSteps.flatMap((s) => s.removed));
  const current = stepping && step! > 0 ? res.steps[step! - 1] : null;
  const finished = stepping && step! >= res.steps.length;

  const colorOf = (id: number) => {
    const s = m.status.get(id);
    return s === "tp" ? COL.tp : s === "dup" ? COL.dup : COL.fp;
  };

  return (
    <div className="flex flex-col gap-3" data-tool="nms">
      <Guide
        question="A detector draws several boxes on every object. NMS keeps the best one and deletes the rest. Does it also delete real objects?"
        lessons={["object-detection", "oriented-object-detection"]}
        steps={[
          {
            text: (
              <>
                See the raw output first: <b>Before NMS</b> shows every candidate box the detector produced (2 to 4 per object).
              </>
            ),
            action: { label: "Show the raw boxes", onClick: () => change(() => setShow("before")), tip: "Show every candidate box the detector produced, before NMS removes any." },
          },
          {
            text: (
              <>
                Run NMS with <b>upright</b> boxes and count the missed objects (thick yellow dashes). On the harbor, side-by-side ships get deleted.
              </>
            ),
            action: {
              label: "Run with upright boxes",
              tip: "Run NMS comparing the boxes as upright rectangles, then show what survives.",
              onClick: () => change(() => {
                setShow("after");
                onSettings({ ...settings, type: "upright" });
              }),
            },
          },
          {
            text: (
              <>
                Run it again with <b>oriented</b> boxes and compare. Or press <b>Step by step</b> below to watch which box deletes which.
              </>
            ),
            action: {
              label: "Run with oriented boxes",
              tip: "Run NMS comparing the turned boxes, so side-by-side objects overlap less.",
              onClick: () => change(() => {
                setShow("after");
                onSettings({ ...settings, type: "oriented" });
              }),
            },
          },
        ]}
      />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="min-w-0">
          <SceneView scene={scene} data="nms">
            {truth &&
              scene.objects.map((o, i) => (
                <g key={`t${i}`} data-missed={m.missed.includes(i) ? "1" : undefined}>
                  <Outline points={polyPoints(o.box, oriented)} color={COL.truth} width={m.missed.includes(i) ? 2.5 : 1} dash={m.missed.includes(i) ? "6 4" : "2 3"} opacity={m.missed.includes(i) ? 1 : 0.6} />
                </g>
              ))}
            {show === "before"
              ? res.live.map((id) => <Outline key={id} points={polyPoints(cands[id].box, oriented)} color={COL.user} width={1.5} opacity={0.8} />)
              : (
                  <>
                    {res.removed
                      .filter((id) => !stepping || removedNow.has(id))
                      .map((id) => (
                        <Outline key={`r${id}`} points={polyPoints(cands[id].box, oriented)} color={COL.removed} width={1} dash="3 3" opacity={current?.removed.includes(id) ? 1 : 0.45} data="removed" />
                      ))}
                    {stepping &&
                      res.live
                        .filter((id) => !keptNow.has(id) && !removedNow.has(id))
                        .map((id) => <Outline key={`w${id}`} points={polyPoints(cands[id].box, oriented)} color={COL.user} width={1} opacity={0.55} />)}
                    {res.kept
                      .filter((id) => !stepping || keptNow.has(id))
                      .map((id) => (
                        <Outline key={`k${id}`} points={polyPoints(cands[id].box, oriented)} color={colorOf(id)} width={2} data={`kept-${m.status.get(id)}`} />
                      ))}
                    {current && (
                      <>
                        {current.removed.map((id) => (
                          <Outline key={`cr${id}`} points={polyPoints(cands[id].box, oriented)} color={COL.fp} width={2.5} dash="6 3" />
                        ))}
                        <Outline points={polyPoints(cands[current.kept].box, oriented)} color={COL.current} width={3.5} />
                        <Tag
                          x={enclosingBox(cands[current.kept].box).x1}
                          y={enclosingBox(cands[current.kept].box).y1}
                          text={`keep ${cands[current.kept].score.toFixed(2)}${current.removed.length ? `, remove ${current.removed.length}` : ""}`}
                          color={COL.current}
                        />
                      </>
                    )}
                  </>
                )}
          </SceneView>
          <Legend
            items={
              show === "before"
                ? [
                    { color: COL.user, label: "a candidate box from the detector" },
                    { color: COL.truth, label: "the real objects", dashed: true },
                  ]
                : [
                    { color: COL.tp, label: "kept and correct" },
                    { color: COL.dup, label: "kept twice (duplicate)" },
                    { color: COL.fp, label: "kept, but nothing there" },
                    { color: COL.removed, label: "deleted by NMS", dashed: true },
                    { color: COL.truth, label: "missed object (thick dashes)", dashed: true, thick: true },
                    ...(stepping ? [{ color: COL.current, label: "kept in this step", thick: true }] : []),
                  ]
            }
          />
        </div>

        <div className="flex min-w-0 flex-col gap-3 text-sm">
          <Segmented
            label="Box type"
            value={type}
            options={[
              ["upright", "Upright"],
              ["oriented", "Oriented"],
            ]}
            onChange={(v) => change(() => setType(v))}
            data="nms-type"
            tips={{
              upright: "Compare boxes as upright rectangles. Turned neighbours then overlap a lot and can be deleted.",
              oriented: "Compare the turned boxes themselves. They hug each object, so neighbours overlap less.",
            }}
          />
          <div className="flex flex-wrap gap-1.5">
            <Segmented
              label="Show"
              value={show}
              options={[
                ["before", "Before NMS"],
                ["after", "After NMS"],
              ]}
              onChange={(v) => change(() => setShow(v))}
              data="nms-show"
              tips={{
                before: "Show every candidate box from the detector, 2 to 4 per object.",
                after: "Show the boxes NMS keeps, coloured by whether each one is correct.",
              }}
            />
            <label className="flex items-center gap-1.5 text-xs text-foreground/80">
              <Tip text="Draw the true outline of every object, so you can see which ones were missed.">
                <input type="checkbox" checked={truth} onChange={(e) => setTruth(e.target.checked)} />
              </Tip>{" "}
              Real objects
            </label>
          </div>
          <Verdict
            tone={show === "before" ? "info" : lostByNms.length > 0 ? "warn" : m.missed.length > 0 ? "info" : "good"}
            title={
              show === "before"
                ? `${res.live.length} candidate boxes for ${scene.objects.length} objects.`
                : lostByNms.length > 0
                  ? `NMS deleted ${lostByNms.length} real object${lostByNms.length === 1 ? "" : "s"}.`
                  : m.missed.length > 0
                    ? `${m.missed.length} object${m.missed.length === 1 ? "" : "s"} missed.`
                    : "Every object found exactly once."
            }
          >
            {show === "before"
              ? "Too many boxes: most objects have 2 to 4. Switch to After NMS to see what survives."
              : lostByNms.length > 0
                ? `Their ${oriented ? "oriented" : "upright"} boxes overlap a better-scored neighbour by more than the IoU threshold (${iouThr.toFixed(2)}), so NMS treated them as duplicates.${oriented ? "" : " Try oriented boxes: they hug each object and stop overlapping."}`
                : m.missed.length > 0
                  ? "No candidate above the score threshold covers them well enough. Lower the score threshold."
                  : `NMS kept ${tp} correct box${tp === 1 ? "" : "es"} and deleted ${res.removed.length} extra ones.`}
            {show === "after" && fps > 0 ? ` ${fps} false alarm${fps === 1 ? "" : "s"} survive${fps === 1 ? "s" : ""}.` : ""}
          </Verdict>
          <div className="grid grid-cols-3 gap-2" data-nms-stats data-tp={tp} data-missed={m.missed.length} data-kept={res.kept.length} data-dups={dups} data-fps={fps}>
            <Stat label="Objects found" value={tp} tone="good" />
            <Stat label="Missed" value={`${m.missed.length} / ${scene.objects.length}`} tone={m.missed.length ? "bad" : "good"} data="missed" />
            <Stat label="Duplicates" value={dups} tone={dups ? "warn" : undefined} />
            <Stat label="Candidates" value={res.live.length} />
            <Stat label="Kept" value={res.kept.length} />
            <Stat label="Deleted" value={res.removed.length} />
          </div>
          <details className="group rounded-lg border border-border">
            <Tip text="Open the score and IoU sliders that decide which boxes NMS keeps.">
              <summary className="cursor-pointer list-none px-3 py-2 text-sm font-medium hover:bg-soft">
                <span className="mr-1 inline-block transition group-open:rotate-90">›</span> Thresholds
              </summary>
            </Tip>
            <div className="flex flex-col gap-3 border-t border-border p-3">
              <Tip wrap className="block" text="Boxes the detector is less sure about are dropped before NMS. Higher removes more false alarms and more real objects.">
                <Slider label="Score threshold: ignore boxes below this confidence" value={scoreThr} min={0.05} max={0.95} step={0.05} onChange={(v) => change(() => setScoreThr(v))} />
              </Tip>
              <Tip wrap className="block" text="Two boxes of the same class that overlap more than this count as one. Lower deletes more boxes; higher keeps more duplicates.">
                <Slider label="IoU threshold: delete boxes overlapping a kept one by more" value={iouThr} min={0.1} max={0.9} step={0.05} onChange={(v) => change(() => setIouThr(v))} />
              </Tip>
              <p className="text-xs text-foreground/65">A lower IoU threshold deletes more boxes, including real neighbours. A higher one keeps more duplicates.</p>
            </div>
          </details>
          <div className="rounded-lg border border-dashed border-border p-2.5">
            <p className="text-xs text-foreground/75">
              <b>Step by step:</b> NMS takes the boxes from the highest score down. Each kept box deletes the boxes of its class that overlap it too much.
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <Tip text={stepping ? "Keep the next best box and delete the boxes that overlap it too much." : "Run NMS one kept box at a time, from the highest score down."}>
              <button
                type="button"
                data-nms-next
                onClick={() => {
                  setShow("after");
                  setStep((s) => (s === null ? 1 : Math.min(res.steps.length, s + 1)));
                }}
                disabled={finished}
                className="rounded-lg bg-accent px-3 py-1.5 text-sm font-medium text-white hover:brightness-110 disabled:opacity-40"
              >
                {stepping ? "Next step" : "Start step by step"}
              </button>
              </Tip>
              {stepping && (
                <Tip text="Stop stepping and show the boxes left after all the steps.">
                  <button type="button" onClick={() => setStep(null)} className="rounded-lg border border-border bg-soft px-3 py-1.5 text-sm hover:bg-soft-strong">
                    Show the result
                  </button>
                </Tip>
              )}
              {stepping && (
                <span className="font-mono text-xs text-foreground/70" data-nms-step={step}>
                  step {step} of {res.steps.length}
                </span>
              )}
            </div>
            {current && (
              <p className="mt-1.5 text-xs text-foreground/80">
                Keep the {cands[current.kept].cls} at score {cands[current.kept].score.toFixed(2)}
                {current.removed.length ? `; it deletes ${current.removed.length} box${current.removed.length === 1 ? "" : "es"} (red dashes).` : "; it overlaps no remaining box."}
              </p>
            )}
          </div>
          <p className="text-xs text-foreground/60">
            The detections are simulated with a fixed seed, so everyone sees the same boxes. A kept box is correct when it overlaps a not-yet-found object of its class with IoU 0.5 or more.
          </p>
        </div>
      </div>
    </div>
  );
}
