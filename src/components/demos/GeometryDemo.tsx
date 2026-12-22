"use client";

import { useMemo, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { DemoFrame, Button } from "./ui";
import { ImgCanvas } from "./opencv/ImgCanvas";
import { DOC_CORNERS, documentScene } from "./opencv/scenes";
import { applyH, homographyFrom4, isConvex } from "./opencv/geometry";
import type { Pt } from "./opencv/geometry";
import type { Img } from "./opencv/imgproc";
import { blank } from "./opencv/imgproc";

const OUT_W = 200;
const OUT_H = 260;
const NAMES = ["top left", "top right", "bottom right", "bottom left"];
const COLORS = ["#22d3ee", "#f472b6", "#fbbf24", "#34d399"];
const START: Pt[] = [
  { x: 70, y: 22 },
  { x: 270, y: 40 },
  { x: 262, y: 226 },
  { x: 44, y: 214 },
];

/** Bilinear sample of an RGB image at a real-valued position; outside gives dark gray. */
function sample(img: Img, x: number, y: number, out: Uint8ClampedArray, o: number) {
  x -= 0.5;
  y -= 0.5;
  if (x < -0.5 || y < -0.5 || x > img.w - 0.5 || y > img.h - 0.5) {
    out[o] = out[o + 1] = out[o + 2] = 40;
    return;
  }
  const x0 = Math.max(0, Math.min(img.w - 1, Math.floor(x)));
  const y0 = Math.max(0, Math.min(img.h - 1, Math.floor(y)));
  const x1 = Math.min(img.w - 1, x0 + 1);
  const y1 = Math.min(img.h - 1, y0 + 1);
  const fx = Math.max(0, Math.min(1, x - x0));
  const fy = Math.max(0, Math.min(1, y - y0));
  for (let c = 0; c < 3; c++) {
    const a = img.data[(y0 * img.w + x0) * 3 + c];
    const b = img.data[(y0 * img.w + x1) * 3 + c];
    const d = img.data[(y1 * img.w + x0) * 3 + c];
    const e = img.data[(y1 * img.w + x1) * 3 + c];
    out[o + c] = (a * (1 - fx) + b * fx) * (1 - fy) + (d * (1 - fx) + e * fx) * fy;
  }
}

function fmtNum(v: number) {
  const a = Math.abs(v);
  if (a !== 0 && a < 0.01) return v.toExponential(2);
  return v.toFixed(a >= 100 ? 1 : 3);
}

export function GeometryDemo() {
  const [pts, setPts] = useState<Pt[]>(START);
  const [drag, setDrag] = useState<number | null>(null);

  const scene = useMemo(() => documentScene(), []);
  const dst: Pt[] = useMemo(
    () => [
      { x: 0, y: 0 },
      { x: OUT_W, y: 0 },
      { x: OUT_W, y: OUT_H },
      { x: 0, y: OUT_H },
    ],
    [],
  );
  const convex = isConvex(pts);
  // H maps the photo to the straight page (what cv2.getPerspectiveTransform(src, dst) returns)
  const H = useMemo(() => (convex ? homographyFrom4(pts, dst) : null), [pts, dst, convex]);
  // warpPerspective walks over the output and asks where each pixel comes from: the inverse map
  const Hinv = useMemo(() => (convex ? homographyFrom4(dst, pts) : null), [pts, dst, convex]);

  const warped = useMemo(() => {
    const out = blank(OUT_W, OUT_H, 3);
    if (!Hinv) {
      out.data.fill(40);
      return out;
    }
    for (let y = 0; y < OUT_H; y++) {
      for (let x = 0; x < OUT_W; x++) {
        const p = applyH(Hinv, x + 0.5, y + 0.5);
        const o = (y * OUT_W + x) * 3;
        if (p) sample(scene, p.x, p.y, out.data, o);
      }
    }
    return out;
  }, [Hinv, scene]);

  const toImg = (e: ReactPointerEvent<SVGSVGElement>) => {
    const ctm = e.currentTarget.getScreenCTM();
    if (!ctm) return null;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
    return { x: Math.max(0, Math.min(scene.w, p.x)), y: Math.max(0, Math.min(scene.h, p.y)) };
  };

  const onDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    const p = toImg(e);
    if (!p) return;
    let best = -1;
    let bestD = 22 * 22;
    pts.forEach((q, i) => {
      const d = (q.x - p.x) ** 2 + (q.y - p.y) ** 2;
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    if (best < 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDrag(best);
  };

  const onMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (drag === null) return;
    const p = toImg(e);
    if (!p) return;
    setPts((all) => all.map((q, i) => (i === drag ? { x: Math.round(p.x), y: Math.round(p.y) } : q)));
  };

  const endDrag = () => setDrag(null);

  const poly = pts.map((p) => `${p.x},${p.y}`).join(" ");
  const pyPts = (a: Pt[]) => `np.float32([${a.map((p) => `[${Math.round(p.x)}, ${Math.round(p.y)}]`).join(", ")}])`;

  return (
    <DemoFrame
      title="Perspective warp: straighten a document"
      subtitle="Drag the four colored corners onto the corners of the sheet of paper. The demo solves for the 3 × 3 homography that sends them to the corners of an upright page, and fills the page by looking up, for each output pixel, where it comes from in the photo."
    >
      <div data-demo="geometry" className="grid gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="flex min-w-0 flex-col gap-3">
          <p className="text-center text-xs text-foreground/60">Photo, 320 × 240 pixels (drag the corners)</p>
          <div className="relative overflow-hidden rounded-lg border border-border">
            <ImgCanvas img={scene} label="Photo of a document at an angle" />
            <svg
              viewBox={`0 0 ${scene.w} ${scene.h}`}
              className="absolute inset-0 h-full w-full touch-none select-none"
              onPointerDown={onDown}
              onPointerMove={onMove}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              role="img"
              aria-label="Four draggable corner handles over the photo"
            >
              <polygon points={poly} fill={convex ? "#22d3ee" : "#f472b6"} fillOpacity={0.12} stroke={convex ? "#22d3ee" : "#f472b6"} strokeWidth={1.5} />
              {pts.map((p, i) => (
                <g key={i} data-corner={i} className={drag === i ? "cursor-grabbing" : "cursor-grab"}>
                  <circle cx={p.x} cy={p.y} r={13} fill="transparent" />
                  <circle cx={p.x} cy={p.y} r={6.5} fill={COLORS[i]} stroke="#0b1020" strokeWidth={1.5} />
                  <text x={p.x} y={p.y + 3.2} fontSize={8} fontWeight={700} textAnchor="middle" fill="#0b1020" pointerEvents="none">
                    {i + 1}
                  </text>
                </g>
              ))}
            </svg>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={() => setPts(DOC_CORNERS.map((p) => ({ ...p })))} primary>
              Snap to the paper
            </Button>
            <Button onClick={() => setPts(START)}>Reset the corners</Button>
            <span className="text-xs text-foreground/60">
              {pts.map((p, i) => (
                <span key={i} className="mr-2 inline-block font-mono">
                  <span style={{ color: COLORS[i] }}>●</span> {NAMES[i]} ({Math.round(p.x)}, {Math.round(p.y)})
                </span>
              ))}
            </span>
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-3">
          <p className="text-center text-xs text-foreground/60">
            Straightened page, {OUT_W} × {OUT_H} pixels
          </p>
          <div className="mx-auto w-full max-w-[16rem] overflow-hidden rounded-lg border border-border">
            <ImgCanvas img={warped} label="Straightened page" />
          </div>
          {H ? (
            <div className="rounded-lg bg-inset px-3 py-2">
              <p className="mb-1 text-xs text-foreground/60">Homography H (photo to page)</p>
              <div data-homography className="grid grid-cols-3 gap-1 font-mono text-xs">
                {H.map((v, i) => (
                  <span key={i} className="rounded bg-soft px-1.5 py-0.5 text-right">
                    {fmtNum(v)}
                  </span>
                ))}
              </div>
              <p className="mt-2 text-xs text-foreground/60">
                The bottom row is not 0, 0, 1: that is what makes it a perspective warp instead of an affine one. Far parts of the page get stretched more.
              </p>
            </div>
          ) : (
            <p className="rounded-lg bg-pink-400/10 px-3 py-2 text-sm text-pink-300">
              The corners cross or lie on one line. Put them in order around the sheet: 1 top left, 2 top right, 3 bottom right, 4 bottom left.
            </p>
          )}
        </div>

        <pre className="overflow-x-auto rounded-lg bg-inset px-3 py-2 font-mono text-xs leading-relaxed text-foreground/85 lg:col-span-2">
          {[
            `corners = ${pyPts(pts)}   # 1 to 4, clockwise from top left`,
            `page    = ${pyPts(dst)}`,
            "H = cv2.getPerspectiveTransform(corners, page)",
            `flat = cv2.warpPerspective(img, H, (${OUT_W}, ${OUT_H}))   # size is (width, height)`,
          ].join("\n")}
        </pre>
      </div>
    </DemoFrame>
  );
}
