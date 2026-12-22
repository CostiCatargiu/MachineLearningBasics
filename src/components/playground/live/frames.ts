// Getting pictures ready for the model: a copy of the photo or camera frame, and the square letterbox.

/** Largest side of the copy shown on the page; a 12-megapixel photo is shrunk to this first. */
const MAX_SIDE = 1280;

export type Frame = { canvas: HTMLCanvasElement; origW: number; origH: number };

/** Copies a photo or a video frame into a canvas of at most MAX_SIDE pixels per side. */
export function copyFrame(src: CanvasImageSource, w: number, h: number, reuse?: HTMLCanvasElement): Frame {
  const s = Math.min(1, MAX_SIDE / Math.max(w, h));
  const canvas = reuse ?? document.createElement("canvas");
  const cw = Math.max(1, Math.round(w * s));
  const ch = Math.max(1, Math.round(h * s));
  if (canvas.width !== cw) canvas.width = cw;
  if (canvas.height !== ch) canvas.height = ch;
  canvas.getContext("2d")?.drawImage(src, 0, 0, cw, ch);
  return { canvas, origW: w, origH: h };
}

let box: HTMLCanvasElement | null = null;

/** The last square picture given to the model, for the small preview in the teaching strip. */
export function lastLetterbox() {
  return box;
}

/**
 * YOLOX's preprocessing: resize keeping the aspect ratio so the longer side is the model's input size (416 or
 * 640), put the picture in the top-left corner and fill the rest with grey 114. Returns the RGBA pixels and r,
 * input pixels per frame pixel.
 */
export function letterbox(frame: HTMLCanvasElement, input: number): { rgba: Uint8ClampedArray; r: number } {
  box ??= document.createElement("canvas");
  if (box.width !== input) box.width = input;
  if (box.height !== input) box.height = input;
  const ctx = box.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("This browser cannot draw on a canvas");
  const r = Math.min(input / frame.width, input / frame.height);
  ctx.fillStyle = "rgb(114, 114, 114)";
  ctx.fillRect(0, 0, input, input);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(frame, 0, 0, Math.floor(frame.width * r), Math.floor(frame.height * r));
  return { rgba: ctx.getImageData(0, 0, input, input).data, r };
}

/** Loads an image from a URL (a sample or an uploaded file). */
export async function loadImage(url: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.decoding = "async";
  img.src = url;
  await img.decode();
  return img;
}
