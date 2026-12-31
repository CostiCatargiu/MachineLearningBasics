// Missions: short guided tasks on the Playground, each built on a worked example or demo of a lesson.
// Plain data with no React, so the lesson pages (server components) can read it too.

import { lessonNumber, getLesson } from "@/content/lessons";
import type { DetPreset } from "./DetectionLab";
import type { ImagePreset } from "./ImageLab";
import type { OpsPreset } from "./OpsLab";
import type { LivePreset } from "./LiveDetector";
import { examples } from "./python/examples";

export type TabId = "proc" | "teach" | "fix" | "images" | "detection" | "python" | "ops" | "gallery" | "live";

type Base = {
  id: string;
  /** A question the mission answers. */
  title: string;
  /** Slug of the lesson the example comes from. */
  lesson: string;
  /** Heading id in that lesson, for "Back to the lesson". */
  anchor?: string;
  level: "starter" | "deeper";
  minutes: number;
  steps: string[];
  lookFor: string;
  check: { question: string; options: [string, string, string]; answer: 0 | 1 | 2; why: string };
};

type ImageStart = Omit<ImagePreset, "n">;
type DetStart = Omit<DetPreset, "n">;
type OpsStart = Omit<OpsPreset, "n">;
type LiveStart = Omit<LivePreset, "n">;

/** A second setting the mission compares with, loaded by a button in the mission bar. */
type Compare<P> = { label: string; preset: P };

export type Mission =
  | (Base & { tab: "images"; preset: ImageStart; compare?: Compare<ImageStart> })
  | (Base & { tab: "detection"; preset: DetStart; compare?: Compare<DetStart> })
  | (Base & { tab: "python"; example: string })
  | (Base & { tab: "ops"; preset: OpsStart; compare?: Compare<OpsStart> })
  | (Base & { tab: "live"; preset: LiveStart; compare?: Compare<LiveStart> });

const ALL: Mission[] = [
  // ---------- Image operations ----------
  {
    id: "ops-blur-speck",
    title: "Why does the blur turn 190 into 110?",
    lesson: "convolutions",
    anchor: "the-operation",
    tab: "ops",
    preset: { op: "conv", conv: { example: "speck", kernel: "box", pad: 0, stride: 1, pos: 0 } },
    level: "starter",
    minutes: 2,
    steps: [
      "The grey wall is 100 everywhere except one speck of 190 in the middle. The kernel is the box blur: nine weights of 1/9.",
      "Read the arithmetic under the grids, then press Next until all 9 outputs are filled.",
      "Look at the real image: the same kernel smooths the dust specks on the coins photo.",
    ],
    lookFor:
      "Every window holds the speck once and eight wall pixels: 8 · 100 · 1/9 + 190 · 1/9 = 990 / 9 = 110. The speck stood out by 90; now each of 9 pixels stands out by 10.",
    check: {
      question: "Where did the extra 90 of the speck go after the blur?",
      options: ["10 onto each of 9 pixels", "It disappeared", "All of it stayed on the centre pixel"],
      answer: 0,
      why: "The 9 windows that hold the speck each get 90 / 9 = 10 extra, so the 90 is spread out, not removed.",
    },
  },
  {
    id: "ops-pad-stride",
    title: "How big is the output after padding 1 and stride 2?",
    lesson: "convolutions",
    anchor: "the-size-of-the-output",
    tab: "ops",
    preset: { op: "padstride", conv: { example: "speck", kernel: "box", pad: 1, padMode: "zero", stride: 2 } },
    compare: { label: "Same image, padding 1, stride 1", preset: { op: "padstride", conv: { example: "speck", kernel: "box", pad: 1, padMode: "zero", stride: 1 } } },
    level: "starter",
    minutes: 3,
    steps: [
      "The 5 × 5 image has padding 1 and stride 2. Read the formula under the grids: (5 + 2 − 3) / 2 + 1 = 3.",
      "Press Same image, padding 1, stride 1: the output is 5 × 5 again, the same size as the input.",
      "In the calculator, click the rows of the table for a 224-pixel photo.",
    ],
    lookFor: "Padding 1 with a 3 × 3 kernel keeps the size; stride 2 halves it. On a 224 px photo: 222 without padding, 224 with padding 1, 112 with stride 2, and 112 for a 7 × 7 kernel with padding 3 and stride 2.",
    check: {
      question: "A 224 × 224 photo goes through a 3 × 3 convolution with padding 1 and stride 2. What is the output size?",
      options: ["112 × 112", "111 × 111", "224 × 224"],
      answer: 0,
      why: "⌊(224 + 2 − 3) / 2⌋ + 1 = ⌊223 / 2⌋ + 1 = 111 + 1 = 112.",
    },
  },
  {
    id: "ops-median-speck",
    title: "Why does the median remove the speck but the blur does not?",
    lesson: "filters-and-features",
    anchor: "mean-or-median",
    tab: "ops",
    preset: { op: "median", choice: "speck", pos: 4 },
    level: "starter",
    minutes: 2,
    steps: [
      "The window holds eight 2s and one speck of 9. Read the sorted row: the 5th value is the median.",
      "Compare the median grid with the mean grid next to it.",
      "On the photo, raise the salt and pepper to 20 % and compare the blur with the median.",
    ],
    lookFor: "Sorted, the window is 2, 2, 2, 2, 2, 2, 2, 2, 9: the median is exactly 2. The mean is 25 / 9 ≈ 2.78, so every window that holds the speck comes out too bright.",
    check: {
      question: "A 3 × 3 window holds eight pixels of 2 and one speck of 9. What do the median and the mean give?",
      options: ["2 and 2.78", "2.78 and 2", "9 and 2"],
      answer: 0,
      why: "The median takes the 5th of the 9 sorted values, 2. The mean is (8 · 2 + 9) / 9 = 25 / 9 ≈ 2.78.",
    },
  },
  {
    id: "ops-max-pool",
    title: "What does max pooling keep and what does it throw away?",
    lesson: "cnn-architectures",
    anchor: "pooling",
    tab: "ops",
    preset: { op: "pooling", choice: "max2", pos: 0 },
    compare: { label: "Same map, average pooling", preset: { op: "pooling", choice: "avg2", pos: 3 } },
    level: "starter",
    minutes: 3,
    steps: [
      "Press Next through the 4 blocks of the 4 × 4 map. The green cell is the value each block keeps.",
      "Press Same map, average pooling and compare the last block.",
      "On the image, shrink by 8 with max pooling, then with average pooling.",
    ],
    lookFor: "Max pooling gives 6, 2, 2 and 8: the strongest response of each block. The other 3 values and the exact position are lost. Average pooling gives 3.5, 1, 1 and 5.75: the 8 is diluted.",
    check: {
      question: "The last block holds 5, 7, 3 and 8. What do max and average pooling give?",
      options: ["8 and 5.75", "8 and 8", "5.75 and 8"],
      answer: 0,
      why: "The maximum is 8. The mean is (5 + 7 + 3 + 8) / 4 = 23 / 4 = 5.75.",
    },
  },
  {
    id: "ops-hog-cell",
    title: "How does HOG turn 64 gradients into 9 numbers?",
    lesson: "filters-and-features",
    anchor: "hog-histograms-of-oriented-gradients",
    tab: "ops",
    preset: { op: "hog", pos: 0 },
    level: "deeper",
    minutes: 3,
    steps: [
      "Press Play: each of the 64 pixels of the 8 × 8 cell computes its gradient and adds its strength to one bar.",
      "Pause on a pixel of the disc's rim and read its angle and bin.",
      "On the image, change the cell size and count the numbers in the caption.",
    ],
    lookFor: "Each pixel's direction, taken modulo 180°, falls into one of 9 bins of 20°: bin = ⌊θ / 20°⌋. The bar grows by the pixel's gradient strength, so the 64 gradients add up to 9 numbers.",
    check: {
      question: "A pixel's gradient points at 200°. Which bin does it vote for?",
      options: ["Bin 1 (20° to 40°)", "Bin 10", "Bin 8 (160° to 180°)"],
      answer: 0,
      why: "Directions are unsigned: 200° mod 180° = 20°, and ⌊20 / 20⌋ = 1.",
    },
  },
  {
    id: "ops-window-count",
    title: "How many windows does a sliding-window search test?",
    lesson: "object-detection",
    anchor: "where-to-look-sliding-windows-and-anchors",
    tab: "ops",
    preset: { op: "sliding", choice: "stride1", pos: 0 },
    compare: { label: "Same search, stride 2", preset: { op: "sliding", choice: "stride2", pos: 0 } },
    level: "deeper",
    minutes: 4,
    steps: [
      "Press Play: the 3 × 3 window visits 36 positions of the 8 × 8 image and scores each one against the plus-shaped template.",
      "Press Same search, stride 2: only 9 positions, and the window never lands on a plus.",
      "In the window count, change the stride from 8 to 4 and read the total.",
    ],
    lookFor: "On a 640 × 480 image with stride 8: 3,285 windows of 64 × 128, 4,081 of 32 × 64 and 1,885 of 128 × 256, 9,251 in total. At 5 ms per window that is about 46 seconds per image.",
    check: {
      question: "How many positions does a 64 × 128 window have on a 640 × 480 image with stride 8?",
      options: ["3,285", "4,800", "9,251"],
      answer: 0,
      why: "(640 − 64) / 8 + 1 = 73 across and (480 − 128) / 8 + 1 = 45 down: 73 · 45 = 3,285.",
    },
  },
  {
    id: "ops-receptive-field",
    title: "How far does one value see after two convolutions and a pooling?",
    lesson: "cnn-architectures",
    anchor: "why-depth-helps",
    tab: "ops",
    preset: { op: "receptive" },
    level: "deeper",
    minutes: 3,
    steps: [
      "Step through the layers of 3 × 3 conv, 3 × 3 conv, 2 × 2 pool and 3 × 3 conv, and read each line of the table.",
      "Choose the digit CNN of lesson 14 and compare with the lesson.",
      "In the cost calculator, keep k = 3, C = 64 and K = 128, and read the two weight counts.",
    ],
    lookFor: "The field grows 3, 5, 6 and then 10: after the pooling the jump is 2, so the last 3 × 3 kernel adds 2 · 2 = 4. For the digit CNN: 5, 6, 14 and 16. The separable layer needs 8,768 weights instead of 73,728.",
    check: {
      question: "Two 3 × 3 convolutions with stride 1. How large is the receptive field of one output value?",
      options: ["5 × 5", "6 × 6", "9 × 9"],
      answer: 0,
      why: "r = 1 + L · (k − 1) = 1 + 2 · 2 = 5.",
    },
  },
  {
    id: "ops-sharpen",
    title: "What do kernels that add up to 1 and to 0 do?",
    lesson: "filters-and-features",
    anchor: "three-rules-to-read-any-kernel",
    tab: "ops",
    preset: { op: "kernels", choice: "sharpen", pos: 4 },
    compare: { label: "Same image, Laplacian", preset: { op: "kernels", choice: "laplacian", pos: 4 } },
    level: "starter",
    minutes: 2,
    steps: [
      "The sharpen kernel adds up to 1. Step through the 9 positions: next to the edge, the 9 becomes 27.",
      "Press Same image, Laplacian: that kernel adds up to 0. Step to the top-left: the flat corner gives 0.",
      "On the image, compare the two: sharpen keeps the photo, the Laplacian keeps only the edges.",
    ],
    lookFor: "A kernel that adds up to 1 keeps the brightness of flat areas and only changes the edges. A kernel that adds up to 0 turns flat areas into 0, so only edges, lines and noise remain.",
    check: {
      question: "A kernel adds up to 0. What does it output on a flat area where every pixel is 5?",
      options: ["0", "5", "45"],
      answer: 0,
      why: "On a flat area every product is 5 times a weight, so the sum is 5 times the sum of the weights: 5 · 0 = 0.",
    },
  },
  // ---------- Image lab ----------
  {
    id: "median-vs-blur",
    title: "Why does the median beat the blur on salt and pepper?",
    lesson: "filters-and-features",
    anchor: "mean-or-median",
    tab: "images",
    preset: { sample: "portrait", filter: { op: "median", params: { k: 5 }, noise: "salt", amount: 8 } },
    compare: { label: "Same noise, Gaussian blur", preset: { sample: "portrait", filter: { op: "gaussian", params: { k: 5, sigma: 1.2 }, noise: "salt", amount: 8 } } },
    level: "starter",
    minutes: 2,
    steps: [
      "The portrait has 8 % salt-and-pepper specks. The median blur 5 × 5 removes them; compare the input and the output.",
      "Press Same noise, Gaussian blur. The same specks stay on the input.",
      "Compare: the Gaussian spreads each speck into a grey blob, the median deletes it and keeps the edges sharp.",
    ],
    lookFor:
      "The lesson's 3 × 3 window holds eight pixels of 2 and one white speck of 9. The mean, what a blur computes, is 25 / 9 ≈ 2.78: the speck is spread out, not removed. The median sorts the 9 values and takes the 5th, which is exactly 2.",
    check: {
      question: "A 3 × 3 window holds eight pixels of 2 and one speck of 9. What does the median give?",
      options: ["2", "2.78", "9"],
      answer: 0,
      why: "Sorted, the values are 2, 2, 2, 2, 2, 2, 2, 2, 9. The speck sits at the end and never reaches the middle, so the 5th value is 2.",
    },
  },
  {
    id: "sobel-then-canny",
    title: "How does Canny turn thick edges into thin lines?",
    lesson: "filters-and-features",
    anchor: "canny-edge-detection",
    tab: "images",
    preset: { sample: "street", filter: { op: "canny", params: { pre: 1, low: 50, high: 150 } } },
    compare: { label: "Same photo, Sobel", preset: { sample: "street", filter: { op: "sobel", params: { dir: 0, alpha: 0.5 } } } },
    level: "starter",
    minutes: 3,
    steps: [
      "This is Canny on the street photo, with a 5 × 5 Gaussian blur first. Every edge is a line 1 pixel wide.",
      "Press Same photo, Sobel. The edges become bands several pixels wide, and the direction setting decides which edges light up.",
      "Press Start again to go back to Canny, and set Before to no blur. Count how many small specks now look like edges.",
    ],
    lookFor:
      "In the lesson's grid, Sobel gives a band across the edge with strengths 8.75, 19.57, 20.14 and 7. Canny keeps only the pixel that is larger than its two neighbours across the edge, 20.14, so the band becomes a line 1 pixel wide.",
    check: {
      question: "Across an edge, the strengths are 19.57, 20.14 and 7. Which pixel does Canny's thinning step keep?",
      options: ["19.57", "20.14", "All three"],
      answer: 1,
      why: "Non-maximum suppression keeps a pixel only if it is at least as strong as both neighbours across the edge. Only 20.14 is.",
    },
  },
  {
    id: "shadow-threshold",
    title: "Why does one threshold fail on a page with a shadow?",
    lesson: "opencv-image-processing",
    anchor: "thresholds-and-morphology",
    tab: "images",
    preset: { sample: "document", filter: { op: "otsu", params: { inv: 0 } } },
    compare: { label: "Same page, adaptive threshold", preset: { sample: "document", filter: { op: "adaptiveGaussian", params: { block: 15, C: 8 } } } },
    level: "starter",
    minutes: 2,
    steps: [
      "Otsu picked one threshold, 135, for the whole page. Look at the shadow on the right of the output.",
      "Press Same page, adaptive threshold: block size 15, C 8.",
      "Compare the right side again, then try a block size of 5 and of 51.",
    ],
    lookFor:
      "With Otsu, the paper in the shadow is darker than 135, so it turns black like the ink. The adaptive threshold compares each pixel with its own neighbourhood, so the letters in the shadow come back. The lesson's table: fixed and Otsu fail on uneven light, adaptive copes.",
    check: {
      question: "Why does Otsu fail on the shadow?",
      options: ["It uses one threshold for the whole image", "It only works on colour images", "Its block size is too small"],
      answer: 0,
      why: "Otsu picks the best single value from the histogram. Paper in the shadow is darker than that value, so it is treated like ink.",
    },
  },
  {
    id: "count-coins",
    title: "Count the coins: why 10 and not 12?",
    lesson: "opencv-image-processing",
    anchor: "build-a-pipeline",
    tab: "images",
    preset: { recipe: "coins" },
    level: "deeper",
    minutes: 4,
    steps: [
      "The Count the coins recipe finds 10 objects. Click step 3, Threshold: Otsu picked 104 for the whole photo.",
      "Remove step 3 with ×, then press + Adaptive threshold below the steps.",
      "Move the new step up twice with ▲, so it sits right after the blur. Read the count again.",
    ],
    lookFor:
      "The photo holds 12 objects, 9 coins and 3 shapes, and the bottom left is darker. One threshold of 104 loses 2 objects there: 10 found. The adaptive threshold finds all 12, the same numbers as the lesson's lab.",
    check: {
      question: "The Otsu pipeline finds 10 of the 12 objects. Where are the 2 it loses?",
      options: ["In the darker bottom left", "Along the bright top edge", "They are smaller than the minimum area"],
      answer: 0,
      why: "The objects in the darker corner are below Otsu's single threshold, so they merge with the background. A threshold per neighbourhood follows the light.",
    },
  },
  {
    id: "aliasing-stripes",
    title: "Why do fine stripes turn into false patterns when you shrink them?",
    lesson: "opencv-image-processing",
    anchor: "geometry-resize-rotate-warp",
    tab: "images",
    preset: { sample: "stripes", filter: { op: "resize", params: { f: 0.25, interp: 0 } } },
    compare: { label: "Same size, area interpolation", preset: { sample: "stripes", filter: { op: "resize", params: { f: 0.25, interp: 2 } } } },
    level: "starter",
    minutes: 2,
    steps: [
      "The test chart is shrunk to a quarter with nearest interpolation. Look at the rings and the fine stripes.",
      "Press Same size, area interpolation.",
      "Compare: false rings and coarse stripes appear with nearest, a smooth grey with area.",
    ],
    lookFor:
      "400 × 300 becomes 100 × 75 pixels. Nearest copies 1 old pixel out of every 4 × 4 block and skips the rest, so stripes that fall between the samples are lost and come out as false patterns (aliasing). The lesson's table: INTER_AREA averages all old pixels a new one covers, for shrinking without jagged artifacts.",
    check: {
      question: "Which interpolation should you use to shrink a photo?",
      options: ["INTER_NEAREST", "INTER_AREA", "INTER_CUBIC"],
      answer: 1,
      why: "Area averages every old pixel the new pixel covers, so detail finer than the new pixel becomes its average instead of a false pattern.",
    },
  },
  {
    id: "lane-lines",
    title: "How do Canny and Hough find the lane lines?",
    lesson: "opencv-image-processing",
    anchor: "edges-contours-and-features",
    tab: "images",
    preset: { recipe: "lanes" },
    level: "deeper",
    minutes: 3,
    steps: [
      "Click step 3, Canny edges: every edge in the photo, including the car and the horizon.",
      "Click step 4, Region of interest: only a trapezoid in front of the car is left.",
      "Click step 5, Hough lines, and raise Votes needed from 60. Watch the weaker lines disappear.",
    ],
    lookFor:
      "With 60 votes needed, Hough draws 4 lines. Each edge pixel votes for every line it could belong to, and lines with enough votes win. The lesson shows the same rule with circles: HoughCircles finds 24 circles with param2 = 25 and only 14 with 35.",
    check: {
      question: "What happens when you raise Votes needed?",
      options: ["Fewer lines are found", "More lines are found", "The lines get thicker"],
      answer: 0,
      why: "A line must collect more edge pixels to count, so short or broken lines drop out first.",
    },
  },
  {
    id: "clahe-night",
    title: "How does CLAHE bring out a dark photo?",
    lesson: "opencv-image-processing",
    anchor: "filtering-and-contrast",
    tab: "images",
    preset: { sample: "night", filter: { op: "clahe", params: { clip: 3, tiles: 8 } } },
    compare: { label: "Same photo, histogram equalization", preset: { sample: "night", filter: { op: "equalize" } } },
    level: "starter",
    minutes: 2,
    steps: [
      "Compare the two histograms under the images: the input is squeezed to the left, the output is spread out.",
      "Press Same photo, histogram equalization. It stretches the whole image at once; look at the noise in the dark sky.",
      "Press Start again to go back to CLAHE, and move the clip limit from 3 to 1, then to 8.",
    ],
    lookFor:
      "The lesson: CLAHE equalizes each tile of an 8 × 8 grid on its own and blends the tiles, and a clip limit stops it from boosting the noise in flat areas. A higher clip limit gives more contrast and more noise.",
    check: {
      question: "What does the clip limit of CLAHE do?",
      options: ["Limits how much contrast a tile may add", "Sets the number of tiles", "Clips bright pixels to 255"],
      answer: 0,
      why: "Without a limit, a flat dark tile would be stretched until its sensor noise fills the whole gray range.",
    },
  },

  // ---------- Detection lab ----------
  {
    id: "iou-score",
    title: "How does IoU score a box?",
    lesson: "object-detection",
    anchor: "measuring-overlap-with-iou",
    tab: "detection",
    preset: { tool: "draw", scene: "street", drawMode: "upright", object: 0 },
    level: "starter",
    minutes: 3,
    steps: [
      "Press Fit it for me in the guide: your box matches the car and IoU is 1.000.",
      "Drag your box a little to the right and down. Watch the score fall.",
      "Find the point where the score turns red: IoU below 0.5, no longer a match.",
    ],
    lookFor:
      "IoU is the shared area divided by the area of both boxes together. In the lesson, a 100 × 100 box shifted 20 px right and 10 px down keeps IoU 0.5625, a match. An 80 px tall box shifted 20 px both ways drops to 0.455, a miss.",
    check: {
      question: "A prediction has IoU 0.455 with the true box. Is it a match at the usual threshold of 0.5?",
      options: ["No, it is below 0.5", "Yes, any overlap counts", "Yes, if its score is high"],
      answer: 0,
      why: "A prediction counts as correct only when its IoU with a true box is at least the threshold, whatever its score.",
    },
  },
  {
    id: "upright-water",
    title: "How much of an upright box is water?",
    lesson: "oriented-object-detection",
    anchor: "why-upright-boxes-fail-from-above",
    tab: "detection",
    preset: { tool: "draw", scene: "harbor", drawMode: "upright", object: 1 },
    compare: { label: "Same ship, oriented box", preset: { tool: "draw", scene: "harbor", drawMode: "oriented", object: 1 } },
    level: "starter",
    minutes: 2,
    steps: [
      "Read the amber verdict under the scene: how much of the upright box is background.",
      "Press Same ship, oriented box, then Fit it for me in the guide.",
      "Compare the two scores: the same boxes compared rotated and upright.",
    ],
    lookFor:
      "79 % of the upright box around this ship is water. The ship is turned, so a box that cannot turn must stretch to cover both ends. The lesson's ship label tells the same story: its upright box, 123.9 × 94.6 pixels, is 59.1 % background.",
    check: {
      question: "Why is an upright box around a turned ship mostly water?",
      options: ["It must stretch to cover both ends of the diagonal", "The ship is too small for the image", "The detector is not trained on ships"],
      answer: 0,
      why: "The smallest upright box around a diagonal shape covers its corners, so the empty triangles on both sides are part of the box.",
    },
  },
  {
    id: "nms-deletes-ships",
    title: "Why does NMS delete ships?",
    lesson: "oriented-object-detection",
    anchor: "rotated-iou-and-nms",
    tab: "detection",
    preset: { tool: "nms", scene: "harbor", nms: { type: "upright", iouThr: 0.5, scoreThr: 0.25 } },
    compare: { label: "Same harbor, IoU threshold 0.6", preset: { tool: "nms", scene: "harbor", nms: { type: "upright", iouThr: 0.6, scoreThr: 0.25 } } },
    level: "starter",
    minutes: 3,
    steps: [
      "Count the thick yellow dashes: real ships with no box left after NMS.",
      "Press Step by step and go through it: watch which kept box deletes which neighbour.",
      "Press Same harbor, IoU threshold 0.6, and count the missed ships again.",
    ],
    lookFor:
      "Upright NMS at 0.5 misses 7 of the 18 objects; at 0.6 it misses none. The lesson's two ships at 45 degrees, 11 pixels apart, do not touch, yet their upright boxes overlap with IoU 0.5509, above 0.5, so one is deleted.",
    check: {
      question: "Two ships do not touch, but their upright boxes have IoU 0.5509. What does NMS at 0.5 do?",
      options: ["Deletes the ship with the lower score", "Keeps both, because the ships do not touch", "Merges them into one box"],
      answer: 0,
      why: "NMS only sees the boxes. 0.5509 is above 0.5, so it treats the second box as a duplicate of the first.",
    },
  },
  {
    id: "nms-keeps-ships",
    title: "How do oriented boxes keep every ship?",
    lesson: "oriented-object-detection",
    anchor: "rotated-iou-and-nms",
    tab: "detection",
    preset: { tool: "nms", scene: "harbor", nms: { type: "oriented", iouThr: 0.5, scoreThr: 0.25 } },
    compare: { label: "Same harbor, upright boxes", preset: { tool: "nms", scene: "harbor", nms: { type: "upright", iouThr: 0.5, scoreThr: 0.25 } } },
    level: "starter",
    minutes: 2,
    steps: [
      "Same harbor, same threshold of 0.5, but with oriented boxes. Read the missed count.",
      "Press Same harbor, upright boxes, and compare the missed count.",
      "Press Step by step and watch: each kept box deletes only the extra boxes on its own ship.",
    ],
    lookFor:
      "With oriented boxes NMS misses 0 of the 18 objects and still removes the duplicates. In the lesson, the rotated IoU of two neighbouring ships is 0, so both survive; their upright boxes overlap with IoU 0.5509.",
    check: {
      question: "What is the rotated IoU of two ships that lie side by side without touching?",
      options: ["0", "0.5509", "1"],
      answer: 0,
      why: "Oriented boxes hug each ship, so boxes of ships that do not touch do not overlap either.",
    },
  },
  {
    id: "grade-ap50",
    title: "How does AP50 grade a detector?",
    lesson: "detection-metrics",
    anchor: "step-3-average-precision",
    tab: "detection",
    preset: { tool: "metrics", scene: "parking", nms: { iouThr: 0.5, scoreThr: 0.25 } },
    compare: { label: "Same tool on the harbor", preset: { tool: "metrics", scene: "harbor", nms: { iouThr: 0.5, scoreThr: 0.25 } } },
    level: "deeper",
    minutes: 4,
    steps: [
      "On the parking lot, read AP50 for upright and oriented boxes in the table.",
      "Press Same tool on the harbor and read AP50 again.",
      "Switch to Street. Then move the score threshold and watch precision and recall trade places.",
    ],
    lookFor:
      "Parking: AP50 0.833 upright and 1.000 oriented. Harbor: 0.611 and 1.000. Street: 1.000 for both, because the cars are upright and apart. On the harbor, upright NMS deleted 7 of the 18 objects, so recall can never pass 11 / 18 = 0.611.",
    check: {
      question: "Upright NMS deleted 7 of the 18 harbor objects. What is the highest AP50 upright boxes can reach there?",
      options: ["0.611", "1.000, with a low score threshold", "0.5"],
      answer: 0,
      why: "A deleted object can never be found, so recall stops at 11 / 18 = 0.611, and AP is the area under precision up to that recall.",
    },
  },
  {
    id: "turn-a-box",
    title: "How do you turn a box to fit a plane?",
    lesson: "oriented-object-detection",
    anchor: "describing-a-rotated-box",
    tab: "detection",
    preset: { tool: "draw", scene: "airport", drawMode: "oriented", object: 2 },
    level: "starter",
    minutes: 3,
    steps: [
      "Drag the round handle of your box, or use the Turn your box slider, to turn it.",
      "Move and resize it until the rotated IoU is above 0.9.",
      "Read the xywhr row: the center, the size and the angle of your box.",
    ],
    lookFor:
      "An oriented box needs a fifth number, the angle. Ultralytics writes it as xywhr: center x, center y, width, height and rotation in radians. An upright box around this plane would be 46 % background.",
    check: {
      question: "How many numbers describe an oriented box in xywhr?",
      options: ["4", "5", "8"],
      answer: 1,
      why: "Center x, center y, width, height and the rotation. The 4 corners (8 numbers) describe the same box in the label file.",
    },
  },
  {
    id: "obb-labels",
    title: "How are oriented boxes written in a label file?",
    lesson: "oriented-object-detection",
    anchor: "the-label-format",
    tab: "detection",
    preset: { tool: "export", scene: "harbor" },
    level: "deeper",
    minutes: 3,
    steps: [
      "Compare one line of the YOLO file with the same line of the YOLO-OBB file.",
      "Count the numbers on each line and check that they are all between 0 and 1.",
      "Change the scene and watch the files change.",
    ],
    lookFor:
      "A YOLO line has the class and 4 numbers, cx cy w h. A YOLO-OBB line has the class and 8 numbers, the 4 corners. Both are divided by the image size. The lesson's ship: 0 0.5656 0.4489 0.5968 0.3948 0.4344 0.3011 0.4032 0.3552, and upright 0 0.5000 0.3750 0.1936 0.1479.",
    check: {
      question: "What are the 8 numbers after the class in a YOLO-OBB line?",
      options: ["The 4 corners, divided by the image size", "Center, size, angle and score", "Two upright boxes"],
      answer: 0,
      why: "x1 y1 x2 y2 x3 y3 x4 y4 go around the box in order, each divided by the image width or height.",
    },
  },

  // ---------- Live detector ----------
  {
    id: "live-nms-raw",
    title: "Why does a real detector need NMS?",
    lesson: "object-detection",
    anchor: "non-maximum-suppression",
    tab: "live",
    preset: { sample: "street-bus", showRaw: true },
    compare: { label: "Same photo, without the raw boxes", preset: { sample: "street-bus", showRaw: false } },
    level: "starter",
    minutes: 3,
    steps: [
      "Press Load the detector if it is not loaded yet. The bus stop photo opens with the raw boxes shown dashed.",
      "Read the counts: how many boxes reach the score threshold, and how many remain after NMS.",
      "Drag the NMS IoU threshold to 0.90, then down to 0.10, and watch the solid boxes.",
    ],
    lookFor:
      "Each person is covered by several dashed boxes, because neighbouring cells all see them (YOLOX-nano has 3,549 cells). NMS keeps the best box of each group. At an IoU threshold of 0.90 duplicates come back; at 0.10 people standing close together start to disappear.",
    check: {
      question: "Why do several boxes land on the same person?",
      options: ["Several neighbouring grid cells each predict the person", "The photo is shown twice", "Each box is a different class"],
      answer: 0,
      why: "The model predicts at every cell of 3 grids, and the cells around an object all see it. NMS keeps the highest-scoring one of each overlapping group.",
    },
  },
  {
    id: "live-score-threshold",
    title: "What does the score threshold trade?",
    lesson: "detection-metrics",
    anchor: "step-2-precision-and-recall-down-the-ranking",
    tab: "live",
    preset: { sample: "kitchen", scoreThr: 0.3 },
    compare: { label: "Same photo, score threshold 0.10", preset: { sample: "kitchen", scoreThr: 0.1 } },
    level: "starter",
    minutes: 3,
    steps: [
      "Load the detector if needed. The kitchen photo opens with a score threshold of 0.30.",
      "Press Same photo, score threshold 0.10, and read the list of detections again.",
      "Drag the threshold up to 0.70 and see which objects are left.",
    ],
    lookFor:
      "At 0.10 more objects are found, small and partly hidden ones too, but some boxes are wrong or doubtful. At 0.70 only a few sure objects stay. A low threshold raises recall and lowers precision; a high one does the opposite.",
    check: {
      question: "You lower the score threshold. What usually happens?",
      options: ["More objects found, and more false boxes", "Fewer objects, and fewer false boxes", "The boxes get more accurate"],
      answer: 0,
      why: "The threshold only decides which predictions are shown. Lowering it lets in more true objects (recall up) and more mistakes (precision down).",
    },
  },
  {
    id: "live-speed",
    title: "How fast is a nano model on your computer?",
    lesson: "yolo-family",
    anchor: "choosing-a-size",
    tab: "live",
    preset: { sample: "sidewalk" },
    level: "deeper",
    minutes: 4,
    steps: [
      "Pick YOLOX-nano above the picture, load the detector if needed and read the four times under the photo: preprocess, model, postprocess and total.",
      "Pick each sample once and compare the model time. With YOLOX-nano, every photo becomes a 416 × 416 input.",
      "Press Use the camera, allow it, and read the frames per second. Press Stop the camera when you are done.",
    ],
    lookFor:
      "The model time stays about the same for every photo, because every input is 416 × 416, and it is most of the total. The numbers depend on your device: YOLOX-nano runs on one CPU thread here, with no GPU.",
    check: {
      question: "Why is the model time about the same for a large photo and a small one?",
      options: ["Every photo is resized to 416 × 416 first", "The large photo is skipped", "The model caches the answer"],
      answer: 0,
      why: "The model always sees a 416 × 416 input, so it does the same amount of work. Only the resize in the preprocessing depends on the photo size.",
    },
  },
  {
    id: "live-model-size",
    title: "Nano or s: what do you gain for the wait?",
    lesson: "yolo-family",
    anchor: "choosing-a-size",
    tab: "live",
    preset: { sample: "street-bus" },
    level: "deeper",
    minutes: 5,
    steps: [
      "Pick YOLOX-nano above the picture and load it. Read the objects found and the total time on the bus stop photo.",
      "Pick YOLOX-s. It downloads 34.2 MB instead of 3.5 MB, then runs on the same photo.",
      "Read the line Same photo under the times, and look at the people far away and the partly hidden ones.",
    ],
    lookFor:
      "YOLOX-s usually finds more objects, small and partly hidden ones too, with tighter boxes, but each photo takes many times longer: often seconds instead of a fraction of a second on one CPU thread. The README numbers: COCO mAP 40.5 for s against 25.8 for nano, 9 million weights against 0.9 million. Your times depend on your computer.",
    check: {
      question: "Why is YOLOX-s so much slower than nano on the same photo?",
      options: ["It has about 10 times the weights and a 640 × 640 input instead of 416 × 416", "It downloads the photo again", "It runs NMS many more times"],
      answer: 0,
      why: "YOLOX-s does about 25 times the arithmetic of nano: more weights, applied to a larger input (8,400 predictions instead of 3,549). Accuracy costs computation.",
    },
  },

  // ---------- Python examples from the lessons ----------
  {
    id: "house-prices-line",
    title: "Which line fits the 5 houses best?",
    lesson: "linear-regression",
    anchor: "the-formula-on-the-5-houses",
    tab: "python",
    example: "house-prices-line",
    level: "starter",
    minutes: 2,
    steps: ["Press Run.", "Find w, b and the MSE in the output, and the residual of each house.", "Change the price of the 120 m² house from 330 to 400 and run again."],
    lookFor: "The best line is about 2.515x + 31.74, the MSE is about 28.4, and a 70 m² house is predicted at about 208 thousand euros, as in the lesson.",
    check: {
      question: "What does the line predict for a 70 m² house?",
      options: ["About 176 thousand euros", "About 208 thousand euros", "About 240 thousand euros"],
      answer: 1,
      why: "2.515 · 70 + 31.74 ≈ 208.",
    },
  },
  {
    id: "descent-steps",
    title: "Where does each gradient descent step land?",
    lesson: "gradient-descent",
    anchor: "which-way-is-downhill-the-gradient",
    tab: "python",
    example: "descent-steps",
    level: "starter",
    minutes: 2,
    steps: ["Press Run and read the table of steps.", "Check the first row by hand: slope 2(0 - 3) = -6.", "Set lr = 0.9 and run again, then lr = 1.1."],
    lookFor: "On (w - 3)² from w = 0 with learning rate 0.1, w goes 0, 0.6, 1.08, 1.464, and the loss falls 9, 5.76, 3.69, 2.36, as in the lesson's table.",
    check: {
      question: "At w = 0 the slope is -6. With learning rate 0.1, where does the first step land?",
      options: ["0.6", "-0.6", "6"],
      answer: 0,
      why: "w - 0.1 · (-6) = 0.6. A negative slope means downhill is to the right.",
    },
  },
  {
    id: "knn-fruits",
    title: "Why does scaling change the k-NN vote?",
    lesson: "classic-classifiers",
    anchor: "feature-scaling-matters",
    tab: "python",
    example: "knn-fruits",
    level: "starter",
    minutes: 3,
    steps: ["Press Run and read the vote on raw features.", "Read the vote after standardizing, and compare the nearest neighbours in the two lists.", "Set k = 1 and run again."],
    lookFor: "The new fruit (150 g, colour 8) is voted orange on raw features and apple after standardizing. Weight has standard deviation 22.62 g and colour 2.83, so in raw units grams drown out the colour.",
    check: {
      question: "Why does the vote change after standardizing?",
      options: ["The weight in grams no longer outweighs the colour score", "k changes from 3 to 5", "The fruits are sorted differently"],
      answer: 0,
      why: "A difference of 10 g counted 10 times more than a full colour step. After dividing by the standard deviation both features count on the same scale.",
    },
  },
  {
    id: "kmeans-1d",
    title: "How does k-means move its centres?",
    lesson: "classic-classifiers",
    anchor: "k-means-clustering",
    tab: "python",
    example: "kmeans-1d",
    level: "starter",
    minutes: 2,
    steps: ["Press Run and read the centres after each iteration.", "Find the point that switches cluster.", "Start the centres at 1 and 12 instead of 2 and 4, and run again."],
    lookFor: "Points 1, 2, 4, 8, 9 and 12 with k = 2: the centres move to 1.5 and 8.25, then to 2.33 and 9.67, as in the lesson.",
    check: {
      question: "Why does point 4 switch cluster in iteration 2?",
      options: ["It is 2.5 from the first centre and 4.25 from the second", "It is the largest point", "k-means moves one point per iteration"],
      answer: 0,
      why: "After the first update the centres are 1.5 and 8.25, and each point joins the nearer one.",
    },
  },
  {
    id: "spam-neuron",
    title: "Why does a neuron trust a friend's email?",
    lesson: "the-neuron",
    anchor: "from-brain-cells-to-a-formula",
    tab: "python",
    example: "spam-neuron",
    level: "starter",
    minutes: 2,
    steps: ["Press Run and read the two scores.", "Find the one input that differs between the two emails.", "Change the bias b from -1 to -3.5 and run again."],
    lookFor: "The same email scores 0.45 from a friend (inbox) and 0.91 from a stranger (spam). Only the input 'sender known' changes, and its weight is -2.5.",
    check: {
      question: "The score is 0.45 from a friend and 0.91 from a stranger. What changed?",
      options: ["Only the input 'sender known', from 1 to 0", "The number of links", "The bias"],
      answer: 0,
      why: "With x3 = 0 the term -2.5 · x3 disappears, so z rises from -0.2 to 2.3 and the sigmoid from 0.45 to 0.91.",
    },
  },
  {
    id: "softmax-temperature",
    title: "What does the temperature do to softmax?",
    lesson: "loss-and-softmax",
    anchor: "softmax-from-scores-to-probabilities",
    tab: "python",
    example: "softmax-cat-dog-bird",
    level: "starter",
    minutes: 2,
    steps: ["Press Run and read the three rows.", "Check that each row adds up to 1.", "Add 0.1 and 10 to the list of temperatures and run again."],
    lookFor: "For the cat, dog and bird scores 2.0, 1.0 and 0.1, cat gets 0.864 at T = 0.5, 0.659 at T = 1 and 0.502 at T = 2, as in the lesson's table.",
    check: {
      question: "Which temperature makes the cat win most clearly?",
      options: ["0.5", "1", "2"],
      answer: 0,
      why: "Dividing by a small T stretches the gaps between scores, so the top class takes more of the probability.",
    },
  },
  {
    id: "blur-speck",
    title: "What does a box blur do to one bright speck?",
    lesson: "convolutions",
    anchor: "the-operation",
    tab: "python",
    example: "blur-speck",
    level: "starter",
    minutes: 2,
    steps: ["Press Run and read the value at the speck.", "Read the values next to it: the extra brightness is spread over 9 pixels.", "Make the speck 1000 instead of 190 and run again."],
    lookFor: "On a wall of 100, a speck of 190 becomes (8 · 100 + 190) / 9 = 110 under the 1/9 box blur, as in the lesson. It stood out by 90, now by 10.",
    check: {
      question: "After the blur, how far does the speck stand out from the wall?",
      options: ["10", "90", "0"],
      answer: 0,
      why: "The blur shares the extra 90 among 9 pixels: 90 / 9 = 10.",
    },
  },
  {
    id: "rare-disease-precision",
    title: "Why is a 90 % test right only 15 times in 100?",
    lesson: "classification-metrics",
    anchor: "when-the-pr-curve-is-the-better-choice",
    tab: "python",
    example: "rare-disease-precision",
    level: "deeper",
    minutes: 3,
    steps: ["Press Run and read TP, FP and the precision.", "Compare the precision with the accuracy.", "Change prevalence from 0.01 to 0.2 and run again."],
    lookFor: "Recall 0.9 and a false-positive rate of 0.05 on 100 sick and 9,900 healthy people give 90 TP and 495 FP, so precision is only about 0.15, while accuracy is about 0.95.",
    check: {
      question: "Of the people told 'you may be sick', how many in 100 really are?",
      options: ["About 15", "About 90", "About 95"],
      answer: 0,
      why: "90 / (90 + 495) ≈ 0.15. The 5 % false alarms come from a group 99 times larger than the sick group.",
    },
  },
  {
    id: "iou-nms-lesson",
    title: "Which of the lesson's six boxes survive NMS?",
    lesson: "object-detection",
    anchor: "a-worked-example",
    tab: "python",
    example: "iou-nms-lesson",
    level: "deeper",
    minutes: 3,
    steps: ["Press Run and follow the rounds.", "Check the IoU of A and B, and of A and D.", "Change threshold to 0.05 and run again."],
    lookFor: "At 0.5, A, C and D survive: A removes B (IoU 0.75), C removes E (0.69), D removes F (0.75). D survives round 1 because its IoU with A is only 0.14.",
    check: {
      question: "With a threshold of 0.05, what happens to box D?",
      options: ["A removes it, and the second person is lost", "It survives, as at 0.5", "It removes A"],
      answer: 0,
      why: "IoU 0.14 is above 0.05, so A treats D as a duplicate. A low threshold deletes real neighbours.",
    },
  },
  {
    id: "ap-eight-predictions",
    title: "How do 8 predictions on 5 cars become one AP?",
    lesson: "detection-metrics",
    anchor: "the-worked-example",
    tab: "python",
    example: "ap-eight-predictions",
    level: "deeper",
    minutes: 4,
    steps: ["Press Run and read TP or FP for each rank.", "Find the duplicate and the box with too low an IoU.", "Change iou_thr from 0.5 to 0.6 and run again."],
    lookFor: "4 TP and 4 FP, and car B is never matched. Precision down the ranking: 1.000, 1.000, 0.667, 0.750. The all-point AP is 0.2 · (1 + 1 + 0.75 + 0.571) ≈ 0.664.",
    check: {
      question: "The box at rank 3 lies on car A with IoU 0.69. Why is it a false positive?",
      options: ["Car A was already matched at rank 1", "0.69 is below 0.5", "Its score is too low"],
      answer: 0,
      why: "Each true object can be matched only once. A second box on the same car is a duplicate.",
    },
  },
  {
    id: "iou-after-shift",
    title: "Why is a 4-pixel error worse for a small object?",
    lesson: "small-object-detection",
    anchor: "why-tiny-targets-are-hard",
    tab: "python",
    example: "iou-after-shift",
    level: "starter",
    minutes: 2,
    steps: ["Press Run and read the IoU for each box size.", "Compare the 16-pixel box with the 128-pixel box.", "Change shift from 4 to 2 and run again."],
    lookFor: "The same 4-pixel shift gives IoU 0.6 for a 16-pixel box and about 0.939 for a 128-pixel box, as in the lesson.",
    check: {
      question: "A 4-pixel shift on a 16-pixel box gives which IoU?",
      options: ["0.6", "0.939", "0.25"],
      answer: 0,
      why: "The shift is a quarter of the box's width, so a large share of each box falls outside the other.",
    },
  },
  {
    id: "harbor-nms",
    title: "Can two ships that do not touch overlap?",
    lesson: "oriented-object-detection",
    anchor: "rotated-iou-and-nms",
    tab: "python",
    example: "harbor-nms",
    level: "deeper",
    minutes: 3,
    steps: ["Press Run and read the rotated and the upright IoU.", "Read how many ships each NMS keeps.", "Change angle_deg from 45 to 0 and run again."],
    lookFor: "Two 60 × 10 ships at 45 degrees, 11 px apart: rotated IoU 0, upright IoU 0.5509. Upright NMS at 0.5 deletes one of them.",
    check: {
      question: "Which upright NMS threshold keeps both ships?",
      options: ["0.6", "0.5", "0.3"],
      answer: 0,
      why: "NMS deletes a box only when the IoU is above the threshold. 0.5509 is below 0.6, but such a high threshold also lets real duplicates through.",
    },
  },
  {
    id: "cheap-flights-cosine",
    title: "Why is 'low-cost airfare' closer to 'cheap flights' than 'cheap pizza'?",
    lesson: "embeddings",
    anchor: "worked-example-two-queries-with-no-shared-word",
    tab: "python",
    example: "cheap-flights-cosine",
    level: "starter",
    minutes: 3,
    steps: ["Press Run and read the two cosine similarities.", "Read the word-count scores and compare.", "Add \"cheap airfare\" to texts and run again."],
    lookFor: "With the example vectors, cosine gives 0.996 for 'low-cost airfare' and 0.597 for 'cheap pizza'. Word counting gives the opposite: 0 and 0.5.",
    check: {
      question: "Which text does word counting rate closer to 'cheap flights'?",
      options: ["'cheap pizza', because it shares a word", "'low-cost airfare'", "Both the same"],
      answer: 0,
      why: "A bag of words only sees shared words. Embeddings place 'cheap' near 'low-cost' and 'flights' near 'airfare'.",
    },
  },
  {
    id: "xor-hidden-layer",
    title: "Why does XOR need a hidden layer?",
    lesson: "multilayer-networks",
    anchor: "hidden-layers",
    tab: "python",
    example: "xor-network",
    level: "deeper",
    minutes: 3,
    steps: ["Press Run and read the rounded predictions.", "Set hidden = 1 and run again.", "Compare the loss curves and the learned regions of the two runs."],
    lookFor: "With 4 hidden neurons the rounded output is 0 1 1 0, the XOR table. The lesson shows that two hidden neurons are enough: each draws one line, and the output combines them.",
    check: {
      question: "Why can one neuron not learn XOR?",
      options: ["It draws one straight line, and XOR needs two", "It has too few training examples", "Its learning rate is too small"],
      answer: 0,
      why: "The two points that should give 1 sit on opposite corners. No single straight line separates them from the other two.",
    },
  },
  {
    id: "learning-rate-bowl",
    title: "What happens when the learning rate is too large?",
    lesson: "gradient-descent",
    anchor: "try-it",
    tab: "python",
    example: "gd-bowl",
    level: "starter",
    minutes: 2,
    steps: ["Press Run and compare the three paths.", "Set the last learning rate to 0.11 and run again.", "Read the final loss of each run."],
    lookFor:
      "On the bowl x² + 10y² each step multiplies y by 1 - 20 · lr. Below 0.1 the steps settle; above 0.1 each step overshoots further than the last. The lesson: too small is slow, too large overshoots and diverges.",
    check: {
      question: "What does a learning rate that is too large do?",
      options: ["The steps overshoot and the loss grows", "Training gets slower but still converges", "Nothing, the bowl has one minimum"],
      answer: 0,
      why: "Each step jumps past the minimum to a point higher up the other side, so the jumps grow.",
    },
  },
  {
    id: "train-a-neuron",
    title: "Can a neuron learn with a huge learning rate?",
    lesson: "gradient-descent",
    anchor: "training-a-neuron",
    tab: "python",
    example: "neuron",
    level: "starter",
    minutes: 3,
    steps: ["Press Run and look at the boundary between the two clouds.", "Set lr to 3 and run again.", "Compare the loss curves of both runs."],
    lookFor: "Gradient descent moves the boundary step by step. The lesson: the learning rate sets the step size; too small is slow, too large overshoots.",
    check: {
      question: "What does the learning rate set?",
      options: ["The size of each step", "The number of steps", "The number of neurons"],
      answer: 0,
      why: "Each update is the learning rate times the slope, so it scales every step.",
    },
  },
  {
    id: "iou-numpy",
    title: "How do you compute IoU in NumPy?",
    lesson: "object-detection",
    anchor: "measuring-overlap-with-iou",
    tab: "python",
    example: "iou",
    level: "starter",
    minutes: 2,
    steps: ["Press Run and read the IoU.", "Move the predicted box to [60, 60, 140, 140] and run again.", "Make the two boxes identical and run again."],
    lookFor: "Identical boxes give IoU 1 and boxes that do not overlap give 0. The lesson's example 1: 7,200 / 12,800 = 0.5625.",
    check: {
      question: "Two boxes share 7,200 pixels and cover 12,800 together. What is their IoU?",
      options: ["0.5625", "0.72", "1.78"],
      answer: 0,
      why: "IoU is the intersection divided by the union: 7,200 / 12,800 = 0.5625.",
    },
  },
  {
    id: "nms-by-hand",
    title: "What does a low NMS threshold remove?",
    lesson: "object-detection",
    anchor: "non-maximum-suppression",
    tab: "python",
    example: "nms",
    level: "deeper",
    minutes: 3,
    steps: ["Press Run: 15 boxes in, how many out?", "Lower iou_threshold to 0.1 and run again.", "Look at the two overlapping objects on the left."],
    lookFor: "NMS keeps the best box, removes the boxes that overlap it by more than the threshold, and repeats. With a low threshold it also removes a correct box of a neighbouring object.",
    check: {
      question: "Why does a very low IoU threshold lose real objects?",
      options: ["Even a small overlap with a kept box counts as a duplicate", "It keeps too many boxes", "It changes the scores"],
      answer: 0,
      why: "Neighbours overlap a little. Below that overlap, NMS cannot tell a neighbour from a duplicate.",
    },
  },
  {
    id: "pr-curve",
    title: "How does one confident mistake lower AP?",
    lesson: "detection-metrics",
    anchor: "step-2-precision-and-recall-down-the-ranking",
    tab: "python",
    example: "precision-recall-ap",
    level: "deeper",
    minutes: 3,
    steps: ["Press Run and read the AP.", "Flip the first True in hits to False and run again.", "Compare the two curves."],
    lookFor: "Walking down the ranking, precision is TP divided by the boxes so far. In the lesson it goes 1.000, 1.000, 0.667, 0.750: a false positive at rank 3 lowers every later value.",
    check: {
      question: "Why does a mistake at rank 1 hurt AP more than one at rank 8?",
      options: ["It lowers precision at every later rank", "AP only reads the first box", "It removes a true object"],
      answer: 0,
      why: "Precision at each rank counts all boxes above it, so an early false positive is in every count.",
    },
  },
  {
    id: "gan-collapse",
    title: "Can you make a GAN collapse?",
    lesson: "gans",
    anchor: "what-goes-wrong",
    tab: "python",
    example: "gan-ring",
    level: "deeper",
    minutes: 5,
    steps: ["Press Run and read how many of the 8 groups are covered.", "Set G_STEPS to 10 in the third line and run again.", "Compare the last picture of both runs."],
    lookFor: "With one step each, the fakes spread over all eight groups. With ten generator steps for each step of the judge, they crowd into one place and cover at most one group.",
    check: {
      question: "Why does the generator crowd into one place?",
      options: ["One good spot fools a judge that learns too slowly", "It has too few neurons for eight groups", "The real data has only one group"],
      answer: 0,
      why: "The same network covers all eight groups with a balanced training. Without a quick answer from the judge, one spot is enough to win.",
    },
  },
  {
    id: "shuffled-places",
    title: "What is a picture without the places of its pieces?",
    lesson: "vision-transformers",
    anchor: "what-the-model-looks-at",
    tab: "python",
    example: "patches-shuffled",
    level: "starter",
    minutes: 3,
    steps: ["Press Run and read the four scores.", "Compare the second and the third one.", "Set P = 4 and run again."],
    lookFor: "In order: 96 %. Shuffled test pictures: 9 %, as bad as guessing. Trained on the same shuffle: 96 % again, because each place still means the same thing every time.",
    check: {
      question: "Why does the model score 96 % again when training and test pictures are shuffled in the same way?",
      options: ["Each place holds the same part of the digit in every picture", "Shuffling makes digits easier", "The model puts the patches back in order"],
      answer: 0,
      why: "The model does not need the usual order, only a consistent one. A position tells it which piece it is looking at.",
    },
  },
  {
    id: "yolo-low-threshold",
    title: "How many boxes does a careless threshold let through?",
    lesson: "yolo-one-pass",
    anchor: "from-all-answers-to-a-few-boxes",
    tab: "python",
    example: "yolo-output",
    level: "starter",
    minutes: 4,
    steps: ["Press Run: 3,549 answers become 16, then 3 boxes.", "Set CONF to 0.05 in the fourth line and run again.", "Set CONF back to 0.3 and IOU to 0.9."],
    lookFor: "A low threshold lets weak false boxes in, all with scores near 0.05. A high IoU limit keeps the doubles of real objects, with good scores.",
    check: {
      question: "A colleague sees five good boxes on the same dog. Which number should change?",
      options: ["The IoU limit of NMS should be lower", "The score threshold should be lower", "The network needs more classes"],
      answer: 0,
      why: "The doubles overlap a lot. With a lower limit, NMS treats them as the same object. Their scores are fine.",
    },
  },
  {
    id: "yolo-one-class",
    title: "Does a YOLO for one class get much smaller?",
    lesson: "yolo-blocks",
    anchor: "the-whole-network",
    tab: "python",
    example: "yolo-weights",
    level: "starter",
    minutes: 3,
    steps: ["Press Run and note the total of size n.", "Set classes = 1 in the third line and run again.", "Compare backbone, neck and head."],
    lookFor: "Only the head changes: from 897,664 to 751,507 weights for size n. The total falls by less than 5 %.",
    check: {
      question: "Why does the total hardly change?",
      options: ["The backbone and the neck do not depend on the classes", "One class needs as many labels as 80", "The box needs 80 numbers"],
      answer: 0,
      why: "The classes only appear in the last layers of the head. Everything before finds features that serve all classes.",
    },
  },
  {
    id: "yolo-iou-stuck",
    title: "Why do 143 of 200 boxes never move?",
    lesson: "yolo-training",
    anchor: "the-loss-for-the-box",
    tab: "python",
    example: "box-loss-race",
    level: "deeper",
    minutes: 5,
    steps: ["Press Run and read the line for IoU.", "Compare with GIoU and CIoU.", "Change -0.8, 0.8 to -0.3, 0.3 and run again."],
    lookFor: "With plain IoU, the 143 boxes that do not touch their target stay where they are. GIoU and CIoU bring all 200 home. When almost all boxes overlap at the start, the three losses end nearly the same.",
    check: {
      question: "What is special about the 143 boxes?",
      options: ["They do not overlap their target, so the IoU loss has no slope", "They are too large", "Their targets have another class"],
      answer: 0,
      why: "IoU is 0 for them, and also after any small move. A flat loss gives no direction.",
    },
  },
  {
    id: "two-lost-objects",
    title: "Where did the second stage lose the objects?",
    lesson: "one-vs-two-stage",
    anchor: "how-many-proposals",
    tab: "python",
    example: "proposal-recall",
    level: "starter",
    minutes: 4,
    steps: ["Press Run and read the line for 50 proposals.", "Set OBJECTS to 30 in the fourth line and run again.", "Set OBJECTS back to 6 and SKILL to 1.5."],
    lookFor: "With 6 objects, 50 proposals let 91 % of them through. With 30 objects it is 85 %, and with a poor first stage only 45 %.",
    check: {
      question: "A two-stage detector misses many people in a crowd. All boxes that it does give are right. What do you check first?",
      options: ["Whether the missed people had a proposal at all", "Whether the second stage has enough layers", "Whether the final score threshold is too low"],
      answer: 0,
      why: "An object without a proposal cannot come back. Raise the number of proposals, or improve the first stage, before you touch the second one.",
    },
  },
];

const exampleIds = new Set(examples.map((e) => e.id));

/** Every mission whose example exists. Python missions for examples that are not written yet are hidden. */
export const MISSIONS: Mission[] = ALL.filter((m) => m.tab !== "python" || exampleIds.has(m.example));

export const MISSION_BY_ID: Record<string, Mission> = Object.fromEntries(MISSIONS.map((m) => [m.id, m]));

export const TAB_LABELS: Record<TabId, string> = { proc: "Procedures", teach: "Train your own", fix: "Fix the model", images: "Image lab", detection: "Detection lab", python: "Python", ops: "Image operations", gallery: "All lesson demos", live: "Live detector" };

export function missionsOf(tab: TabId) {
  return MISSIONS.filter((m) => m.tab === tab);
}

export function missionsForLesson(slug: string) {
  return MISSIONS.filter((m) => m.lesson === slug);
}

/** "Lesson 13" and the lesson title, numbered by the course order. */
export function lessonInfo(slug: string) {
  return { number: lessonNumber(slug), title: getLesson(slug)?.title ?? slug };
}

export function lessonHref(m: Mission) {
  return `/lessons/${m.lesson}${m.anchor ? `#${m.anchor}` : ""}`;
}

/** The next mission after this one, preferring one that is not done yet. */
export function nextMission(id: string, done: Set<string>): Mission | undefined {
  const i = MISSIONS.findIndex((m) => m.id === id);
  const order = [...MISSIONS.slice(i + 1), ...MISSIONS.slice(0, Math.max(i, 0))];
  return order.find((m) => !done.has(m.id)) ?? order[0];
}
