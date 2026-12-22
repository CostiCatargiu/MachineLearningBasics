// Draws the picture and its boxes on the output canvas.
import { COCO_CLASSES, classColor } from "./coco";
import type { Cand } from "./postprocess";

/**
 * Draws the frame, then the raw boxes (thin, dashed, no labels) if asked, then the kept boxes with
 * their class and score. k converts model-input pixels to frame pixels (1 / r).
 */
export function drawResult(canvas: HTMLCanvasElement, frame: HTMLCanvasElement, kept: Cand[], raw: Cand[] | null, k: number) {
  if (canvas.width !== frame.width) canvas.width = frame.width;
  if (canvas.height !== frame.height) canvas.height = frame.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.drawImage(frame, 0, 0);
  const lw = Math.max(2, frame.width / 360);
  const font = Math.round(Math.max(12, frame.width / 50));

  if (raw) {
    ctx.setLineDash([lw * 2, lw * 2]);
    ctx.lineWidth = Math.max(1, lw / 2);
    for (const c of raw) {
      ctx.strokeStyle = classColor(c.cls);
      ctx.strokeRect(c.x1 * k, c.y1 * k, (c.x2 - c.x1) * k, (c.y2 - c.y1) * k);
    }
    ctx.setLineDash([]);
  }

  ctx.lineWidth = lw;
  ctx.font = `600 ${font}px system-ui, sans-serif`;
  ctx.textBaseline = "top";
  for (const c of kept) {
    const x = c.x1 * k;
    const y = c.y1 * k;
    const color = classColor(c.cls);
    ctx.strokeStyle = color;
    ctx.strokeRect(x, y, (c.x2 - c.x1) * k, (c.y2 - c.y1) * k);
    const text = `${COCO_CLASSES[c.cls]} ${c.score.toFixed(2)}`;
    const tw = ctx.measureText(text).width + font * 0.6;
    const th = font * 1.35;
    // the label sits above the box, or inside it at the top edge of the picture
    const ly = y - th >= 0 ? y - th : Math.max(0, y);
    const lx = Math.min(Math.max(0, x - lw / 2), canvas.width - tw);
    ctx.fillStyle = color;
    ctx.fillRect(lx, ly, tw, th);
    ctx.fillStyle = "#fff";
    ctx.fillText(text, lx + font * 0.3, ly + font * 0.18);
  }
}
