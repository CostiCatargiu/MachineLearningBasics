"use client";

import { useMemo, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { DemoFrame, Slider } from "./ui";
import { ImgCanvas } from "./opencv/ImgCanvas";
import { fruitScene } from "./opencv/scenes";
import { hsvToRgb, hueIn, rgbToHsv } from "./opencv/color";
import type { Img } from "./opencv/imgproc";
import { blank } from "./opencv/imgproc";

const fmt = (v: number) => String(Math.round(v));

const STRIP_STOPS = Array.from({ length: 13 }, (_, i) => {
  const [r, g, b] = hsvToRgb(i * 15, 255, 255);
  return { offset: `${(i / 12) * 100}%`, color: `rgb(${r},${g},${b})` };
});

export function ColorSpaceDemo() {
  const [hue, setHue] = useState(0);
  const [tol, setTol] = useState(10);
  const [sMin, setSMin] = useState(100);
  const [vMin, setVMin] = useState(60);
  const [probe, setProbe] = useState<{ x: number; y: number } | null>({ x: 44, y: 52 });
  const [view, setView] = useState<"mask" | "result">("result");

  const scene = useMemo(() => fruitScene(), []);
  const hsv = useMemo(() => {
    const out = new Uint8Array(scene.w * scene.h * 3);
    for (let i = 0; i < scene.w * scene.h; i++) {
      const [h, s, v] = rgbToHsv(scene.data[3 * i], scene.data[3 * i + 1], scene.data[3 * i + 2]);
      out[3 * i] = h;
      out[3 * i + 1] = s;
      out[3 * i + 2] = v;
    }
    return out;
  }, [scene]);

  const lo = (((hue - tol) % 180) + 180) % 180;
  const hi = (hue + tol) % 180;
  const wraps = tol >= 90 ? false : lo > hi;
  const allHues = tol >= 90;

  const { mask, result, count } = useMemo(() => {
    const m: Img = blank(scene.w, scene.h, 1);
    const r: Img = blank(scene.w, scene.h, 3);
    let n = 0;
    for (let i = 0; i < scene.w * scene.h; i++) {
      const ok = (allHues || hueIn(hsv[3 * i], lo, hi)) && hsv[3 * i + 1] >= sMin && hsv[3 * i + 2] >= vMin;
      if (ok) {
        n++;
        m.data[i] = 255;
        r.data[3 * i] = scene.data[3 * i];
        r.data[3 * i + 1] = scene.data[3 * i + 1];
        r.data[3 * i + 2] = scene.data[3 * i + 2];
      }
    }
    return { mask: m, result: r, count: n };
  }, [scene, hsv, lo, hi, sMin, vMin, allHues]);

  const [pr, pg, pb] = hsvToRgb(hue, 255, 255);
  const gray = Math.round(0.299 * pr + 0.587 * pg + 0.114 * pb);

  let probeInfo = null;
  if (probe) {
    const i = probe.y * scene.w + probe.x;
    const rgb = [scene.data[3 * i], scene.data[3 * i + 1], scene.data[3 * i + 2]];
    probeInfo = { rgb, hsv: [hsv[3 * i], hsv[3 * i + 1], hsv[3 * i + 2]] };
  }

  const pick = (e: ReactPointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.floor(((e.clientX - rect.left) / rect.width) * scene.w);
    const y = Math.floor(((e.clientY - rect.top) / rect.height) * scene.h);
    if (x < 0 || y < 0 || x >= scene.w || y >= scene.h) return;
    setProbe({ x, y });
    if (e.type === "pointerdown") {
      const i = y * scene.w + x;
      if (hsv[3 * i + 1] >= 60) setHue(hsv[3 * i]);
    }
  };

  const ranges = allHues
    ? ["cv2.inRange(hsv, (0, " + sMin + ", " + vMin + "), (179, 255, 255))"]
    : wraps
      ? [
          `low  = cv2.inRange(hsv, (0, ${sMin}, ${vMin}), (${hi}, 255, 255))`,
          `high = cv2.inRange(hsv, (${lo}, ${sMin}, ${vMin}), (179, 255, 255))`,
          "mask = cv2.bitwise_or(low, high)   # the range wraps around red",
        ]
      : [`mask = cv2.inRange(hsv, (${lo}, ${sMin}, ${vMin}), (${hi}, 255, 255))`];
  if (allHues) ranges[0] = "mask = " + ranges[0];

  const stripX = (h: number) => (h / 180) * 100;

  return (
    <DemoFrame
      title="Color spaces: pick a color by its hue"
      subtitle="Choose a hue on the strip, or click a fruit to take its hue. The mask keeps every pixel whose hue is in the range and whose saturation and value are high enough. Hover the photo to compare a pixel's RGB and HSV numbers."
    >
      <div data-demo="color-space" className="grid gap-6 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-4">
          <div>
            <svg viewBox="0 0 300 54" className="h-auto w-full" role="img" aria-label={`Hue strip from 0 to 179, range ${lo} to ${hi}`}>
              <defs>
                <linearGradient id="cs-hue" x1="0" x2="1" y1="0" y2="0">
                  {STRIP_STOPS.map((s) => (
                    <stop key={s.offset} offset={s.offset} stopColor={s.color} />
                  ))}
                </linearGradient>
              </defs>
              <rect x={0} y={4} width={300} height={24} rx={4} fill="url(#cs-hue)" />
              {!allHues &&
                (wraps ? (
                  <>
                    <rect x={0} y={2} width={(stripX(hi) / 100) * 300} height={28} fill="none" stroke="currentColor" strokeWidth={2} />
                    <rect x={(stripX(lo) / 100) * 300} y={2} width={300 - (stripX(lo) / 100) * 300} height={28} fill="none" stroke="currentColor" strokeWidth={2} />
                  </>
                ) : (
                  <rect x={(stripX(lo) / 100) * 300} y={2} width={((hi - lo) / 180) * 300} height={28} fill="none" stroke="currentColor" strokeWidth={2} />
                ))}
              <line x1={(hue / 180) * 300} x2={(hue / 180) * 300} y1={0} y2={32} stroke="currentColor" strokeWidth={3} />
              {[0, 30, 60, 90, 120, 150, 179].map((t) => (
                <text key={t} x={Math.min(292, Math.max(6, (t / 180) * 300))} y={48} fontSize={11} textAnchor="middle" fill="currentColor" opacity={0.7}>
                  {t}
                </text>
              ))}
            </svg>
          </div>
          <Slider label="Hue H (OpenCV: 0 to 179)" value={hue} min={0} max={179} step={1} format={fmt} onChange={setHue} />
          <Slider label="Hue tolerance ±" value={tol} min={1} max={90} step={1} format={fmt} onChange={setTol} />
          <Slider label="Minimum saturation S" value={sMin} min={0} max={255} step={1} format={fmt} onChange={setSMin} />
          <Slider label="Minimum value V" value={vMin} min={0} max={255} step={1} format={fmt} onChange={setVMin} />

          <div className="flex items-center gap-3 rounded-lg bg-inset p-3 text-xs">
            <div className="h-12 w-12 shrink-0 rounded-md border border-border" style={{ background: `rgb(${pr},${pg},${pb})` }} aria-hidden />
            <div className="font-mono leading-relaxed text-foreground/85">
              <p>
                HSV <span className="text-accent-2">({hue}, 255, 255)</span>
              </p>
              <p>
                RGB ({pr}, {pg}, {pb})
              </p>
              <p>
                BGR ({pb}, {pg}, {pr})
              </p>
              <p>gray {gray}</p>
            </div>
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="min-w-0">
              <p className="mb-1 text-center text-xs text-foreground/60">Photo (click a fruit to pick its hue)</p>
              <div
                className="relative cursor-crosshair touch-none overflow-hidden rounded-lg border border-border"
                onPointerDown={pick}
                onPointerMove={pick}
              >
                <ImgCanvas img={scene} label="Fruit photo" />
                {probe && (
                  <div
                    className="pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow"
                    style={{ left: `${((probe.x + 0.5) / scene.w) * 100}%`, top: `${((probe.y + 0.5) / scene.h) * 100}%` }}
                    aria-hidden
                  />
                )}
              </div>
            </div>
            <div className="min-w-0">
              <div className="mb-1 flex items-center justify-center gap-1 text-xs">
                {(["mask", "result"] as const).map((v) => (
                  <button
                    key={v}
                    onClick={() => setView(v)}
                    className={`rounded-md px-2 py-0.5 ${view === v ? "bg-accent text-white" : "bg-soft text-foreground/70 hover:bg-soft-strong"}`}
                  >
                    {v === "mask" ? "mask" : "photo AND mask"}
                  </button>
                ))}
              </div>
              <div className="overflow-hidden rounded-lg border border-border bg-black">
                <ImgCanvas img={view === "mask" ? mask : result} label={view === "mask" ? "Mask" : "Photo masked"} />
              </div>
            </div>
          </div>

          <p className="text-sm text-foreground/80">
            <span data-mask-count={count} className="font-mono text-accent-2">
              {count.toLocaleString("en-US")}
            </span>{" "}
            of {(scene.w * scene.h).toLocaleString("en-US")} pixels are in the mask ({((100 * count) / (scene.w * scene.h)).toFixed(1)} %).
          </p>

          {probeInfo && (
            <div className="rounded-lg bg-inset px-3 py-2 text-xs">
              <p className="mb-1 text-foreground/60">
                Pixel at x = {probe!.x}, y = {probe!.y}
              </p>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1 font-mono">
                <span
                  className="inline-block h-4 w-4 rounded-sm border border-border"
                  style={{ background: `rgb(${probeInfo.rgb.join(",")})` }}
                  aria-hidden
                />
                <span>
                  RGB ({probeInfo.rgb.join(", ")})
                </span>
                <span>
                  BGR ({[...probeInfo.rgb].reverse().join(", ")})
                </span>
                <span className="text-accent-2">HSV ({probeInfo.hsv.join(", ")})</span>
              </div>
              <p className="mt-1 text-foreground/60">
                Move along one fruit from its bright side to its shadow: R, G and B all change a lot, H hardly moves. Only V drops.
              </p>
            </div>
          )}

          <pre className="overflow-x-auto rounded-lg bg-inset px-3 py-2 font-mono text-xs leading-relaxed text-foreground/85">
            {["hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)", ...ranges, "picked = cv2.bitwise_and(img, img, mask=mask)"].join("\n")}
          </pre>
        </div>
      </div>
    </DemoFrame>
  );
}
