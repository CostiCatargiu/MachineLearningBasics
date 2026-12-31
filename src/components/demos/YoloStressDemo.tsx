"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Button, DemoFrame, Slider } from "./ui";
import { Choice, Stat } from "./gen/controls";
import { decode, iou, nms } from "../playground/live/postprocess";
import type { Cand } from "../playground/live/postprocess";
import { SAMPLES } from "../playground/live/samples";
import { COCO_CLASSES, PhotoBar, SIDE, SaveButton, classColor, label, squarePhoto, usePhotoLook } from "./inside/XrayKit";
import type { Photo } from "./inside/XrayKit";
import { TROUBLES, moved, trouble } from "./inside/stress";
import type { Trouble } from "./inside/stress";
import { xrayLook } from "./inside/useXray";

const PX = 2;
const find = async (rgba: Uint8ClampedArray) => nms(decode((await xrayLook(rgba, false)).out, SIDE, 0.3), 0.45);

/** Which of the reference boxes have a new box of the same class with an IoU of at least 0.5. */
function again(refs: Cand[], dets: Cand[]) {
  const used = new Set<number>();
  return refs.map((r) => {
    const j = dets.findIndex((d, i) => !used.has(i) && d.cls === r.cls && iou(d, r) >= 0.5);
    if (j >= 0) used.add(j);
    return j >= 0;
  });
}

/** Makes a photo harder in five ways and compares the detector's answers with those on the clean photo. */
export function YoloStressDemo() {
  const p = usePhotoLook(true, "street-bus");
  const [kind, setKind] = useState<Trouble>("dark");
  const [strength, setStrength] = useState(0);
  const [dets, setDets] = useState<{ key: Uint8ClampedArray; list: Cand[] } | null>(null);
  const [curves, setCurves] = useState<Partial<Record<Trouble, number[]>>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const refs = useMemo(() => (p.look ? nms(decode(p.look.out, SIDE, 0.3), 0.45) : []), [p.look]);
  const rgba = useMemo(() => (p.photo ? trouble(p.photo.rgba, p.photo.w, p.photo.h, kind, strength) : null), [p.photo, kind, strength]);
  const ready = p.net.status === "ready";
  useEffect(() => {
    if (!ready || !rgba) return;
    let on = true;
    find(new Uint8ClampedArray(rgba)).then(
      (list) => on && setDets({ key: rgba, list }),
      () => undefined,
    );
    return () => {
      on = false;
    };
  }, [ready, rgba]);
  const list = dets && dets.key === rgba ? dets.list : null;
  const shifted = useMemo(() => (p.photo ? refs.map((r) => moved(r, p.photo?.w ?? SIDE, p.photo?.h ?? SIDE, kind, strength)) : []), [refs, p.photo, kind, strength]);
  const ok = list ? again(shifted, list) : null;
  const found = ok ? ok.filter(Boolean).length : 0;

  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx || !rgba) return;
    const small = document.createElement("canvas");
    small.width = small.height = SIDE;
    small.getContext("2d")?.putImageData(new ImageData(new Uint8ClampedArray(rgba), SIDE, SIDE), 0, 0);
    ctx.drawImage(small, 0, 0, SIDE * PX, SIDE * PX);
    const rect = (b: Cand) => ctx.strokeRect(b.x1 * PX, b.y1 * PX, (b.x2 - b.x1) * PX, (b.y2 - b.y1) * PX);
    shifted.forEach((r, i) => {
      if (!ok || ok[i]) return;
      ctx.setLineDash([12, 8]);
      ctx.lineWidth = 6;
      ctx.strokeStyle = "rgba(0,0,0,0.6)";
      rect(r);
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#fb7185";
      rect(r);
      ctx.setLineDash([]);
    });
    list?.forEach((b) => {
      ctx.lineWidth = 5;
      ctx.strokeStyle = classColor(b.cls);
      rect(b);
    });
    list?.forEach((b) => label(ctx, `${COCO_CLASSES[b.cls]} ${b.score.toFixed(2)}`, b.x1 * PX - 2, b.y1 * PX, classColor(b.cls), 22));
  }, [rgba, shifted, ok, list]);

  const measure = async () => {
    setCurves({});
    try {
      const photos: { photo: Photo; refs: Cand[] }[] = [];
      for (const s of SAMPLES) {
        const photo = await squarePhoto(s.src);
        photos.push({ photo, refs: await find(new Uint8ClampedArray(photo.rgba)) });
      }
      const all = photos.reduce((a, q) => a + q.refs.length, 0);
      for (const t of TROUBLES) {
        setBusy(t.name);
        const line = [100];
        for (let s = 1; s <= 5; s++) {
          let n = 0;
          for (const { photo, refs: r } of photos) {
            const d = await find(trouble(photo.rgba, photo.w, photo.h, t.id, s));
            if (!alive.current) return;
            n += again(r.map((b) => moved(b, photo.w, photo.h, t.id, s)), d).filter(Boolean).length;
          }
          line.push((100 * n) / all);
          setCurves((c) => ({ ...c, [t.id]: [...line] }));
        }
      }
    } catch {
      // the network stopped; what was measured so far stays
    }
    setBusy(null);
  };
  const info = TROUBLES.find((t) => t.id === kind) ?? TROUBLES[0];
  const X = (s: number) => 46 + s * 66;
  const Y = (v: number) => 176 - v * 1.55;

  return (
    <DemoFrame title="Stress test a real YOLO" subtitle="Make the photo darker, foggy, blurred, noisy or smaller, and see which objects the network still finds. Dashed red boxes: found on the clean photo, lost now.">
      <div data-demo="yolo-stress" data-ready={!!list} data-found={ok ? `${found}/${refs.length}` : ""} data-curves={!busy && Object.keys(curves).length ? JSON.stringify(curves) : ""} className="space-y-4">
        <PhotoBar state={p} />
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Choice<Trouble> label="Problem" options={TROUBLES.map((t) => [t.id, t.name])} value={kind} onChange={setKind} />
          {list && <SaveButton canvas={() => canvas.current} name={`yolo-${kind}-${strength}`} />}
        </div>
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <canvas ref={canvas} width={(p.photo?.w ?? SIDE) * PX} height={(p.photo?.h ?? SIDE) * PX} role="img" aria-label="The changed photo with the detections" className="mx-auto block h-auto max-h-[34rem] w-auto max-w-full rounded-xl border border-border" />
          <div className="space-y-4">
            <Slider label="Strength" value={strength} min={0} max={5} step={1} onChange={setStrength} format={(v) => (v ? `${v} (${info.steps[v]})` : "0, the clean photo")} />
            <div className="grid grid-cols-2 gap-2">
              <Stat label="Found again" tone={!ok ? undefined : found === refs.length ? "good" : found < refs.length / 2 ? "bad" : undefined}>
                {ok ? `${found} of ${refs.length}` : "–"}
              </Stat>
              <Stat label="Mean score">{list?.length ? (list.reduce((a, b) => a + b.score, 0) / list.length).toFixed(2) : "–"}</Stat>
            </div>
            <div>
              <Button primary={ready} disabled={!ready || !!busy} onClick={() => void measure()}>
                {busy ? `Measuring: ${busy} …` : "Measure all five problems"}
              </Button>
              <div className="mt-3 rounded-xl bg-inset p-2">
                <svg viewBox="0 0 400 214" className="h-auto w-full" role="img" aria-label="Share of objects found again for each problem and strength">
                  {[0, 50, 100].map((v) => (
                    <g key={v}>
                      <line x1={X(0)} x2={X(5)} y1={Y(v)} y2={Y(v)} stroke="currentColor" strokeOpacity={v ? 0.2 : 0.5} />
                      <text x={38} y={Y(v) + 4} fontSize={13} textAnchor="end" fill="currentColor" opacity={0.75}>
                        {v}
                      </text>
                    </g>
                  ))}
                  {[0, 1, 2, 3, 4, 5].map((s) => (
                    <text key={s} x={X(s)} y={194} fontSize={13} textAnchor="middle" fill="currentColor" opacity={0.75}>
                      {s}
                    </text>
                  ))}
                  {TROUBLES.map((t) => {
                    const c = curves[t.id];
                    return c ? (
                      <g key={t.id}>
                        <polyline points={c.map((v, s) => `${X(s)},${Y(v)}`).join(" ")} fill="none" stroke={t.color} strokeWidth={2.5} />
                        {c.map((v, s) => (
                          <circle key={s} cx={X(s)} cy={Y(v)} r={3.5} fill={t.color} />
                        ))}
                      </g>
                    ) : null;
                  })}
                  <text x={X(5)} y={210} fontSize={13} textAnchor="end" fill="currentColor" opacity={0.75}>
                    strength; upwards: % of the objects found again
                  </text>
                </svg>
                <div className="flex flex-wrap gap-x-4 gap-y-1 px-2 pb-1 text-sm">
                  {TROUBLES.map((t) => (
                    <span key={t.id} className="inline-flex items-center gap-1.5">
                      <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: t.color }} />
                      {t.name}
                    </span>
                  ))}
                </div>
              </div>
              <p className="mt-2 text-sm text-foreground/80">The curves use all four sample photos. The reference is the network’s own answer on the clean photo, not a hand-made label, so this measures stability, not accuracy.</p>
            </div>
          </div>
        </div>
      </div>
    </DemoFrame>
  );
}
