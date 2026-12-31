"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { loadImage } from "../live/frames";
import { SIDE, extract, loadFeatures } from "./features";
import type { Features } from "./features";
import { findMap, grade, heat, newHead, place, predict, standardise, step } from "./head";
import type { Head, Map2 } from "./head";
import { SETS, SET_BY_ID, drawPicture } from "./sets";
import type { SetId, Where } from "./sets";
import { Curves, PictureMap, PythonCode } from "./parts";
import type { Curve, Dot } from "./parts";

/** What an example loads; n changes on every load. */
export type TeachPreset = { n: number; set: SetId; per?: number; places?: number; rate?: number };

type Cls = { id: number; name: string };
type Item = { id: number; cls: number; url: string; vec: Float32Array };
type Trained = { head: Head; map: Map2; dots: Dot[]; names: string[]; train: number; held: number };
type Seen = { canvas: HTMLCanvasElement; f: Features; probs: number[]; truth: number | null };
type Status = "idle" | "loading" | "ready" | "error";

export const COLORS = ["#7c5cff", "#22d3ee", "#f472b6", "#fbbf24", "#34d399"];
const RATES = [0.0005, 0.002, 0.005, 0.02, 0.05, 0.2, 1];
const ROUNDS = [20, 60, 150, 400];
const MAX_CLASSES = 5;
const MAX_PER_CLASS = 80;
const btn = "rounded-lg border border-border bg-soft px-3 py-1.5 text-sm font-medium hover:bg-soft-strong disabled:cursor-not-allowed disabled:opacity-50";
const btnMain = "rounded-lg border border-accent bg-accent px-3.5 py-1.5 text-sm font-semibold text-white shadow-md shadow-accent/30 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50";
const percent = (v: number) => `${Math.round(v * 100)} %`;
const frame = () => new Promise<number>((r) => requestAnimationFrame(r));

/** The middle square of a photo or video frame, at the size the network takes. */
function square(src: CanvasImageSource, w: number, h: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = c.height = SIDE;
  const s = Math.min(w, h);
  c.getContext("2d", { willReadFrequently: true })?.drawImage(src, (w - s) / 2, (h - s) / 2, s, s, 0, 0, SIDE, SIDE);
  return c;
}
function thumb(c: HTMLCanvasElement) {
  const t = document.createElement("canvas");
  t.width = t.height = 64;
  t.getContext("2d")?.drawImage(c, 0, 0, 64, 64);
  return t.toDataURL("image/jpeg", 0.8);
}
/** Which pictures are kept back for checking: the last quarter of each class, from 4 pictures on. */
const isHeld = (i: number, n: number) => n >= 4 && i >= n - Math.max(1, Math.floor(n / 4));

/** "Train your own": collect pictures, train a small layer on top of a frozen network, and test it, all in the browser. */
export function TeachLab({ preset }: { preset?: TeachPreset | null } = {}) {
  const [status, setStatus] = useState<Status>("idle");
  const [progress, setProgress] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [set, setSet] = useState<SetId | "own" | null>(null);
  const [per, setPer] = useState(12);
  const [places, setPlaces] = useState(1);
  const [classes, setClasses] = useState<Cls[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [drawing, setDrawing] = useState(false);
  const [rate, setRate] = useState(3);
  const [rounds, setRounds] = useState(2);
  const [curve, setCurve] = useState<Curve | null>(null);
  const [training, setTraining] = useState(false);
  const [trained, setTrained] = useState<Trained | null>(null);
  const [where, setWhere] = useState<Where>("usual");
  const [turn, setTurn] = useState(0);
  const [seen, setSeen] = useState<Seen | null>(null);
  const [showHeat, setShowHeat] = useState(true);
  const [exam, setExam] = useState<{ usual: number; fresh: number } | "running" | null>(null);
  const [camOn, setCamOn] = useState(false);
  const [recording, setRecording] = useState<number | null>(null);

  const rootRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const outRef = useRef<HTMLCanvasElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const fileFor = useRef<number | "test">("test");
  const camRef = useRef<MediaStream | null>(null);
  const recRef = useRef<number | null>(null);
  const headRef = useRef<Trained | null>(null);
  const nextId = useRef(1);
  /** Raised to cancel the picture drawing, training or exam that is running. */
  const job = useRef(0);

  useEffect(() => {
    headRef.current = trained;
  }, [trained]);

  const forget = useCallback(() => {
    job.current++;
    setTrained(null);
    setCurve(null);
    setTraining(false);
    setSeen(null);
    setExam(null);
  }, []);

  const ensureModel = useCallback(async () => {
    setStatus((s) => (s === "ready" ? s : "loading"));
    await loadFeatures((a, b) => setProgress(b ? `Downloading ${(a / 1e6).toFixed(1)} of ${(b / 1e6).toFixed(1)} MB` : `Downloading ${(a / 1e6).toFixed(1)} MB`));
    setStatus("ready");
  }, []);

  // ---------- training ----------
  const train = useCallback(async (cls: Cls[], all: Item[], lr: number, epochs: number, source: SetId | "own", backs: number) => {
    const mine = ++job.current;
    const used = cls.filter((c) => all.some((i) => i.cls === c.id));
    const idx = new Map(used.map((c, i) => [c.id, i]));
    const tr: Item[] = [];
    const va: Item[] = [];
    for (const c of used) {
      const list = all.filter((i) => i.cls === c.id);
      list.forEach((it, i) => (isHeld(i, list.length) ? va : tr).push(it));
    }
    const y = tr.map((i) => idx.get(i.cls)!);
    const yv = va.map((i) => idx.get(i.cls)!);
    const head = newHead(tr.map((i) => ({ vec: i.vec, cls: 0 })), used.length);
    const X = tr.map((i) => standardise(head, i.vec));
    const Xv = va.map((i) => standardise(head, i.vec));
    setTraining(true);
    setTrained(null);
    setSeen(null);
    setExam(null);
    const first = grade(head, X, y);
    const c: Curve = { rounds: epochs, at: [0], train: [first.loss], held: Xv.length ? [grade(head, Xv, yv).loss] : [], trainAcc: first.acc, heldAcc: null };
    const perFrame = Math.max(1, Math.round(epochs / 60));
    for (let t = 1; t <= epochs; t++) {
      step(head, X, y, lr);
      if (t % perFrame && t !== epochs) continue;
      const a = grade(head, X, y);
      c.at.push(t);
      c.train.push(a.loss);
      c.trainAcc = a.acc;
      if (Xv.length) {
        const b = grade(head, Xv, yv);
        c.held.push(b.loss);
        c.heldAcc = b.acc;
      }
      setCurve({ ...c, at: [...c.at], train: [...c.train], held: [...c.held] });
      await frame();
      if (job.current !== mine) return;
    }
    const map = findMap(X);
    const dots = [...tr.map((it, i) => ({ xy: place(map, X[i]), cls: y[i], held: false, id: it.id })), ...va.map((it, i) => ({ xy: place(map, Xv[i]), cls: yv[i], held: true, id: it.id }))];
    const result: Trained = { head, map, dots, names: used.map((u) => u.name), train: tr.length, held: va.length };
    setTraining(false);
    setTrained(result);
    if (source !== "own") {
      const pic = await drawPicture(SET_BY_ID[source], 0, 1001, backs, "usual");
      const f = await extract(pic);
      if (job.current !== mine) return;
      setWhere("usual");
      setTurn(0);
      setSeen({ canvas: pic, f, probs: predict(head, f.vec), truth: 0 });
    }
  }, []);

  // ---------- ready-made pictures ----------
  const openSet = useCallback(
    async (id: SetId, n: number, backs: number, thenTrain: { rate: number; rounds: number } | null) => {
      forget();
      setError(null);
      setCamOn(false);
      setSet(id);
      setItems([]);
      const mine = job.current;
      const s = SET_BY_ID[id];
      const cls = s.classes.map((c, i) => ({ id: -1 - i, name: c.name }));
      setClasses(cls);
      setDrawing(true);
      try {
        await ensureModel();
        const list: Item[] = [];
        for (let i = 0; i < n; i++) {
          for (let c = 0; c < cls.length; c++) {
            const pic = await drawPicture(s, c, i + 1, backs, "usual");
            const f = await extract(pic);
            if (job.current !== mine) return;
            list.push({ id: nextId.current++, cls: cls[c].id, url: thumb(pic), vec: f.vec });
          }
          setItems([...list]);
          await frame();
        }
        if (job.current !== mine) return;
        setDrawing(false);
        if (thenTrain) await train(cls, list, RATES[thenTrain.rate], ROUNDS[thenTrain.rounds], id, backs);
      } catch (e) {
        if (job.current !== mine) return;
        setDrawing(false);
        setStatus("error");
        setError(e instanceof Error ? e.message : String(e));
      }
    },
    [ensureModel, forget, train],
  );

  // an example from the lab header
  const presetN = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (!preset || presetN.current === preset.n) return;
    presetN.current = preset.n;
    const n = preset.per ?? 12;
    const b = preset.places ?? 1;
    const r = preset.rate ?? 3;
    // after this render, so the settings and the pictures change together
    queueMicrotask(() => {
      setPer(n);
      setPlaces(b);
      setRate(r);
      setRounds(2);
      void openSet(preset.set, n, b, { rate: r, rounds: 2 });
    });
  }, [preset, openSet]);

  // ---------- own pictures ----------
  const openOwn = async () => {
    forget();
    setError(null);
    setSet("own");
    setItems([]);
    setClasses([
      { id: nextId.current++, name: "Object 1" },
      { id: nextId.current++, name: "Object 2" },
      { id: nextId.current++, name: "Nothing" },
    ]);
    try {
      await ensureModel();
    } catch (e) {
      setStatus("error");
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const add = useCallback((cls: number, canvas: HTMLCanvasElement, f: Features) => {
    const it = { id: nextId.current++, cls, url: thumb(canvas), vec: f.vec };
    setItems((all) => (all.filter((i) => i.cls === cls).length >= MAX_PER_CLASS ? all : [...all, it]));
  }, []);

  const show = useCallback((canvas: HTMLCanvasElement, f: Features, truth: number | null) => {
    const t = headRef.current;
    if (t) setSeen({ canvas, f, probs: predict(t.head, f.vec), truth });
  }, []);

  const onFiles = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = [...(e.target.files ?? [])].slice(0, MAX_PER_CLASS);
    e.target.value = "";
    const to = fileFor.current;
    if (to !== "test") forget();
    for (const file of files) {
      const url = URL.createObjectURL(file);
      try {
        const img = await loadImage(url);
        const c = square(img, img.naturalWidth, img.naturalHeight);
        const f = await extract(c);
        if (to === "test") show(c, f, null);
        else add(to, c, f);
      } catch {
        setError(`${file.name} could not be opened as a picture. Try JPEG or PNG photos.`);
      } finally {
        URL.revokeObjectURL(url);
      }
    }
  };
  const chooseFiles = (to: number | "test") => {
    fileFor.current = to;
    if (fileRef.current) {
      fileRef.current.multiple = to !== "test";
      fileRef.current.click();
    }
  };

  // ---------- camera ----------
  const startCamera = async () => {
    const video = videoRef.current;
    if (!video) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("This browser cannot open a camera here. Camera access needs a secure (https) page.");
      return;
    }
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment", width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
    } catch (e) {
      setError(e instanceof Error && e.name === "NotAllowedError" ? "The camera was not allowed. You can allow it in the address bar and try again, or upload photos." : "No camera could be opened. You can upload photos instead.");
      return;
    }
    setError(null);
    camRef.current = stream;
    video.srcObject = stream;
    video.play().catch(() => undefined);
    stream.getVideoTracks()[0]?.addEventListener("ended", () => camRef.current === stream && setCamOn(false));
    setCamOn(true);
    let lastShot = 0;
    const tick = async () => {
      if (camRef.current !== stream) return;
      // the lab was switched: the panel is hidden, so release the camera
      if (rootRef.current && rootRef.current.getClientRects().length === 0) {
        setCamOn(false);
        return;
      }
      const to = recRef.current;
      const now = performance.now();
      if (video.videoWidth > 0 && (to !== null ? now - lastShot > 160 : headRef.current)) {
        const c = square(video, video.videoWidth, video.videoHeight);
        try {
          const f = await extract(c);
          if (camRef.current !== stream) return;
          if (to !== null) {
            lastShot = now;
            add(to, c, f);
          } else show(c, f, null);
        } catch (e) {
          setError(e instanceof Error ? e.message : String(e));
          return;
        }
      }
      requestAnimationFrame(() => void tick());
    };
    requestAnimationFrame(() => void tick());
  };

  useEffect(() => {
    if (camOn) return;
    camRef.current?.getTracks().forEach((t) => t.stop());
    camRef.current = null;
    recRef.current = null;
  }, [camOn]);
  useEffect(() => {
    const jobs = job;
    const onVis = () => document.visibilityState === "hidden" && setCamOn(false);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      jobs.current++;
      camRef.current?.getTracks().forEach((t) => t.stop());
      camRef.current = null;
    };
  }, []);

  const record = (cls: number | null) => {
    if (cls !== null && !camOn) return;
    if (cls !== null) forget();
    recRef.current = cls;
    setRecording(cls);
  };

  // ---------- testing ----------
  const showTest = async (w: Where, t: number) => {
    if (!trained || !set || set === "own") return;
    setWhere(w);
    setTurn(t);
    const s = SET_BY_ID[set];
    const cls = t % s.classes.length;
    const pic = await drawPicture(s, cls, 1001 + t, places, w);
    show(pic, await extract(pic), cls);
  };
  const runExam = async () => {
    if (!trained || !set || set === "own") return;
    const mine = job.current;
    setExam("running");
    const s = SET_BY_ID[set];
    const score = { usual: 0, new: 0 };
    for (const w of ["usual", "new"] as const) {
      for (let t = 0; t < 60; t++) {
        const cls = t % s.classes.length;
        const f = await extract(await drawPicture(s, cls, 2001 + t, places, w));
        const p = predict(trained.head, f.vec);
        if (p.indexOf(Math.max(...p)) === cls) score[w]++;
        if (t % 6 === 5) await frame();
        if (job.current !== mine) return;
      }
    }
    setExam({ usual: score.usual / 60, fresh: score.new / 60 });
  };

  // the test picture, with the places that speak for the answer
  const top = seen ? seen.probs.indexOf(Math.max(...seen.probs)) : 0;
  useEffect(() => {
    const ctx = outRef.current?.getContext("2d");
    if (!ctx || !seen || !trained) return;
    ctx.globalAlpha = 1;
    ctx.drawImage(seen.canvas, 0, 0, SIDE, SIDE);
    if (!showHeat) return;
    const map = heat(trained.head, seen.f, top);
    const max = Math.max(...map, 1e-6);
    const small = document.createElement("canvas");
    small.width = small.height = 14;
    const sc = small.getContext("2d");
    if (!sc) return;
    const img = sc.createImageData(14, 14);
    map.forEach((v, i) => {
      const k = Math.max(0, v / max);
      img.data.set([255, 170 - 90 * k, 0, 215 * k ** 1.3], i * 4);
    });
    sc.putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(small, 0, 0, SIDE, SIDE);
  }, [seen, trained, showHeat, top]);

  const own = set === "own";
  const counts = classes.map((c) => items.filter((i) => i.cls === c.id).length);
  const canTrain = status === "ready" && !drawing && !training && counts.filter((n) => n >= 2).length >= 2 && counts.every((n) => n !== 1);
  const live = trained && seen ? place(trained.map, standardise(trained.head, seen.f.vec)) : null;
  const newPlace = set === "trap" ? "Places exchanged" : "A new place";

  return (
    <section ref={rootRef} data-demo="train-your-own" data-status={status} data-trained={!!trained} aria-label="Train your own" className="not-prose flex flex-col gap-3">
      <div className="rounded-2xl border border-border bg-panel/80 p-3 sm:p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold">Pictures:</span>
          <button type="button" aria-pressed={own} data-teach-own onClick={() => void openOwn()} className={own ? btnMain : btn}>
            📷 My camera or photos
          </button>
          {SETS.map((s) => (
            <button key={s.id} type="button" title={s.about} aria-pressed={set === s.id} data-teach-set={s.id} onClick={() => void openSet(s.id, per, places, null)} className={set === s.id ? btnMain : btn}>
              {s.classes.map((c) => c.emoji).join("")} {s.label}
            </button>
          ))}
        </div>
        <p className="mt-2 text-sm text-foreground/75" aria-live="polite" data-teach-progress>
          {status === "idle" && "Nothing is downloaded before you choose; then about 16 MB once. Your pictures never leave this browser."}
          {status === "loading" && (progress || "Downloading")}
          {status === "ready" && (own ? "Your pictures stay in this browser. They are gone when you close the page." : "These pictures are drawn in your browser: an emoji at a random place, size and angle on a piece of a photo.")}
        </p>
        {error && (
          <p role="alert" className="mt-2 rounded-lg border border-red-400/50 bg-red-400/10 px-3 py-1.5 text-sm">
            {error}
          </p>
        )}
      </div>

      {set && (
        <div className="rounded-2xl border border-border bg-panel/80 p-3 sm:p-4">
          <Title n={1} text="Collect pictures">
            {own ? (camOn ? "Hold a button and move the object a little while it records." : "Start the camera, or upload photos.") : ""}
          </Title>
          <div className="flex flex-col gap-3 lg:flex-row">
            {own && (
              <div className="w-full shrink-0 sm:w-60">
                <video ref={videoRef} muted playsInline className={`aspect-square w-full rounded-xl border border-border bg-black object-cover ${camOn ? "" : "hidden"}`} aria-label="Your camera" />
                {!camOn && <div className="grid aspect-video w-full place-items-center rounded-xl border border-dashed border-border text-4xl sm:aspect-square" aria-hidden>📷</div>}
                <button type="button" data-teach-camera onClick={() => (camOn ? setCamOn(false) : void startCamera())} disabled={status !== "ready"} className={`mt-2 w-full ${camOn ? btn : btnMain}`}>
                  {camOn ? "Stop the camera" : "Start the camera"}
                </button>
              </div>
            )}
            <div className={`grid min-w-0 flex-1 gap-2 sm:grid-cols-2 ${own ? "xl:grid-cols-3" : ["", "", "", "lg:grid-cols-3", "lg:grid-cols-4"][classes.length]}`}>
              {classes.map((c, i) => (
                <div key={c.id} className="min-w-0 rounded-xl border border-border bg-soft p-2.5" style={{ borderTopColor: COLORS[i], borderTopWidth: 4 }} data-teach-class={i} data-count={counts[i]}>
                  <div className="flex items-center gap-2">
                    {own ? (
                      <input
                        value={c.name}
                        maxLength={20}
                        aria-label={`Name of class ${i + 1}`}
                        onChange={(e) => {
                          const name = e.target.value;
                          setClasses(classes.map((x) => (x.id === c.id ? { ...x, name } : x)));
                          if (trained) setTrained({ ...trained, names: trained.names.map((n) => (n === c.name ? name : n)) });
                        }}
                        className="min-w-0 flex-1 rounded-md border border-border bg-panel px-2 py-1 text-sm font-semibold"
                      />
                    ) : (
                      <b className="min-w-0 flex-1 text-sm">{c.name}</b>
                    )}
                    <span className="shrink-0 text-sm text-foreground/75 tabular-nums">{counts[i]} pictures</span>
                    {own && classes.length > 2 && (
                      <button
                        type="button"
                        aria-label={`Remove the class ${c.name}`}
                        onClick={() => {
                          forget();
                          setClasses(classes.filter((x) => x.id !== c.id));
                          setItems(items.filter((x) => x.cls !== c.id));
                        }}
                        className="shrink-0 rounded-md border border-border px-1.5 text-sm hover:bg-soft-strong"
                      >
                        ×
                      </button>
                    )}
                  </div>
                  {own && (
                    <div className="mt-2 flex gap-1.5">
                      <button
                        type="button"
                        disabled={!camOn}
                        data-teach-record={i}
                        onPointerDown={() => record(c.id)}
                        onPointerUp={() => record(null)}
                        onPointerLeave={() => record(null)}
                        onPointerCancel={() => record(null)}
                        onKeyDown={(e) => (e.key === " " || e.key === "Enter") && !e.repeat && record(c.id)}
                        onKeyUp={() => record(null)}
                        onBlur={() => record(null)}
                        onContextMenu={(e) => e.preventDefault()}
                        className={`flex-1 touch-none select-none ${recording === c.id ? "rounded-lg border border-red-400 bg-red-500 px-3 py-1.5 text-sm font-semibold text-white" : btn}`}
                      >
                        {recording === c.id ? "● Recording" : "Hold to record"}
                      </button>
                      <button type="button" className={btn} disabled={status !== "ready"} data-teach-upload={i} onClick={() => chooseFiles(c.id)}>
                        Upload
                      </button>
                    </div>
                  )}
                  <div className="mt-2 flex max-h-28 flex-wrap gap-1 overflow-y-auto">
                    {items
                      .filter((x) => x.cls === c.id)
                      .map((x, k) => {
                        const held = isHeld(k, counts[i]);
                        const img = (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={x.url} alt="" width={40} height={40} className={`h-10 w-10 rounded ${held ? "outline-2 -outline-offset-2 outline-dashed outline-amber-400" : ""}`} />
                        );
                        return own ? (
                          <button
                            key={x.id}
                            type="button"
                            aria-label={`Delete picture ${k + 1} of ${c.name}`}
                            title="Delete this picture"
                            onClick={() => {
                              forget();
                              setItems(items.filter((q) => q.id !== x.id));
                            }}
                            className="rounded hover:opacity-50"
                          >
                            {img}
                          </button>
                        ) : (
                          <span key={x.id}>{img}</span>
                        );
                      })}
                  </div>
                </div>
              ))}
              {own && classes.length < MAX_CLASSES && (
                <button
                  type="button"
                  data-teach-add
                  onClick={() => {
                    forget();
                    setClasses([...classes, { id: nextId.current++, name: `Object ${classes.length + 1}` }]);
                  }}
                  className="min-h-16 rounded-xl border border-dashed border-border text-sm font-medium hover:border-accent hover:bg-accent/10"
                >
                  + Add a class
                </button>
              )}
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
            {!own && (
              <label className="flex items-center gap-2">
                Pictures per class
                <input
                  type="range"
                  min={2}
                  max={24}
                  step={2}
                  value={per}
                  data-teach-per
                  onChange={(e) => {
                    const n = Number(e.target.value);
                    setPer(n);
                    void openSet(set as SetId, n, places, null);
                  }}
                />
                <b className="w-6 tabular-nums">{per}</b>
              </label>
            )}
            {!own && set !== "trap" && (
              <label className="flex items-center gap-2">
                Different places
                <select
                  value={places}
                  data-teach-places
                  onChange={(e) => {
                    const n = Number(e.target.value);
                    setPlaces(n);
                    void openSet(set as SetId, per, n, null);
                  }}
                  className="rounded-md border border-border bg-panel px-2 py-1"
                >
                  <option value={1}>1 photo as background</option>
                  <option value={3}>3 photos as background</option>
                </select>
              </label>
            )}
            <span className="flex items-center gap-1.5 text-foreground/80">
              <span aria-hidden className="h-4 w-4 rounded border-2 border-dashed border-amber-400" /> kept back to check the model
            </span>
          </div>
        </div>
      )}

      {set && (
        <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <div className="rounded-2xl border border-border bg-panel/80 p-3 sm:p-4">
            <Title n={2} text="Train" />
            <div className="grid gap-x-4 gap-y-2 text-sm sm:grid-cols-2">
              <label className="flex flex-col gap-0.5">
                <span className="flex justify-between">
                  Learning rate <b>{RATES[rate]}</b>
                </span>
                <input type="range" min={0} max={RATES.length - 1} value={rate} data-teach-rate onChange={(e) => setRate(Number(e.target.value))} aria-valuetext={String(RATES[rate])} />
              </label>
              <label className="flex flex-col gap-0.5">
                <span className="flex justify-between">
                  Rounds <b>{ROUNDS[rounds]}</b>
                </span>
                <input type="range" min={0} max={ROUNDS.length - 1} value={rounds} data-teach-rounds onChange={(e) => setRounds(Number(e.target.value))} aria-valuetext={String(ROUNDS[rounds])} />
              </label>
            </div>
            <button type="button" data-teach-train disabled={!canTrain} onClick={() => void train(classes, items, RATES[rate], ROUNDS[rounds], set, places)} className={`mt-3 w-full ${btnMain}`}>
              {training ? "Training" : drawing ? "Preparing the pictures" : trained ? "Train again" : "Train the model"}
            </button>
            {!canTrain && !training && !drawing && status === "ready" && <p className="mt-1.5 text-sm text-foreground/75">You need at least two classes with two or more pictures each.</p>}
            <Curves c={curve} />
          </div>

          <div className="rounded-2xl border border-border bg-panel/80 p-3 sm:p-4">
            <Title n={3} text="Test it on new pictures" />
            {!trained ? (
              <p className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-foreground/75">Train the model first.</p>
            ) : (
              <>
                <div className="mb-2.5 flex flex-wrap items-center gap-2">
                  {own ? (
                    <>
                      <button type="button" className={btn} onClick={() => (camOn ? setCamOn(false) : void startCamera())}>
                        {camOn ? "Stop the camera" : "Test with the camera"}
                      </button>
                      <button type="button" className={btn} data-teach-testfile onClick={() => chooseFiles("test")}>
                        Test a photo
                      </button>
                    </>
                  ) : (
                    <>
                      <div role="group" aria-label="Background of the test picture" className="flex rounded-lg border border-border p-0.5">
                        {(["usual", "new"] as const).map((w) => (
                          <button key={w} type="button" aria-pressed={where === w} data-teach-where={w} onClick={() => void showTest(w, turn)} className={`rounded-md px-2.5 py-1 text-sm font-medium ${where === w ? "bg-accent text-white" : "hover:bg-soft-strong"}`}>
                            {w === "usual" ? "The same place" : newPlace}
                          </button>
                        ))}
                      </div>
                      <button type="button" className={btn} data-teach-next onClick={() => void showTest(where, turn + 1)}>
                        Next picture
                      </button>
                    </>
                  )}
                  <label className="flex items-center gap-1.5 text-sm">
                    <input type="checkbox" checked={showHeat} onChange={(e) => setShowHeat(e.target.checked)} data-teach-heat />
                    Show where it looks
                  </label>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <canvas ref={outRef} width={SIDE} height={SIDE} className={`aspect-square w-full rounded-xl border border-border ${seen ? "" : "hidden"}`} role="img" aria-label="The test picture" />
                    {!seen && <p className="grid aspect-square place-items-center rounded-xl border border-dashed border-border p-4 text-center text-sm text-foreground/75">Show an object to the camera, or test a photo.</p>}
                  </div>
                  <div className="flex min-w-0 flex-col gap-2.5">
                    <div data-teach-answer={seen ? trained.names[top] : ""} data-right={seen && seen.truth !== null ? String(seen.truth === top) : ""} className="flex flex-col gap-1.5" aria-live={own ? "off" : "polite"}>
                      {trained.names.map((name, i) => (
                        <div key={i}>
                          <div className="flex justify-between gap-2 text-sm">
                            <span className={`truncate ${seen && i === top ? "font-bold" : ""}`}>{name}</span>
                            <b className="tabular-nums">{seen ? percent(seen.probs[i]) : ""}</b>
                          </div>
                          <div className="h-3 overflow-hidden rounded-full bg-soft-strong">
                            <div className="h-full rounded-full" style={{ width: `${(seen?.probs[i] ?? 0) * 100}%`, background: COLORS[i] }} />
                          </div>
                        </div>
                      ))}
                      {seen && seen.truth !== null && (
                        <p className={`text-sm font-semibold ${seen.truth === top ? "text-emerald-300" : "text-rose-300"}`}>{seen.truth === top ? "✓ Right" : `✕ Wrong, it is: ${trained.names[seen.truth]}`}</p>
                      )}
                    </div>
                    <PictureMap dots={trained.dots} live={live} colors={COLORS} />
                  </div>
                </div>
                {!own && (
                  <div className="mt-3 rounded-lg border border-border bg-soft p-2.5 text-sm" data-teach-exam={typeof exam === "object" && exam ? `${exam.usual},${exam.fresh}` : ""}>
                    {typeof exam === "object" && exam ? (
                      <>
                        <p className="mb-1.5 font-semibold">120 new pictures</p>
                        {[["The same place", exam.usual], [newPlace, exam.fresh]].map(([t, v]) => (
                          <div key={t} className="mb-1 grid grid-cols-[8.5rem_minmax(0,1fr)_3.4rem] items-center gap-2">
                            <span>{t}</span>
                            <span className="h-3 overflow-hidden rounded-full bg-soft-strong">
                              <span className="block h-full rounded-full bg-accent" style={{ width: `${Number(v) * 100}%` }} />
                            </span>
                            <b className="text-right tabular-nums">{percent(Number(v))}</b>
                          </div>
                        ))}
                        <p className="mt-1.5 leading-snug">{verdict(exam, set)}</p>
                      </>
                    ) : (
                      <button type="button" className={btn} data-teach-exam-run disabled={exam === "running"} onClick={() => void runExam()}>
                        {exam === "running" ? "Testing" : "Test 120 new pictures"}
                      </button>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
      <input ref={fileRef} type="file" accept="image/*" className="sr-only" tabIndex={-1} aria-label="Upload pictures" data-teach-file onChange={(e) => void onFiles(e)} />
      <PythonCode />
    </section>
  );
}

function verdict(e: { usual: number; fresh: number }, set: SetId | "own" | null) {
  if (set === "trap" && e.usual - e.fresh > 0.2) return "It learned the place, not the animal. The kept-back pictures could not show this, because they were taken in the same places.";
  if (e.usual - e.fresh > 0.15) return "Good where it was trained, weaker in a place it has never seen. Pictures from more places are the best help.";
  if (e.usual < 0.8) return "Not reliable yet. Try more pictures per class, or a learning rate of 0.02.";
  return "It holds up well in a new place too.";
}

function Title({ n, text, children }: { n: number; text: string; children?: React.ReactNode }) {
  return (
    <h2 className="mb-2.5 flex flex-wrap items-center gap-x-2 text-base font-bold">
      <span aria-hidden className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-accent text-xs font-bold text-white">
        {n}
      </span>
      {text}
      {children && <span className="text-sm font-normal text-foreground/75">{children}</span>}
    </h2>
  );
}
