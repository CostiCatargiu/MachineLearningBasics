// The sample photos of the Image lab: all drawn in code (deterministic), so they look the same for everyone.
import type { Img } from "../../demos/opencv/imgproc";
import {
  coinsScene,
  documentScene,
  fruitScene,
  nightScene,
  portraitScene,
  streetScene,
  stripesScene,
} from "../../demos/opencv/scenes";

export type SampleId = "coins" | "document" | "street" | "portrait" | "fruit" | "stripes" | "night";

export type Sample = {
  id: SampleId;
  label: string;
  file: string;
  /** What the picture shows, for the alt text and the caption. */
  about: string;
  make: () => Img;
};

export const SAMPLES: Sample[] = [
  {
    id: "coins",
    label: "Coins",
    file: "coins.png",
    about: "Nine coins and three other shapes on a table, darker at the bottom left, with a few specks of dust.",
    make: coinsScene,
  },
  {
    id: "document",
    label: "Document",
    file: "document.png",
    about: "A sheet of paper photographed at an angle on a wooden table, with a shadow on the right.",
    make: documentScene,
  },
  {
    id: "street",
    label: "Street",
    file: "street.png",
    about: "A road seen from the driver's seat: lane lines that meet at the horizon and a red car ahead.",
    make: streetScene,
  },
  {
    id: "portrait",
    label: "Portrait",
    file: "portrait.png",
    about: "A drawn head-and-shoulders portrait with soft light from the left, small skin blemishes and film grain.",
    make: portraitScene,
  },
  {
    id: "fruit",
    label: "Fruit",
    file: "fruit.png",
    about: "Coloured fruit and a blue cup on a pale table: a red apple, an orange, a banana, a lime, a plum and a cherry.",
    make: fruitScene,
  },
  {
    id: "stripes",
    label: "Stripes",
    file: "stripes.png",
    about: "A test chart: rings that get finer towards the edge, fine stripes, a checkerboard and a brick wall. Shrink it to see aliasing.",
    make: stripesScene,
  },
  {
    id: "night",
    label: "Night",
    file: "night.png",
    about: "A street at night taken in low light: very dark, with a street lamp, lit windows and strong sensor noise.",
    make: nightScene,
  },
];

const cache = new Map<SampleId, Img>();

/** The sample image, drawn once and then kept (the drawings are pure, so caching is safe). */
export function sampleImage(id: SampleId): Img {
  let img = cache.get(id);
  if (!img) {
    img = SAMPLES.find((s) => s.id === id)!.make();
    cache.set(id, img);
  }
  return img;
}

export function hasSample(id: SampleId) {
  return cache.has(id);
}

/**
 * Reads a photo file in the browser, scales it down so its longer side is at most maxSide and returns
 * it as an RGB image. The photo is never uploaded anywhere.
 */
export async function loadPhoto(file: File, maxSide = 640): Promise<Img> {
  const bmp = await createImageBitmap(file);
  const s = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
  const w = Math.max(1, Math.round(bmp.width * s));
  const h = Math.max(1, Math.round(bmp.height * s));
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bmp, 0, 0, w, h);
  bmp.close();
  const px = ctx.getImageData(0, 0, w, h).data;
  const data = new Uint8ClampedArray(w * h * 3);
  for (let i = 0; i < w * h; i++) {
    data[3 * i] = px[4 * i];
    data[3 * i + 1] = px[4 * i + 1];
    data[3 * i + 2] = px[4 * i + 2];
  }
  return { w, h, c: 3, data };
}
