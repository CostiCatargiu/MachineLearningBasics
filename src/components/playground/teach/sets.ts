// Ready-made picture sets that need no camera: an emoji at a random place, size and angle on a piece of a photo.
import { loadImage } from "../live/frames";
import { SAMPLES } from "../live/samples";
import { SIDE } from "./features";

export type SetId = "hands" | "fruit" | "trap";
export type PictureSet = { id: SetId; label: string; about: string; classes: { name: string; emoji: string }[] };

export const SETS: PictureSet[] = [
  { id: "hands", label: "Rock, paper, scissors", about: "Three hand signs", classes: [{ name: "Rock", emoji: "✊" }, { name: "Paper", emoji: "✋" }, { name: "Scissors", emoji: "✌️" }] },
  { id: "fruit", label: "Fruit", about: "Four kinds of fruit", classes: [{ name: "Apple", emoji: "🍎" }, { name: "Banana", emoji: "🍌" }, { name: "Grapes", emoji: "🍇" }, { name: "Orange", emoji: "🍊" }] },
  { id: "trap", label: "Cat or dog, with a trap", about: "Every cat in the kitchen, every dog at the bus stop", classes: [{ name: "Cat", emoji: "🐱" }, { name: "Dog", emoji: "🐶" }] },
];
export const SET_BY_ID = Object.fromEntries(SETS.map((s) => [s.id, s])) as Record<SetId, PictureSet>;

/** "usual": the places seen in training. "new": places never seen; in the trap set, the places are exchanged. */
export type Where = "usual" | "new";

let photos: Promise<HTMLImageElement[]> | null = null;
const loadPhotos = () => (photos ??= Promise.all(["kitchen", "street-bus", "dog-walk", "sidewalk"].map((id) => loadImage(SAMPLES.find((s) => s.id === id)!.src))));

/** The same number always gives the same picture. */
function random(seed: number) {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** places: how many different photos the training pictures use as background (1 to 3). The last photo is never used in training. */
export async function drawPicture(set: PictureSet, cls: number, seed: number, places: number, where: Where): Promise<HTMLCanvasElement> {
  const all = await loadPhotos();
  const r = random(seed * 31 + cls * 7 + (where === "new" ? 5000011 : 0));
  for (let i = 0; i < 3; i++) r();
  const back = set.id === "trap" ? all[where === "usual" ? cls : 1 - cls] : where === "new" ? all[3] : all[Math.floor(r() * places)];
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIDE;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("This browser cannot draw on a canvas");
  const { naturalWidth: w, naturalHeight: h } = back;
  const side = Math.min(w, h) * (0.5 + r() * 0.35);
  ctx.drawImage(back, r() * (w - side), r() * (h - side), side, side, 0, 0, SIDE, SIDE);
  const size = SIDE * (0.38 + r() * 0.24);
  ctx.save();
  ctx.translate(SIDE * (0.32 + r() * 0.36), SIDE * (0.32 + r() * 0.36));
  ctx.rotate((r() - 0.5) * 0.8);
  ctx.font = `${size}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#000";
  ctx.fillText(set.classes[cls].emoji, 0, size * 0.05);
  ctx.restore();
  // a little more or less light
  const light = r() - 0.5;
  ctx.fillStyle = light > 0 ? `rgba(255, 255, 255, ${light * 0.4})` : `rgba(0, 0, 0, ${-light * 0.7})`;
  ctx.fillRect(0, 0, SIDE, SIDE);
  return canvas;
}
