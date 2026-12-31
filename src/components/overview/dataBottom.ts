import { lessons, type Lesson } from "@/content/lessons";
import { COLORS } from "./data";

export function lessonByWeek(week: number): Lesson {
  const l = lessons.find((x) => x.week === week);
  if (!l) throw new Error(`Unknown lesson number: ${week}`);
  return l;
}

export function lessonBySlug(slug: string): Lesson {
  const l = lessons.find((x) => x.slug === slug);
  if (!l) throw new Error(`Unknown lesson: ${slug}`);
  return l;
}

/* ---------- COCO detection ---------- */

export type DetectorFamily = "two-stage" | "one-stage" | "transformer";

export const detectorFamilyColor: Record<DetectorFamily, string> = {
  "two-stage": COLORS.orange,
  "one-stage": COLORS.cyan,
  transformer: COLORS.pink,
};

export const detectorFamilyLabel: Record<DetectorFamily, string> = {
  "two-stage": "Two-stage",
  "one-stage": "One-stage",
  transformer: "Transformer",
};

/** Box AP@[.5:.95] on COCO test-dev, as reported in each original paper. `val` marks a result on val instead. */
export const cocoDetectors: { name: string; year: number; ap: number; family: DetectorFamily; val?: boolean }[] = [
  { name: "Fast R-CNN", year: 2015, ap: 19.7, family: "two-stage" },
  { name: "Faster R-CNN", year: 2015, ap: 21.9, family: "two-stage" },
  { name: "YOLOv2", year: 2016, ap: 21.6, family: "one-stage" },
  { name: "SSD512", year: 2016, ap: 26.8, family: "one-stage" },
  { name: "RetinaNet", year: 2017, ap: 39.1, family: "one-stage" },
  { name: "Mask R-CNN", year: 2017, ap: 39.8, family: "two-stage" },
  { name: "DETR", year: 2020, ap: 42.0, family: "transformer", val: true },
];

/* ---------- Datasets ---------- */

export type Dataset = {
  name: string;
  year: number;
  images: number;
  /** How the number is counted. */
  what: string;
  task: string;
  color: string;
  approx?: boolean;
};

export const datasets: Dataset[] = [
  { name: "CIFAR-10", year: 2009, images: 60_000, what: "tiny 32 by 32 pixel images", task: "10 classes", color: COLORS.slate },
  { name: "MNIST", year: 1998, images: 70_000, what: "handwritten digits", task: "10 digits", color: COLORS.violet },
  { name: "COCO", year: 2014, images: 330_000, what: "images in total, over 200,000 of them labelled", task: "boxes and outlines, 80 object categories", color: COLORS.orange },
  { name: "ILSVRC subset", year: 2012, images: 1_280_000, what: "training images used by the ImageNet challenge", task: "1,000 classes", color: COLORS.cyan, approx: true },
  { name: "ImageNet", year: 2009, images: 14_000_000, what: "labelled images in the full dataset", task: "thousands of categories", color: COLORS.amber, approx: true },
];

/* ---------- Model families ---------- */

export type Family = {
  id: string;
  name: string;
  short: string;
  color: string;
  group: "Networks" | "Detectors";
  input: string;
  output: string;
  idea: string;
  uses: string;
  strengths: string;
  limits: string;
  first: string;
  year: number;
  /** Lesson slugs; empty when the course has no lesson on it. */
  lessons: string[];
};

export const families: Family[] = [
  {
    id: "mlp",
    name: "Multi-layer perceptron",
    short: "MLP",
    color: COLORS.violet,
    group: "Networks",
    input: "A fixed-length list of numbers",
    output: "Class scores or a number",
    idea: "Layers of neurons. Every neuron is connected to every input of its layer.",
    uses: "Small tabular tasks, and the last layers of larger networks",
    strengths: "Simple, and it can fit almost any function with enough neurons",
    limits: "Ignores the layout of pixels and the order of words. Needs many weights for large inputs.",
    first: "Rumelhart, Hinton and Williams' backpropagation paper",
    year: 1986,
    lessons: ["multilayer-networks", "backpropagation"],
  },
  {
    id: "cnn",
    name: "Convolutional network",
    short: "CNN",
    color: COLORS.amber,
    group: "Networks",
    input: "An image, a grid of pixels",
    output: "Class scores or feature maps",
    idea: "Small filters slide over the image. The same weights are reused at every position.",
    uses: "Image classification, medical images, backbones for detectors",
    strengths: "Few weights for its size. Uses the fact that nearby pixels belong together.",
    limits: "Sees small patches first, so the whole scene comes late. Needs many labelled images.",
    first: "LeNet-5",
    year: 1998,
    lessons: ["convolutions", "cnn-architectures"],
  },
  {
    id: "rnn",
    name: "Recurrent network and LSTM",
    short: "RNN, LSTM",
    color: COLORS.blue,
    group: "Networks",
    input: "A sequence, read one step at a time",
    output: "A sequence, or one label for the whole sequence",
    idea: "A hidden state is carried from step to step. LSTM gates decide what to keep and what to forget.",
    uses: "Speech, translation before transformers, time series",
    strengths: "Handles sequences of any length with a small memory",
    limits: "Slow to train, because each step waits for the one before. Still loses track over very long sequences.",
    first: "LSTM",
    year: 1997,
    lessons: [],
  },
  {
    id: "transformer",
    name: "Self-attention network",
    short: "Transformer",
    color: COLORS.pink,
    group: "Networks",
    input: "A sequence of tokens: word pieces or image patches",
    output: "One vector per token",
    idea: "Attention: every token looks at every other token and takes what it needs.",
    uses: "Translation, text understanding, and images as the Vision Transformer",
    strengths: "Trains in parallel on GPUs. Links words that are far apart.",
    limits: "The cost grows with the square of the sequence length. Needs a lot of training data.",
    first: "\"Attention Is All You Need\"",
    year: 2017,
    lessons: ["attention"],
  },
  {
    id: "llm",
    name: "Large language model",
    short: "LLM",
    color: COLORS.green,
    group: "Networks",
    input: "A text prompt, split into tokens",
    output: "The next token, repeated to write a reply",
    idea: "A transformer pretrained to predict the next token on huge amounts of text, then tuned to follow instructions.",
    uses: "Chat assistants, writing, summaries, code",
    strengths: "One model does many tasks, described in plain words in the prompt",
    limits: "Can state wrong facts with confidence. Costly to train and to run.",
    first: "GPT-3",
    year: 2020,
    lessons: ["how-llms-generate", "how-llms-are-trained"],
  },
  {
    id: "two-stage",
    name: "Two-stage detector",
    short: "Two-stage",
    color: COLORS.orange,
    group: "Detectors",
    input: "An image",
    output: "Boxes, each with a class and a score",
    idea: "First propose regions that may hold an object, then classify and refine each region.",
    uses: "Accurate detection, and pixel masks per object with Mask R-CNN",
    strengths: "Accurate. Easy to extend with extra heads, such as masks.",
    limits: "Slower than one-stage detectors, because of the second stage",
    first: "R-CNN",
    year: 2014,
    lessons: ["two-stage-detectors"],
  },
  {
    id: "one-stage",
    name: "One-stage detector",
    short: "One-stage",
    color: COLORS.cyan,
    group: "Detectors",
    input: "An image",
    output: "Boxes, each with a class and a score",
    idea: "Predict all boxes and classes in one pass over a grid of positions.",
    uses: "Real-time video, robots, cameras in cars",
    strengths: "Fast enough for video",
    limits: "Predicts many overlapping boxes, so non-maximum suppression (NMS) must remove duplicates",
    first: "YOLO",
    year: 2016,
    lessons: ["one-stage-detectors"],
  },
  {
    id: "detr",
    name: "Detection transformer",
    short: "DETR",
    color: COLORS.pink,
    group: "Detectors",
    input: "An image",
    output: "A fixed-size set of boxes, some marked as no object",
    idea: "A transformer predicts a set of boxes, matched one to one to the real objects.",
    uses: "Detection without anchors or NMS",
    strengths: "A short, simple pipeline with no hand-tuned post-processing",
    limits: "The first version needed long training and did worse on small objects",
    first: "DETR",
    year: 2020,
    lessons: ["one-stage-detectors"],
  },
];

/* ---------- Which model for which task ---------- */

export const taskChoices: { task: string; example: string; pick: string; color: string; lessons: string[] }[] = [
  { task: "Name what is in an image", example: "Is this a cat or a dog?", pick: "CNN or Vision Transformer", color: COLORS.amber, lessons: ["cnn-architectures", "vision-transformers"] },
  { task: "Find every object in an image", example: "Boxes around each car and person", pick: "Detector: two-stage, one-stage or DETR", color: COLORS.orange, lessons: ["two-stage-detectors", "one-stage-detectors"] },
  { task: "Read or write text", example: "Summarise an email, answer a question", pick: "Transformer or LLM", color: COLORS.green, lessons: ["attention", "how-llms-generate"] },
  { task: "Predict from a table of numbers", example: "House price from size and location", pick: "Classic ML, such as gradient boosting", color: COLORS.violet, lessons: ["python-ml-toolbox"] },
  { task: "Follow a signal over time", example: "Sensor readings, speech", pick: "RNN, LSTM or transformer", color: COLORS.blue, lessons: ["attention"] },
];

/* ---------- Learning paths ---------- */

// Each path covers whole modules, so its lessons follow the course when lessons are added or moved.
const pathDefs: { id: string; title: string; text: string; modules: string[]; color: string }[] = [
  { id: "basics", title: "Start from zero", text: "Data, a first model, one neuron, then deep networks and how to train them well.", modules: ["foundations", "neural-networks", "training"], color: COLORS.violet },
  { id: "vision", title: "Vision path", text: "Convolutions, CNN architectures, then detectors, the YOLO family and how AP and mAP measure them.", modules: ["vision", "detection"], color: COLORS.amber },
  { id: "language", title: "Language path", text: "Words as vectors, attention and transformers, then how LLMs generate and are trained.", modules: ["sequences"], color: COLORS.green },
  { id: "tools", title: "Tools path", text: "The Python libraries real projects use, from NumPy and scikit-learn to PyTorch and OpenCV.", modules: ["tools"], color: COLORS.blue },
  { id: "generative", title: "Generative path", text: "Inside a transformer, transformers that see, then GANs and diffusion that make new pictures.", modules: ["generative"], color: COLORS.pink },
  { id: "yolo", title: "YOLO in depth", text: "A real YOLO opened up: its pass, its blocks, its training, its features, and how to experiment with it.", modules: ["yolo"], color: COLORS.cyan },
];

export const paths: { id: string; title: string; text: string; from: number; to: number; color: string }[] = pathDefs.map(({ modules: mods, ...p }) => {
  const weeks = lessons.filter((l) => mods.includes(l.module)).map((l) => l.week);
  return { ...p, from: Math.min(...weeks), to: Math.max(...weeks) };
});

export function pathLessons(from: number, to: number): Lesson[] {
  return lessons.filter((l) => l.week >= from && l.week <= to);
}
