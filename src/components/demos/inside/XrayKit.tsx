"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Button } from "../ui";
import { Choice } from "../gen/controls";
import { copyFrame, letterbox, loadImage } from "../../playground/live/frames";
import { SAMPLES } from "../../playground/live/samples";
import type { SampleId } from "../../playground/live/samples";
import { COCO_CLASSES, classColor } from "../../playground/live/coco";
import { SIDE } from "./xrayEngine";
import type { Look } from "./xrayEngine";
import { startXray, useXray, xrayLook } from "./useXray";

export { COCO_CLASSES, SIDE, classColor };
export type Photo = { rgba: Uint8ClampedArray; canvas: HTMLCanvasElement; w: number; h: number };

/** A photo in the network's 416 × 416 square, on grey 114 like in YOLOX. w and h: the part with the photo. */
export async function squarePhoto(src: string): Promise<Photo> {
  const img = await loadImage(src);
  const f = copyFrame(img, img.naturalWidth, img.naturalHeight);
  const { rgba, r } = letterbox(f.canvas, SIDE);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIDE;
  canvas.getContext("2d")?.putImageData(new ImageData(new Uint8ClampedArray(rgba), SIDE, SIDE), 0, 0);
  return { rgba: new Uint8ClampedArray(rgba), canvas, w: Math.floor(f.canvas.width * r), h: Math.floor(f.canvas.height * r) };
}

/** The chosen photo and the network's look at it, once the network runs. maps: also keep the maps from inside. */
export function usePhotoLook(maps: boolean, first: SampleId = "dog-walk") {
  const net = useXray();
  const [id, setId] = useState<SampleId | "own">(first);
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [look, setLook] = useState<(Look & { of: Photo }) | null>(null);
  const [error, setError] = useState(false);
  const turn = useRef(0);

  const open = useCallback(async (src: string) => {
    const mine = ++turn.current;
    setError(false);
    try {
      const p = await squarePhoto(src);
      if (mine === turn.current) setPhoto(p);
    } catch {
      if (mine === turn.current) setError(true);
    }
  }, []);
  const choose = useCallback(
    (v: SampleId) => {
      setId(v);
      void open(SAMPLES.find((s) => s.id === v)?.src ?? SAMPLES[0].src);
    },
    [open],
  );
  const own = useCallback(
    async (file: File) => {
      const url = URL.createObjectURL(file);
      setId("own");
      await open(url);
      URL.revokeObjectURL(url);
    },
    [open],
  );
  useEffect(() => {
    let alive = true;
    const src = SAMPLES.find((s) => s.id === first)?.src ?? SAMPLES[0].src;
    squarePhoto(src).then(
      (p) => alive && turn.current === 0 && setPhoto(p),
      () => alive && setError(true),
    );
    return () => {
      alive = false;
    };
  }, [first]);
  useEffect(() => {
    if (net.status !== "ready" || !photo) return;
    let alive = true;
    xrayLook(new Uint8ClampedArray(photo.rgba), maps).then(
      (r) => alive && setLook({ ...r, of: photo }),
      () => alive && setError(true),
    );
    return () => {
      alive = false;
    };
  }, [net.status, photo, maps]);
  // the look at the photo on screen, or nothing while the network still works on it
  return { net, id, photo, look: look && look.of === photo ? look : null, choose, own, error };
}

/** Buttons for the photos, and the button that downloads and starts the network. */
export function PhotoBar({ state, children }: { state: Pick<ReturnType<typeof usePhotoLook>, "id" | "choose" | "own" | "error" | "net">; children?: ReactNode }) {
  const file = useRef<HTMLInputElement>(null);
  const { net } = state;
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      {net.status !== "ready" && (
        <Button primary onClick={() => void startXray()} disabled={net.status === "loading"}>
          {net.status === "loading" ? (net.total ? `Loading ${Math.round((100 * net.loaded) / net.total)} %` : "Loading …") : "Start the network"}
        </Button>
      )}
      <Choice<SampleId | "own"> label="Photo" options={SAMPLES.map((s) => [s.id, s.label])} value={state.id} onChange={(v) => v !== "own" && state.choose(v)} />
      <Button onClick={() => file.current?.click()}>Your photo</Button>
      <input
        ref={file}
        type="file"
        accept="image/*"
        className="hidden"
        aria-label="Choose your own photo"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void state.own(f);
          e.target.value = "";
        }}
      />
      {children}
      {net.status === "off" && <span className="text-sm text-foreground/75">18 MB, only once. It runs on your device; no photo is uploaded.</span>}
      {(net.status === "failed" || state.error) && <span className="text-sm text-rose-300">{state.error ? "This picture could not be read." : "The network could not be started. Check the connection and try again."}</span>}
    </div>
  );
}

/** Saves a canvas as a PNG file, for slides and papers. */
export function SaveButton({ canvas, name }: { canvas: () => HTMLCanvasElement | null; name: string }) {
  return (
    <Button
      onClick={() =>
        canvas()?.toBlob((b) => {
          if (!b) return;
          const a = document.createElement("a");
          a.href = URL.createObjectURL(b);
          a.download = `${name}.png`;
          a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        })
      }
    >
      Save the picture
    </Button>
  );
}

/** A colour from dark blue over orange to pale yellow, for a value from 0 to 1. */
export function heat(v: number): [number, number, number] {
  const stops = [[13, 8, 60], [126, 3, 150], [225, 90, 60], [252, 200, 50], [252, 253, 191]];
  const t = Math.min(0.9999, Math.max(0, v)) * 4;
  const i = Math.floor(t);
  return stops[i].map((a, k) => Math.round(a + (stops[i + 1][k] - a) * (t - i))) as [number, number, number];
}

/** Draws one map of n × n values into a small canvas, one pixel per cell. */
export function mapCanvas(data: Float32Array, at: number, n: number, lo: number, hi: number, alpha = 255): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = c.height = n;
  const img = new ImageData(n, n);
  for (let i = 0; i < n * n; i++) {
    const [r, g, b] = heat((data[at + i] - lo) / (hi - lo || 1));
    img.data.set([r, g, b, alpha], 4 * i);
  }
  c.getContext("2d")?.putImageData(img, 0, 0);
  return c;
}

/** Writes a label on a coloured bar. */
export function label(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, color: string, size = 15) {
  ctx.font = `600 ${size}px system-ui, sans-serif`;
  ctx.textBaseline = "top";
  const w = ctx.measureText(text).width + size * 0.6;
  const h = size * 1.4;
  const lx = Math.min(Math.max(0, x), ctx.canvas.width - w);
  const ly = y - h >= 0 ? y - h : y;
  ctx.fillStyle = color;
  ctx.fillRect(lx, ly, w, h);
  ctx.fillStyle = "#fff";
  ctx.fillText(text, lx + size * 0.3, ly + size * 0.2);
}
