// Rule-of-thumb scoring for SmallObjectStrategyDemo. Every answer adds or removes points, with the reason shown.

export type StrategyId = "train" | "tile" | "res" | "p2" | "aug" | "sr";

export const STRATEGIES: Record<StrategyId, { name: string; what: string; href: string; where: string }> = {
  train: { name: "Tune assignment and loss", what: "More positive points and more loss weight for small objects", href: "#better-training-for-small-objects", where: "section 22.5" },
  tile: { name: "Tiling with SAHI", what: "Run the model on overlapping crops at full resolution, then merge", href: "#seeing-more-pixels", where: "section 22.3" },
  res: { name: "Higher input resolution", what: "Train and run at 1280 instead of 640", href: "#seeing-more-pixels", where: "section 22.3" },
  p2: { name: "Extra P2 level", what: "A stride-4 head with 4 times the points of P3", href: "#better-features-for-small-objects", where: "section 22.4" },
  aug: { name: "Augment with small examples", what: "Copy-paste, Mosaic and scale jitter, plus real small examples", href: "#better-training-for-small-objects", where: "section 22.5" },
  sr: { name: "Super-resolution first", what: "A second network enlarges the image before detection", href: "#seeing-more-pixels", where: "section 22.3" },
};

export type Question = { id: string; text: string; options: { label: string; value: number }[] };

export const QUESTIONS: Question[] = [
  {
    id: "size",
    text: "How big is the object in the original image?",
    options: [
      { label: "Under 16 px", value: 10 },
      { label: "16 to 32 px", value: 24 },
      { label: "32 to 96 px", value: 60 },
      { label: "Over 96 px", value: 150 },
    ],
  },
  {
    id: "width",
    text: "How wide is the image?",
    options: [
      { label: "Up to 1280 px", value: 1280 },
      { label: "1920 px (Full HD)", value: 1920 },
      { label: "3840 px (4K) or more", value: 3840 },
    ],
  },
  {
    id: "fps",
    text: "How fast must it run?",
    options: [
      { label: "Offline, no limit", value: 0 },
      { label: "A few frames per second", value: 5 },
      { label: "Video, 25 to 30 FPS", value: 30 },
    ],
  },
  {
    id: "hw",
    text: "What runs the model?",
    options: [
      { label: "Edge device (drone, camera, board)", value: 0 },
      { label: "Server GPU", value: 1 },
    ],
  },
  {
    id: "retrain",
    text: "Can you retrain the model?",
    options: [
      { label: "Yes", value: 1 },
      { label: "No, only use it", value: 0 },
    ],
  },
  {
    id: "data",
    text: "How many labelled images do you have?",
    options: [
      { label: "A few hundred", value: 300 },
      { label: "Thousands", value: 5000 },
      { label: "Tens of thousands", value: 30000 },
    ],
  },
  {
    id: "share",
    text: "How many of your objects are small?",
    options: [
      { label: "Few (under 10 %)", value: 0 },
      { label: "Many (over half)", value: 1 },
    ],
  },
];

export const SCENARIOS: { label: string; answers: number[] }[] = [
  { label: "Drone search and rescue", answers: [0, 2, 1, 0, 0, 1, 1] },
  { label: "Ceiling-camera weapons", answers: [1, 1, 2, 1, 0, 2, 0] },
  { label: "Satellite ship counting", answers: [0, 2, 0, 1, 0, 1, 1] },
  { label: "PCB defect inspection", answers: [1, 2, 1, 0, 0, 0, 1] },
];

export type Reason = { pts: number; text: string };
export type Ranked = { id: StrategyId; total: number; reasons: Reason[] };

export function effectiveSize(answers: number[], input: number) {
  const size = QUESTIONS[0].options[answers[0]].value;
  const width = QUESTIONS[1].options[answers[1]].value;
  return (size * input) / Math.max(width, input);
}

export function score(answers: number[]): Ranked[] {
  const v = (i: number) => QUESTIONS[i].options[answers[i]].value;
  const width = v(1);
  const fps = v(2);
  const edge = v(3) === 0;
  const retrain = v(4) === 1;
  const data = v(5);
  const manySmall = v(6) === 1;
  const e640 = effectiveSize(answers, 640);
  const e1280 = effectiveSize(answers, 1280);
  const px = (x: number) => (x < 10 ? x.toFixed(1) : String(Math.round(x)));
  const r: Record<StrategyId, Reason[]> = { train: [], tile: [], res: [], p2: [], aug: [], sr: [] };
  const add = (id: StrategyId, pts: number, text: string) => r[id].push({ pts, text });

  // Tiling
  if (e640 < 12) add("tile", 3, `Resized to 640, the object is only ${px(e640)} px; a tile keeps every original pixel.`);
  else if (e640 < 24) add("tile", 1, `Resized to 640, the object is ${px(e640)} px; tiles would enlarge it.`);
  else if (e640 >= 32) add("tile", -2, `At 640 the object is already ${px(e640)} px, so tiles add little.`);
  if (e640 < 12 && e1280 < 12) add("tile", 1, `Even at 1280 it would be ${px(e1280)} px, so only tiles give it enough pixels.`);
  if (width >= 3840) add("tile", 2, "A 4K image loses five sixths of its width when resized to 640.");
  if (fps === 0) add("tile", 1, "Offline work can afford one run per tile.");
  else if (fps >= 25) add("tile", edge ? -4 : -2, `About 9 runs per Full HD frame${edge ? " will not fit 33 ms on an edge device" : " strain a 33 ms budget"}.`);
  else if (edge) add("tile", -1, "Several runs per frame on an edge device limit the frame rate.");
  if (!retrain) add("tile", 2, "Works with the model you already have, no retraining.");

  // Higher input resolution
  if (e640 < 24) add("res", 2, `Doubling the input side makes the object ${px(e1280)} px instead of ${px(e640)} px.`);
  else if (e640 >= 32) add("res", -2, `At 640 the object is already ${px(e640)} px.`);
  if (e1280 < 12) add("res", -1, `At 1280 it is still only ${px(e1280)} px.`);
  if (fps >= 25) add("res", edge ? -3 : -1, `About 4 times the computation of 640${edge ? ", hard on an edge device at video rate" : ""}.`);
  else if (fps > 0 && edge) add("res", -1, "4 times the computation on a small processor.");
  if (fps === 0) add("res", 1, "Offline, the extra time does not matter.");
  if (!retrain) add("res", -1, "Works best when the model is trained at the larger size.");

  // P2 level
  if (!retrain) add("p2", -5, "Needs a new head and retraining.");
  if (manySmall) add("p2", 3, "Most objects are small: the luggage study needed P2 when 75 % were small or medium.");
  else add("p2", -2, "Few small objects: the weapons study (8.3 % small) saw no consistent gain from P2.");
  if (e640 < 24) add("p2", 1, "Gives a tiny object 4 times the points it has on P3.");
  if (edge && fps >= 25) add("p2", -1, "Adds 25,600 points and the largest feature maps.");

  // Assignment and loss tuning
  if (!retrain) add("train", -5, "Needs retraining.");
  else {
    add("train", 2, "Costs nothing at inference time.");
    if (fps >= 25) add("train", 1, "Keeps the frame time unchanged at video rate.");
    if (!manySmall) add("train", 1, "When small objects are rare, weighting them in the loss stops large ones from dominating (weapons study).");
  }

  // Augmentation
  if (!retrain) add("aug", -5, "Needs retraining.");
  else {
    add("aug", 1, "Free at inference time.");
    if (data <= 300) add("aug", 2, "Little labelled data: augmentation makes more small examples.");
    if (!manySmall) add("aug", 1, "Copy-paste adds the rare small objects to more images.");
  }

  // Super-resolution
  add("sr", -1, "Invents texture, which can create or hide an object.");
  if (fps >= 25) add("sr", -2, "A second network on every frame.");
  if (e640 < 12 && fps === 0) add("sr", 1, "Offline, very small objects may be worth the extra network.");
  if (!retrain) add("sr", 1, "The detector itself stays unchanged.");

  return (Object.keys(r) as StrategyId[])
    .map((id) => ({ id, reasons: r[id], total: r[id].reduce((s, x) => s + x.pts, 0) }))
    .sort((a, b) => b.total - a.total);
}
