// Hover tips of the Image operations lab, by the `data` name of each choice row and the label of each slider.
// The ops components use Segmented and Slider from ./ui, which look the tips up here.
import { KERNELS } from "./grid";

const kernelTips: Record<string, string> = Object.fromEntries(KERNELS.map((k) => [k.id, `Use the ${k.label.toLowerCase()} kernel. ${k.about}`]));

export const SEG_TIPS: Record<string, Record<string, string>> = {
  "conv-example": {
    edge: "Load lesson 12's 6 × 6 image: dark on the left, bright on the right, with an edge kernel.",
    speck: "Load lesson 12's grey wall of 100 with one noisy speck of 190, and the box blur.",
    running: "Load lesson 13's 5 × 5 image with a vertical edge, and the box blur.",
  },
  "conv-kernel": kernelTips,
  "filter-kernel": { ...kernelTips, custom: "Type your own 9 weights into the kernel grid." },
  "conv-pad": {
    "0": "No border: the window only visits full positions, so the output is smaller than the input.",
    "1": "Add a border of 1 pixel, so a 3 × 3 kernel keeps the size at stride 1.",
    "2": "Add a border of 2 pixels: the output grows larger than the input.",
  },
  "conv-fill": {
    zero: "Fill the border with 0. A blur then darkens the edges of the image.",
    reflect: "Fill the border with a mirror of the pixels next to it. Edges keep their brightness.",
    replicate: "Repeat the edge pixel into the border.",
  },
  "conv-stride": {
    "1": "Move the window 1 pixel at a time: every position is computed.",
    "2": "Move the window 2 pixels at a time: the output is about half as wide.",
    "3": "Move the window 3 pixels at a time: the output is about a third as wide.",
  },
  "filter-example": {
    running: "Load lesson 13's image: dark on the left, bright on the right.",
    speck: "Load lesson 12's grey wall with one speck of 190.",
  },
  "filter-passes": {
    "1": "Apply the kernel once to the photo.",
    "3": "Apply the kernel 3 times in a row: each pass blurs a little more.",
    "6": "Apply the kernel 6 times in a row: a much stronger blur.",
  },
  "grad-view": {
    mag: "Show the edge strength: the length of the arrow (Gx, Gy).",
    dir: "Show the edge direction: the angle of the arrow (Gx, Gy).",
    gx: "Show Gx only: how fast the brightness changes from left to right.",
    gy: "Show Gy only: how fast the brightness changes from top to bottom.",
  },
  "median-example": {
    speck: "Load 8 pixels of 2 and one speck of 9, where the median and the mean differ most.",
    edge: "Load the running example with an edge, to see which filter keeps it sharp.",
  },
  "median-amount": {
    "4": "Make 4 % of the pixels black or white.",
    "10": "Make 10 % of the pixels black or white.",
    "20": "Make 20 % of the pixels black or white: the median starts to fail.",
  },
  "fm-filter": {
    v: "A filter that responds where the image gets brighter to the right.",
    h: "A filter that responds where the image gets brighter downwards.",
    d: "A filter that responds to edges from the bottom-left to the top-right.",
  },
  "rf-preset": {
    three: "A small network with a pooling layer in the middle, to see the field grow faster after it.",
    digit: "The digit network of lesson 14.",
    vgg: "Three 3 × 3 convolutions in a row, as in VGG: together they see 7 × 7 pixels.",
  },
  "canny-view": {
    blur: "Step 1: a Gaussian blur removes noise before the gradients.",
    mag: "Step 2: the gradient strength at every pixel.",
    thin: "Step 3: keep only the strongest pixel across each edge, so edges are 1 pixel wide.",
    final: "Step 4: hysteresis keeps strong edges, and weak edges that touch them.",
  },
  "harris-patch": {
    flat: "A flat patch: no change in any direction, so R is near 0.",
    edge: "An edge: change in one direction only, so R is negative.",
    corner: "A corner: change in two directions, so R is positive.",
  },
  "hog-cellsize": {
    "6": "Small cells of 6 pixels: finer detail, more numbers per image.",
    "8": "Cells of 8 pixels, as in the original HOG paper.",
    "12": "Large cells of 12 pixels: coarser shapes, fewer numbers.",
  },
  "ii-click": {
    rect: "Clicking the image picks the corners of the rectangle to sum.",
    edit: "Clicking the image lets you type a new number.",
  },
  "ii-win": {
    "12": "Sum 12 × 12 windows.",
    "24": "Sum 24 × 24 windows, as in the Viola-Jones face detector.",
    "48": "Sum 48 × 48 windows: still 4 lookups each.",
  },
  "morph-op": {
    erode: "Keep a pixel white only if the whole element fits in white: shapes shrink.",
    dilate: "Make a pixel white if the element touches any white: shapes grow.",
    open: "Erode, then dilate: removes small specks and keeps the big shapes.",
    close: "Dilate, then erode: fills small holes and gaps.",
  },
  "rs-mode": {
    nearest: "Copy the nearest pixel: blocky, but no new values.",
    linear: "Blend the two nearest pixels by distance: smoother.",
  },
  "pool-mode": {
    max2: "Keep the largest value of each 2 × 2 window: the strongest response survives.",
    avg2: "Keep the mean of each 2 × 2 window: every value counts.",
    max3: "Max over 3 × 3 windows that overlap, moving 2 at a time.",
    gap: "One mean for the whole map: one number per channel.",
    conv2: "A learned kernel moved 2 pixels at a time shrinks the map instead of pooling.",
  },
  "pool-factor": {
    "2": "Pool once: half as wide and half as high.",
    "4": "Pool twice: a quarter as wide.",
    "8": "Pool 3 times: an eighth as wide. Small details disappear.",
  },
  "sw-stride": {
    "1": "Try the template at every position.",
    "2": "Skip every other position: 4 times less work, and a match can be missed.",
  },
  "sw-from": {
    photo: "Cut the template from the photo itself, so one place matches perfectly.",
    grid: "Use the 3 × 3 template above, enlarged.",
  },
  "sw-scale": {
    "0": "Search the photo at full size.",
    "1": "Search the photo shrunk to 75 %, to find objects larger than the template.",
    "2": "Search the photo shrunk to 50 %, to find objects twice as large.",
  },
};

const SLIDER_TIPS: [string, string][] = [
  ["Low threshold", "Weak edges above this are kept if they touch a strong edge. Lower joins more broken edges and lets in noise."],
  ["High threshold", "Gradients above this are sure edges. Higher keeps only the clearest edges."],
  ["Keep responses above", "Corners weaker than this share of the strongest are dropped. Lower shows more corners."],
  ["Add to every pixel", "Makes the whole patch brighter. LBP codes compare neighbours, so they do not change."],
  ["Threshold", "Pixels above this become white, the others black. Higher keeps only the brightest parts."],
  ["Element size", "The size of the structuring element. Larger removes bigger specks and fills bigger holes."],
  ["Shrink to", "The size of the smaller image. Lower throws away more pixels and shows more aliasing."],
  ["Template size", "The side of the patch to find. Larger is more specific and slower."],
  ["Stride", "How many pixels the window moves at a time. Higher is faster and can miss the best place."],
  ["Score threshold", "Matches below this similarity are hidden. Lower shows more matches, and more wrong ones."],
];

export function sliderTip(label: unknown): string | undefined {
  const text = typeof label === "string" ? label : "";
  return SLIDER_TIPS.find(([k]) => text.startsWith(k))?.[1];
}
