"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { ChangeEvent } from "react";
import { COCO_CLASSES, classColor } from "./live/coco";
import { drawResult } from "./live/draw";
import type { Loaded, Progress } from "./live/engine";
import { copyFrame, lastLetterbox, letterbox, loadImage } from "./live/frames";
import type { Frame } from "./live/frames";
import { MODELS, MODEL_BY_ID, readModel, saveModel, subscribeModel } from "./live/models";
import type { ModelId } from "./live/models";
import { MIN_SCORE, aboveThreshold, nms, positionsFor } from "./live/postprocess";
import type { Cand } from "./live/postprocess";
import { DetectorRunner } from "./live/runner";
import { SAMPLES, SAMPLE_BY_ID } from "./live/samples";
import type { SampleId } from "./live/samples";
import { TeachingStrip } from "./live/TeachingStrip";
import { Tip } from "./Tip";

/** What a mission loads: a sample photo and the settings to start from; n changes on every load. */
export type LivePreset = { n: number; sample?: SampleId; scoreThr?: number; iouThr?: number; showRaw?: boolean };

type Source = { kind: "sample"; id: SampleId } | { kind: "upload"; name: string; seq: number } | { kind: "camera" };
/** The loaded model: the picker's entry and what the model itself reported. */
type Current = { id: ModelId; info: Loaded };
/** The last run of each model on the current photo, for the comparison line. */
type Runs = { photo: string; by: Partial<Record<ModelId, { cands: Cand[]; ms: number }>> };

const photoKey = (s: Source) => (s.kind === "sample" ? `sample:${s.id}` : s.kind === "upload" ? `upload:${s.seq}` : "camera");
const RUNTIME_MB = 14;
const fmtMs = (ms: number) => `${Math.round(ms).toLocaleString("en-US")} ms`;
type Status = "idle" | "loading" | "ready" | "error";
type Result = {
  frame: HTMLCanvasElement;
  origW: number;
  origH: number;
  /** Model-input pixels per frame pixel. */
  r: number;
  cands: Cand[];
  pre: number;
  model: number;
  post: number;
  total: number;
};
type Settings = { scoreThr: number; iouThr: number };

const DEFAULTS = { scoreThr: 0.3, iouThr: 0.45 };
const MB = (b: number) => (b / 1e6).toFixed(1);

/** Letterboxes a frame to the model's input size, runs the model and times the three parts. */
async function analyse(runner: DetectorRunner, input: number, frame: Frame, s: Settings): Promise<Result> {
  const t0 = performance.now();
  const { rgba, r } = letterbox(frame.canvas, input);
  const t1 = performance.now();
  const d = await runner.detect(rgba);
  const t2 = performance.now();
  nms(aboveThreshold(d.cands, s.scoreThr), s.iouThr);
  const t3 = performance.now();
  return { frame: frame.canvas, origW: frame.origW, origH: frame.origH, r, cands: d.cands, pre: t1 - t0 + d.pre, model: d.model, post: d.decode + (t3 - t2), total: t3 - t0 };
}

function progressText(p: Progress, what: string) {
  if (p.stage === "start") return "Starting the model";
  return p.total ? `Downloading ${what}: ${MB(p.loaded)} of ${MB(p.total)} MB` : `Downloading ${what}: ${MB(p.loaded)} MB`;
}

const btn = "rounded-lg border border-border bg-soft px-3 py-1.5 text-sm font-medium hover:bg-soft-strong disabled:cursor-not-allowed disabled:opacity-50";
const btnMain = "rounded-lg border border-accent bg-accent px-3.5 py-1.5 text-sm font-semibold text-white shadow-md shadow-accent/30 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50";

/**
 * The Live detector of the playground: a YOLOX model (Megvii, Apache 2.0; nano, tiny or s) runs in the browser with
 * ONNX Runtime Web on a sample photo, an uploaded photo or the camera, and shows each step from the photo to the boxes.
 */
export function LiveDetector({ preset }: { preset?: LivePreset | null } = {}) {
  const [status, setStatus] = useState<Status>("idle");
  const [progress, setProgress] = useState("");
  const picked = useSyncExternalStore(subscribeModel, readModel, () => "nano" as ModelId);
  const [current, setCurrent] = useState<Current | null>(null);
  const [runs, setRuns] = useState<Runs>({ photo: "", by: {} });
  const [error, setError] = useState<string | null>(null);
  const [source, setSource] = useState<Source>({ kind: "sample", id: preset?.sample ?? "street-bus" });
  const [scoreThr, setScoreThr] = useState(preset?.scoreThr ?? DEFAULTS.scoreThr);
  const [iouThr, setIouThr] = useState(preset?.iouThr ?? DEFAULTS.iouThr);
  const [showRaw, setShowRaw] = useState(preset?.showRaw ?? false);
  const [hidden, setHidden] = useState<number[]>([]);
  const [result, setResult] = useState<Result | null>(null);
  const [camOn, setCamOn] = useState(false);
  const [fps, setFps] = useState<number | null>(null);
  const [where, setWhere] = useState<"worker" | "page">("worker");

  const runnerRef = useRef<DetectorRunner | null>(null);
  const uploadRef = useRef<Frame | null>(null);
  const camRef = useRef<{ stream: MediaStream; frames: HTMLCanvasElement[]; turn: number; times: number[] } | null>(null);
  const settingsRef = useRef<Settings>(DEFAULTS);
  const videoRef = useRef<HTMLVideoElement>(null);
  const outRef = useRef<HTMLCanvasElement>(null);
  const previewRef = useRef<HTMLCanvasElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const sectionRef = useRef<HTMLElement>(null);

  // apply a new preset while rendering (React's pattern for state that follows a prop)
  const [seen, setSeen] = useState<number | undefined>(preset?.n);
  if (preset && preset.n !== seen) {
    setSeen(preset.n);
    setScoreThr(preset.scoreThr ?? DEFAULTS.scoreThr);
    setIouThr(preset.iouThr ?? DEFAULTS.iouThr);
    setShowRaw(preset.showRaw ?? false);
    setHidden([]);
    setCamOn(false);
    setSource({ kind: "sample", id: preset.sample ?? "street-bus" });
  }

  useEffect(() => {
    settingsRef.current = { scoreThr, iouThr };
  }, [scoreThr, iouThr]);

  // run the model on a photo when it is picked, or when a model becomes ready
  useEffect(() => {
    const runner = runnerRef.current;
    if (status !== "ready" || !runner || !current || source.kind === "camera") return;
    let cancelled = false;
    (async () => {
      let frame: Frame | null = null;
      if (source.kind === "sample") {
        const img = await loadImage(SAMPLE_BY_ID[source.id].src);
        if (cancelled) return;
        frame = copyFrame(img, img.naturalWidth, img.naturalHeight);
      } else {
        frame = uploadRef.current;
      }
      if (!frame || cancelled) return;
      const res = await analyse(runner, current.info.input, frame, settingsRef.current);
      if (cancelled) return;
      setResult(res);
      setError(null);
      // remember this model's run on this photo, for the comparison line
      const photo = photoKey(source);
      const run = { cands: res.cands, ms: res.total };
      setRuns((r) => (r.photo === photo ? { photo, by: { ...r.by, [current.id]: run } } : { photo, by: { [current.id]: run } }));
    })().catch((e: unknown) => {
      if (!cancelled) setError(e instanceof Error ? e.message : String(e));
    });
    return () => {
      cancelled = true;
    };
  }, [status, source, current]);

  // the camera is released as soon as another source is picked, and when the component goes away
  useEffect(() => {
    if (source.kind === "camera" && camOn) return;
    const cam = camRef.current;
    camRef.current = null;
    cam?.stream.getTracks().forEach((t) => t.stop());
  }, [source, camOn]);

  useEffect(
    () => () => {
      camRef.current?.stream.getTracks().forEach((t) => t.stop());
      camRef.current = null;
      runnerRef.current?.stop();
      runnerRef.current = null;
    },
    [],
  );

  // stop the camera when the browser tab is hidden
  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === "hidden" && camRef.current) setCamOn(false);
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  const above = result ? aboveThreshold(result.cands, scoreThr) : [];
  const keptAll = nms(above, iouThr);
  const kept = keptAll.filter((c) => !hidden.includes(c.cls));
  const raw = above.filter((c) => !hidden.includes(c.cls));
  const classes = [...new Set(above.map((c) => c.cls))].sort((a, b) => a - b);

  // draw the picture and the boxes, and the small copy of what the model saw
  useEffect(() => {
    const out = outRef.current;
    if (!result || !out) return;
    drawResult(out, result.frame, kept, showRaw ? raw : null, 1 / result.r);
    const box = lastLetterbox();
    const pv = previewRef.current?.getContext("2d");
    if (box && pv) pv.drawImage(box, 0, 0);
  });

  /** Loads a model; when another model is loaded, the worker frees it first. */
  const load = async (id: ModelId) => {
    const m = MODEL_BY_ID[id];
    const what = current ? m.name : `${m.name} and the runtime`;
    setStatus("loading");
    setError(null);
    setCamOn(false);
    setFps(null);
    setProgress(`Downloading ${what}`);
    const runner = (runnerRef.current ??= new DetectorRunner());
    try {
      const info = await runner.load(m.url, m.input, (p) => setProgress(progressText(p, what)));
      setCurrent({ id, info });
      setWhere(runner.where);
      setStatus("ready");
    } catch (e) {
      // back to the empty picture, where the Load button can try again
      setCurrent(null);
      setResult(null);
      setStatus("error");
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  /** Picking a model saves the choice; once a model is loaded, the new one loads at once. */
  const pickModel = (id: ModelId) => {
    saveModel(id);
    if (status === "ready" && current?.id !== id) void load(id);
  };

  const pickSample = (id: SampleId) => {
    setCamOn(false);
    setFps(null);
    setSource({ kind: "sample", id });
  };

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const url = URL.createObjectURL(file);
    try {
      const img = await loadImage(url);
      uploadRef.current = copyFrame(img, img.naturalWidth, img.naturalHeight);
      setCamOn(false);
      setFps(null);
      setSource({ kind: "upload", name: file.name, seq: Date.now() });
    } catch {
      setError("This file could not be opened as a picture. Try a JPEG or PNG photo.");
    } finally {
      URL.revokeObjectURL(url);
    }
  };

  const startCamera = async () => {
    const runner = runnerRef.current;
    const video = videoRef.current;
    if (!runner || !video || !current) return;
    const input = current.info.input;
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("This browser cannot open a camera here. Camera access needs a secure (https) page.");
      return;
    }
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment", width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
    } catch (e) {
      setError(e instanceof Error && e.name === "NotAllowedError" ? "The camera was not allowed. You can allow it in the address bar and try again." : `No camera could be opened${e instanceof Error && e.message ? ` (${e.message})` : ""}.`);
      return;
    }
    video.srcObject = stream;
    // not awaited: the loop below waits until the video has a size
    video.play().catch(() => undefined);
    const cam = { stream, frames: [document.createElement("canvas"), document.createElement("canvas")], turn: 0, times: [] as number[] };
    camRef.current = cam;
    // the camera can end by itself (unplugged, or taken by another app)
    stream.getVideoTracks()[0]?.addEventListener("ended", () => {
      if (camRef.current !== cam) return;
      setCamOn(false);
      setError("The camera stopped. Press Use the camera to start it again.");
    });
    setError(null);
    setFps(null);
    setSource({ kind: "camera" });
    setCamOn(true);

    // one frame in flight: the next frame is taken only after the model has answered
    const tick = async () => {
      if (camRef.current !== cam) return;
      // the Playground tab was switched: the panel is hidden, so stop
      const panel = sectionRef.current;
      if (panel && panel.getClientRects().length === 0) {
        setCamOn(false);
        return;
      }
      if (video.videoWidth > 0) {
        const frame = copyFrame(video, video.videoWidth, video.videoHeight, cam.frames[cam.turn]);
        cam.turn = 1 - cam.turn;
        try {
          const res = await analyse(runner, input, frame, settingsRef.current);
          if (camRef.current !== cam) return;
          const now = performance.now();
          cam.times = [...cam.times.filter((t) => now - t < 2000), now];
          if (cam.times.length > 1) setFps(((cam.times.length - 1) * 1000) / (now - cam.times[0]));
          setResult(res);
        } catch (e) {
          if (camRef.current === cam) setError(e instanceof Error ? e.message : String(e));
          return;
        }
      }
      requestAnimationFrame(() => void tick());
    };
    requestAnimationFrame(() => void tick());
  };

  const stopCamera = () => setCamOn(false);

  const toggleClass = (cls: number) => setHidden((h) => (h.includes(cls) ? h.filter((c) => c !== cls) : [...h, cls]));
  const ready = status === "ready";
  const sample = source.kind === "sample" ? SAMPLE_BY_ID[source.id] : null;
  const toPhoto = result ? result.origW / result.frame.width / result.r : 1;
  const loaded = current?.info ?? null;
  const choice = MODEL_BY_ID[picked];
  // what the strip and the credits describe: the loaded model, or the picked one before loading
  const shown = current ? MODEL_BY_ID[current.id] : choice;
  const input = loaded?.input ?? shown.input;
  const positions = loaded?.positions ?? positionsFor(input);
  const slowCamera = current && current.id !== "nano";
  // the comparison line: the last run of each model on this photo, with the current thresholds
  const photo = photoKey(source);
  const compared = runs.photo === photo && source.kind !== "camera" ? MODELS.filter((m) => runs.by[m.id]) : [];
  // inside the empty picture until a result shows, then under the picture
  const progressLine = (
    <p className="max-w-md text-xs text-foreground/70" aria-live="polite" data-live-progress>
      {status === "idle" && `About ${Math.round(choice.mb + RUNTIME_MB)} MB the first time (the ${choice.mb} MB model and a ${RUNTIME_MB} MB runtime), nothing before you press. Your browser keeps them.`}
      {status === "loading" && progress}
      {status === "ready" && loaded && current && (
        <span data-live-ready data-input={loaded.input} data-positions={loaded.positions} data-model={current.id}>
          {MODEL_BY_ID[current.id].name} ready in {(loaded.ms / 1000).toFixed(1)} s ({MB(loaded.bytes)} MB). Input &quot;{loaded.inputName}&quot; {loaded.inputShape.join(" × ")}, output &quot;
          {loaded.outputName}&quot; {loaded.outputShape.join(" × ")}: {loaded.positions.toLocaleString("en-US")} predictions.
        </span>
      )}
    </p>
  );
  const modelPicker = (
    <fieldset className="flex w-full min-w-0 flex-col gap-1" data-live-models>
      <legend className="mb-1 text-xs font-semibold text-foreground/70">Model</legend>
      <div className="grid gap-1.5 sm:grid-cols-3">
        {MODELS.map((m) => {
          const on = picked === m.id;
          return (
            <Tip key={m.id} wrap className="flex min-w-0" text={`${m.name}: ${m.speed}. Loading it downloads ${m.mb} MB${current && current.id !== m.id ? " and frees the model in use" : ""}.`}>
              <label
                className={`flex w-full cursor-pointer flex-col rounded-lg border px-2.5 py-1.5 text-left text-xs transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent ${
                  on ? "border-accent bg-accent/15" : "border-border bg-soft hover:bg-soft-strong"
                } ${status === "loading" ? "cursor-wait opacity-60" : ""}`}
              >
                <input type="radio" name="live-model" value={m.id} checked={on} disabled={status === "loading"} onChange={() => pickModel(m.id)} className="sr-only" data-live-model={m.id} />
                <span className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-semibold">{m.name}</span>
                  <span className="font-mono text-foreground/70">{m.mb} MB</span>
                </span>
                <span className="text-foreground/75">
                  {m.input} px input, COCO mAP {m.map}
                </span>
                <span className="text-foreground/60">{m.speed}</span>
              </label>
            </Tip>
          );
        })}
      </div>
    </fieldset>
  );

  return (
    <section ref={sectionRef} data-demo="live-detector" aria-label="Live detector" className="not-prose min-w-0 rounded-2xl border border-border bg-panel/80 shadow-xl shadow-black/20" data-live-status={status}>
      <div className="flex flex-col gap-1.5 border-b border-border px-3 py-2 sm:px-4">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <div role="group" aria-label="Picture" className="flex flex-wrap items-center gap-1.5">
            {SAMPLES.map((s) => (
              <Tip key={s.id} text={`Run the detector on a sample photo: ${s.alt.charAt(0).toLowerCase()}${s.alt.slice(1)}.`}>
                <button
                  type="button"
                  aria-pressed={source.kind === "sample" && source.id === s.id}
                  onClick={() => pickSample(s.id)}
                  data-live-sample={s.id}
                  className={`rounded-md border px-2 py-0.5 text-sm transition ${source.kind === "sample" && source.id === s.id ? "border-accent bg-accent/15 font-semibold" : "border-border bg-soft hover:bg-soft-strong"}`}
                >
                  {s.label}
                </button>
              </Tip>
            ))}
            <Tip text="Pick a picture from your device. It is read in the browser and never uploaded to a server.">
              <button type="button" className={btn} onClick={() => fileRef.current?.click()} data-live-upload>
                Upload a photo
              </button>
            </Tip>
            <input ref={fileRef} type="file" accept="image/*" className="sr-only" tabIndex={-1} aria-label="Upload a photo" onChange={(e) => void onFile(e)} data-live-file />
            {camOn ? (
              <Tip text="Turn the camera off and release it.">
                <button type="button" className={btn} onClick={stopCamera} data-live-camera="stop">
                  Stop the camera
                </button>
              </Tip>
            ) : (
              <Tip wrap text={ready ? "Detect objects in your camera's picture, frame after frame. The video stays on your device." : "Load the detector first, then the camera can run it frame after frame."}>
                <button type="button" className={btn} onClick={() => void startCamera()} disabled={!ready} data-live-camera="start">
                  Use the camera
                </button>
              </Tip>
            )}
          </div>
          <p className="ml-auto text-xs text-foreground/75" data-live-private>
            <b>Private:</b> the model runs on your device; your pictures stay in your browser.
          </p>
        </div>
        {modelPicker}
        {slowCamera && (
          <p className="text-xs text-foreground/70" data-live-slow-camera>
            With {MODEL_BY_ID[current.id].name}, the camera gives few frames per second{current.id === "s" ? ", often less than one" : ""}. Pick YOLOX-nano for a smooth camera.
          </p>
        )}
        {error && (
          <p role="alert" className="rounded-lg border border-red-400/50 bg-red-400/10 px-3 py-1.5 text-sm text-foreground">
            {error}
          </p>
        )}
      </div>

      <div className="grid gap-3 p-3 sm:p-4 lg:grid-cols-5">
        <div className="min-w-0 lg:col-span-3">
          <div className="overflow-hidden rounded-xl border border-border bg-inset">
            <canvas ref={outRef} className={`block h-auto max-h-[70vh] w-full object-contain ${result ? "" : "hidden"}`} role="img" aria-label={`The picture with ${kept.length} detected objects`} data-live-canvas />
            {!result && (
              <div className="flex aspect-[16/9] flex-col items-center justify-start gap-2 p-4 text-center text-sm text-foreground/75" data-live-placeholder>
                <svg viewBox="0 0 120 72" className="h-14 w-auto shrink-0 text-foreground/40" aria-hidden>
                  <rect x="2" y="2" width="116" height="68" rx="6" fill="none" stroke="currentColor" strokeWidth="2" />
                  <rect x="18" y="22" width="34" height="38" rx="2" fill="none" stroke="var(--accent-2)" strokeWidth="2.5" />
                  <rect x="62" y="14" width="42" height="28" rx="2" fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeDasharray="5 4" />
                </svg>
                <span>{ready ? "Running the model" : source.kind === "upload" ? "Your photo is ready. Load the detector to run the model on it." : "Load the detector, then pick a photo or start the camera."}</span>
                {status !== "ready" && (
                  <Tip text={`Downloads ${choice.name} and the runtime once, then runs it on the photo. Nothing is sent anywhere.`}>
                    <button type="button" className={btnMain} onClick={() => void load(picked)} disabled={status === "loading"} data-live-load>
                      {status === "error" ? "Try again" : current ? `Load ${choice.name}` : "Load the detector"}
                    </button>
                  </Tip>
                )}
                {progressLine}
              </div>
            )}
          </div>
          <video ref={videoRef} className="hidden" muted playsInline aria-hidden />
          <p className="mt-1.5 text-xs text-foreground/60" data-live-credit>
            {sample ? (
              <>
                Photo: {sample.author},{" "}
                <a href={sample.page} className="text-accent-2 underline-offset-2 hover:underline" target="_blank" rel="noreferrer">
                  {sample.licence}, Wikimedia Commons
                </a>
                .
              </>
            ) : source.kind === "upload" ? (
              <>Your photo: {source.name}. It stays in this browser.</>
            ) : (
              <>Your camera. The picture stays in this browser.</>
            )}
          </p>
          {result && <div className="mt-1">{progressLine}</div>}

          {result && (
            <dl className="mt-2 grid grid-cols-2 gap-1.5 text-xs sm:grid-cols-4" data-live-timing>
              {(
                [
                  ["Preprocess", result.pre, "pre"],
                  ["Model", result.model, "model"],
                  ["Postprocess", result.post, "post"],
                  ["Total", result.total, "total"],
                ] as const
              ).map(([label, ms, key]) => (
                <div key={key} className="rounded-lg border border-border bg-soft px-2.5 py-1.5">
                  <dt className="text-foreground/65">{label}</dt>
                  <dd className="font-mono text-sm font-semibold" data-ms={key}>
                    {ms.toFixed(ms < 10 ? 1 : 0)} ms
                  </dd>
                </div>
              ))}
            </dl>
          )}
          {result && (
            <p className="mt-1.5 text-xs text-foreground/60">
              {camOn && fps !== null && (
                <b className="text-foreground" data-live-fps={fps.toFixed(1)}>
                  {fps.toFixed(1)} frames per second.{" "}
                </b>
              )}
              Preprocess: resize, pad and reorder the pixels. Model: {shown.name} on one CPU thread{where === "worker" ? ", in a background worker so the page stays responsive" : ""}. Postprocess: decode
              the boxes, keep the scores above the threshold, NMS.
            </p>
          )}
          {compared.length > 0 && (
            <p className="mt-1.5 rounded-lg border border-border bg-soft px-2.5 py-1.5 text-xs" data-live-compare>
              <span className="font-semibold">Same photo, </span>
              {compared.map((m, i) => {
                const run = runs.by[m.id]!;
                const n = nms(aboveThreshold(run.cands, scoreThr), iouThr).length;
                return (
                  <span key={m.id} data-compare={m.id} data-count={n} data-ms={Math.round(run.ms)}>
                    {i > 0 && "; "}
                    {m.name.replace("YOLOX-", "")}: {n} {n === 1 ? "object" : "objects"} in {fmtMs(run.ms)}
                  </span>
                );
              })}
              .{compared.length === 1 && <span className="text-foreground/65"> Pick another model above to compare.</span>}
            </p>
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-3 lg:col-span-2">
          <label className="flex flex-col gap-1 text-sm">
            <span className="flex justify-between gap-2">
              <span>Score threshold</span>
              <span className="font-mono">{scoreThr.toFixed(2)}</span>
            </span>
            <Tip text="Hide boxes the model is less sure about. Higher keeps only confident boxes; lower shows more objects and more mistakes.">
              <input type="range" min={MIN_SCORE} max={0.95} step={0.05} value={scoreThr} onChange={(e) => setScoreThr(Number(e.target.value))} data-live-score />
            </Tip>
            <span className="text-xs text-foreground/60">Lower finds more objects, and more mistakes.</span>
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="flex justify-between gap-2">
              <span>NMS IoU threshold</span>
              <span className="font-mono">{iouThr.toFixed(2)}</span>
            </span>
            <Tip text="When two boxes of the same class overlap more than this, NMS keeps only the better one. Lower removes more boxes; higher lets duplicates back in.">
              <input type="range" min={0.1} max={0.95} step={0.05} value={iouThr} onChange={(e) => setIouThr(Number(e.target.value))} data-live-iou />
            </Tip>
            <span className="text-xs text-foreground/60">Two boxes of the same class that overlap more than this count as one object.</span>
          </label>
          <label className="flex items-center gap-2 text-sm">
            <Tip text="Draw every box above the score threshold as a dashed outline, so you can see what NMS removes.">
              <input type="checkbox" checked={showRaw} onChange={(e) => setShowRaw(e.target.checked)} data-live-raw />
            </Tip>
            Show the raw boxes before NMS (dashed)
          </label>

          {result && (
            <p className="rounded-lg border border-border bg-soft px-3 py-2 text-sm" data-live-counts data-above={above.length} data-kept={keptAll.length}>
              <b>{above.length}</b> boxes reach the score threshold; <b>{keptAll.length}</b> remain after NMS.
            </p>
          )}

          {classes.length > 0 && (
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold tracking-wider text-foreground/60 uppercase">Classes</span>
                {hidden.length > 0 && (
                  <Tip text="Bring back the boxes of every hidden class.">
                    <button type="button" className="text-xs text-accent-2 underline-offset-2 hover:underline" onClick={() => setHidden([])}>
                      Show all
                    </button>
                  </Tip>
                )}
              </div>
              <div role="group" aria-label="Show or hide a class" className="mt-1 flex flex-wrap gap-1.5">
                {classes.map((cls) => {
                  const on = !hidden.includes(cls);
                  return (
                    <Tip key={cls} text={`${on ? "Hide" : "Show"} the ${COCO_CLASSES[cls]} boxes on the picture and in the list. The number is how many remain after NMS.`}>
                      <button
                        type="button"
                        aria-pressed={on}
                        onClick={() => toggleClass(cls)}
                        data-live-class={COCO_CLASSES[cls]}
                        className={`flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs transition ${on ? "border-border bg-soft-strong" : "border-border bg-transparent text-foreground/50 line-through"}`}
                      >
                        <span className="h-2.5 w-2.5 rounded-full" style={{ background: classColor(cls) }} aria-hidden />
                        {COCO_CLASSES[cls]} {keptAll.filter((c) => c.cls === cls).length}
                      </button>
                    </Tip>
                  );
                })}
              </div>
            </div>
          )}

          {result && (
            <div className="max-h-72 overflow-auto rounded-lg border border-border">
              <table className="w-full text-left text-xs" data-live-list>
                <caption className="sr-only">Detected objects</caption>
                <thead className="sticky top-0 bg-panel">
                  <tr className="text-foreground/65">
                    <th className="px-2 py-1 font-semibold">Class</th>
                    <th className="px-2 py-1 font-semibold">Score</th>
                    <th className="px-2 py-1 font-semibold">Box x1, y1, x2, y2 (px)</th>
                  </tr>
                </thead>
                <tbody>
                  {kept.length === 0 && (
                    <tr>
                      <td colSpan={3} className="px-2 py-2 text-foreground/60">
                        No object reaches the score threshold.
                      </td>
                    </tr>
                  )}
                  {kept.map((c, i) => {
                    const k = toPhoto;
                    const box = [Math.max(0, c.x1 * k), Math.max(0, c.y1 * k), Math.min(result.origW, c.x2 * k), Math.min(result.origH, c.y2 * k)].map((v) => Math.round(v));
                    return (
                      <tr key={i} className="border-t border-border" data-det={COCO_CLASSES[c.cls]} data-score={c.score.toFixed(3)}>
                        <td className="px-2 py-1">
                          <span className="mr-1.5 inline-block h-2 w-2 rounded-full" style={{ background: classColor(c.cls) }} aria-hidden />
                          {COCO_CLASSES[c.cls]}
                        </td>
                        <td className="px-2 py-1 font-mono">{c.score.toFixed(2)}</td>
                        <td className="px-2 py-1 font-mono whitespace-nowrap">{box.join(", ")}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <div className="px-3 pb-3 sm:px-4 sm:pb-4">
        <TeachingStrip
          previewRef={previewRef}
          nums={
            result
              ? {
                  w: result.origW,
                  h: result.origH,
                  rw: Math.floor(result.frame.width * result.r),
                  rh: Math.floor(result.frame.height * result.r),
                  modelMs: result.model,
                  above: above.length,
                  kept: keptAll.length,
                  scoreThr,
                  iouThr,
                }
              : null
          }
          model={{ name: shown.name, weights: shown.weights, input, positions }}
        />
      </div>
      <p className="border-t border-border px-3 py-2 text-xs text-foreground/70 sm:px-4" data-live-licence>
        Models: YOLOX-nano, YOLOX-tiny and YOLOX-s by Megvii, trained on COCO, Apache 2.0 licence (one LICENSE file for all three). In use: {shown.name}, {input} × {input} input. Runtime: ONNX Runtime
        Web (MIT licence), on the CPU with WebAssembly. All are served by this site.
      </p>
    </section>
  );
}
