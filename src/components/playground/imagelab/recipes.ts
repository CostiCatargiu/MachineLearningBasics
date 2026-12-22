// Ready-made pipelines of the Image lab: useful examples with the places where they are used.
import { OPS } from "../../demos/opencv/pipeline";
import type { Op, Params, Step } from "../../demos/opencv/pipeline";
import type { SampleId } from "./samples";

export type Recipe = {
  id: string;
  title: string;
  /** Where this is used in real products. */
  usedIn: string;
  /** What to look at in the result. */
  look: string;
  source: SampleId;
  steps: [Op, Params?][];
};

export const RECIPES: Recipe[] = [
  {
    id: "coins",
    title: "Count the coins",
    usedIn: "Quality control on production lines, cell and colony counting in labs, counting parts on a conveyor.",
    look: "Otsu picks one threshold for the whole image, and the darker bottom left loses some objects. Swap the threshold step for an adaptive one to fix it.",
    source: "coins",
    steps: [["gray"], ["blur", { k: 5 }], ["threshold", { otsu: 1 }], ["open", { shape: 1, k: 5, it: 1 }], ["objects", { minArea: 150 }]],
  },
  {
    id: "scan",
    title: "Scan a document",
    usedIn: "Document scanner apps on phones, receipt and invoice readers, the first step before text recognition (OCR).",
    look: "The threshold separates the bright paper from the table, the 4 corners of the largest region give the warp, and an adaptive threshold removes the shadow.",
    source: "document",
    steps: [["gray"], ["blur", { k: 5 }], ["threshold", { otsu: 1 }], ["close", { shape: 0, k: 7, it: 1 }], ["warp"], ["adaptive", { block: 15, C: 10 }]],
  },
  {
    id: "lanes",
    title: "Find the lane lines",
    usedIn: "Lane keeping assistants in cars, robot and drone navigation, reading lines on a sports field.",
    look: "Canny finds every edge, the region of interest keeps only the road ahead, and the Hough transform turns the edge pixels into straight lines.",
    source: "street",
    steps: [["gray"], ["blur", { k: 5 }], ["canny", { low: 50, high: 150 }], ["roi", { top: 45, tw: 10 }], ["hough", { t: 60, n: 4 }]],
  },
  {
    id: "red",
    title: "Keep only the red objects",
    usedIn: "Sorting fruit by ripeness, tracking a coloured ball or marker, finding warning signs and traffic lights.",
    look: "Red sits at both ends of the hue circle (near 179 and near 0), so the range wraps around. The opening removes stray pixels before the count.",
    source: "fruit",
    steps: [["hsv", { lo: 170, hi: 8, s: 120, v: 60 }], ["open", { shape: 1, k: 5, it: 1 }], ["objects", { minArea: 150 }]],
  },
  {
    id: "night",
    title: "Clean up a night photo",
    usedIn: "Night modes in phone cameras, security cameras, cleaning up scans before further processing.",
    look: "The median removes the bright hot pixels, the bilateral filter smooths the grain but keeps the window edges, and gamma lifts the shadows.",
    source: "night",
    steps: [["median", { k: 3 }], ["bilateral", { d: 9, sc: 50, ss: 7 }], ["gamma", { g: 0.6 }]],
  },
  {
    id: "sharpen",
    title: "Sharpen a soft photo",
    usedIn: "The sharpening slider in photo editors, printing, making scanned text crisper.",
    look: "Step 1 blurs the portrait to play the out-of-focus photo. The unsharp mask adds the lost detail back; push the amount up to see the halos at the edges.",
    source: "portrait",
    steps: [["blur", { k: 5 }], ["unsharp", { sigma: 2, amount: 2 }]],
  },
  {
    id: "sketch",
    title: "Turn a photo into a sketch",
    usedIn: "Photo filters in camera and social apps, cartoon effects, line art for colouring pages.",
    look: "Blurring first stops Canny from tracing the film grain. Change the thresholds to get fewer or more lines.",
    source: "portrait",
    steps: [["gray"], ["blur", { k: 5 }], ["canny", { low: 30, high: 90 }], ["dilate", { shape: 1, k: 3, it: 1 }], ["invert"]],
  },
  {
    id: "measure",
    title: "Measure the fruit",
    usedIn: "Grading fruit and vegetables by size, measuring parts in factories, measuring wounds or leaves in medical and plant photos.",
    look: "The fruit is darker than the table, so the threshold is inverted. Each object gets a number, and the table lists its area and size in pixels.",
    source: "fruit",
    steps: [["gray"], ["blur", { k: 5 }], ["threshold", { otsu: 1 }], ["invert"], ["open", { shape: 1, k: 5, it: 1 }], ["measure", { minArea: 200 }]],
  },
];

export function buildSteps(recipe: Recipe): Step[] {
  return recipe.steps.map(([op, params], i) => ({ id: i + 1, op, params: { ...OPS[op].defaults, ...params } }));
}
