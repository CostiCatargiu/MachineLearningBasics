import { events, type HistoryEvent } from "@/content/history";
import { lessons } from "@/content/lessons";

export const COLORS = {
  violet: "#7c5cff",
  cyan: "#22d3ee",
  pink: "#f472b6",
  amber: "#fbbf24",
  green: "#34d399",
  orange: "#fb923c",
  blue: "#60a5fa",
  slate: "#94a3b8",
};

export function eventById(id: string): HistoryEvent {
  const e = events.find((x) => x.id === id);
  if (!e) throw new Error(`Unknown history event: ${id}`);
  return e;
}

export function lessonLink(slug?: string) {
  const l = slug ? lessons.find((x) => x.slug === slug) : undefined;
  return l ? { href: `/lessons/${l.slug}`, week: l.week, title: l.title } : undefined;
}

/** Founding ideas, in order. */
export const foundingIds = ["mcculloch-pitts", "turing-test", "dartmouth", "perceptron", "lighthill", "backprop"];

export type Thread = {
  id: string;
  label: string;
  color: string;
  summary: string;
  /** History event ids, with a short label for the timeline. */
  stops: { id: string; short: string }[];
};

export const threads: Thread[] = [
  {
    id: "ml",
    label: "Machine learning",
    color: COLORS.violet,
    summary: "Programs stop following written rules and learn their parameters from examples.",
    stops: [
      { id: "mcculloch-pitts", short: "Neuron model" },
      { id: "perceptron", short: "Perceptron" },
      { id: "samuel", short: "\"Machine learning\"" },
      { id: "backprop", short: "Backpropagation" },
      { id: "svm", short: "SVMs" },
      { id: "dbn", short: "Deep networks" },
    ],
  },
  {
    id: "vision",
    label: "Computer vision",
    color: COLORS.amber,
    summary: "Features designed by people give way to features learned from millions of labelled images.",
    stops: [
      { id: "viola-jones", short: "Face detection" },
      { id: "hog", short: "HOG features" },
      { id: "imagenet", short: "ImageNet" },
      { id: "coco", short: "COCO" },
      { id: "image-generation", short: "Text to image" },
    ],
  },
  {
    id: "cnn",
    label: "CNNs and detectors",
    color: COLORS.cyan,
    summary: "Convolutional networks read digits, then win ImageNet, then find every object in a video frame.",
    stops: [
      { id: "neocognitron", short: "Neocognitron" },
      { id: "lecun-zip", short: "Zip codes" },
      { id: "lenet5", short: "LeNet-5" },
      { id: "alexnet", short: "AlexNet" },
      { id: "resnet", short: "ResNet" },
      { id: "yolo", short: "YOLO" },
    ],
  },
  {
    id: "transformers",
    label: "Transformers",
    color: COLORS.pink,
    summary: "Attention lets a network look at every word, or image patch, at once and train in parallel.",
    stops: [
      { id: "lstm", short: "LSTM" },
      { id: "word2vec", short: "word2vec" },
      { id: "seq2seq-attention", short: "Attention" },
      { id: "transformer", short: "Transformer" },
      { id: "vit-detr", short: "ViT and DETR" },
    ],
  },
  {
    id: "llm",
    label: "Language models",
    color: COLORS.green,
    summary: "From pattern matching to transformers pretrained on huge amounts of text that follow instructions.",
    stops: [
      { id: "eliza", short: "ELIZA" },
      { id: "bert-gpt1", short: "GPT, BERT" },
      { id: "gpt2", short: "GPT-2" },
      { id: "gpt3", short: "GPT-3" },
      { id: "chatgpt", short: "ChatGPT" },
      { id: "gpt4-open", short: "Open models" },
    ],
  },
  {
    id: "tools",
    label: "Tools",
    color: COLORS.blue,
    summary: "Free libraries put the same methods in everyone's hands, in a few lines of Python.",
    stops: [
      { id: "opencv", short: "OpenCV" },
      { id: "scikit-learn", short: "scikit-learn" },
      { id: "tensorflow-keras", short: "TensorFlow, Keras" },
      { id: "pytorch", short: "PyTorch" },
    ],
  },
];

/** ILSVRC classification, top-5 error of the winning entry, in percent. */
export const imagenetErrors: { year: number; error: number; team?: string }[] = [
  { year: 2010, error: 28.2 },
  { year: 2011, error: 25.8 },
  { year: 2012, error: 15.3, team: "AlexNet" },
  { year: 2013, error: 11.7, team: "Clarifai" },
  { year: 2014, error: 6.7, team: "GoogLeNet" },
  { year: 2015, error: 3.6, team: "ResNet" },
  { year: 2016, error: 3.0, team: "Trimps-Soushen" },
  { year: 2017, error: 2.3, team: "SENet" },
];

export const HUMAN_ESTIMATE = 5;

export type ModelSize = {
  name: string;
  year: number;
  params: number;
  family: "cnn" | "transformer";
  label: "left" | "right" | "above" | "below";
};

export const modelSizes: ModelSize[] = [
  { name: "LeNet-5", year: 1998, params: 60e3, family: "cnn", label: "right" },
  { name: "AlexNet", year: 2012, params: 60e6, family: "cnn", label: "left" },
  { name: "VGG-16", year: 2014, params: 138e6, family: "cnn", label: "above" },
  { name: "ResNet-50", year: 2015, params: 25.6e6, family: "cnn", label: "below" },
  { name: "Transformer base", year: 2017, params: 65e6, family: "transformer", label: "right" },
  { name: "BERT-large", year: 2018, params: 340e6, family: "transformer", label: "right" },
  { name: "GPT-2", year: 2019, params: 1.5e9, family: "transformer", label: "right" },
  { name: "GPT-3", year: 2020, params: 175e9, family: "transformer", label: "left" },
  { name: "PaLM", year: 2022, params: 540e9, family: "transformer", label: "above" },
  { name: "Llama 3.1 405B", year: 2024, params: 405e9, family: "transformer", label: "below" },
];

export function formatParams(n: number) {
  const units: [number, string][] = [
    [1e9, "billion"],
    [1e6, "million"],
    [1e3, "thousand"],
  ];
  for (const [v, u] of units) {
    if (n >= v) return `${+(n / v).toFixed(1)} ${u}`;
  }
  return String(n);
}

export function formatShort(n: number) {
  const units: [number, string][] = [
    [1e12, "T"],
    [1e9, "B"],
    [1e6, "M"],
    [1e3, "K"],
  ];
  for (const [v, u] of units) {
    if (n >= v) return `${+(n / v).toFixed(1)}${u}`;
  }
  return String(n);
}

export function keyNumbers() {
  const years = events.map((e) => e.year);
  const first = Math.min(...years);
  const last = Math.max(...years);
  const span = Math.floor((last - first) / 10) * 10;
  const alexnet = eventById("alexnet");
  const err0 = imagenetErrors[0];
  const err1 = imagenetErrors[imagenetErrors.length - 1];
  const sizes = modelSizes.map((m) => m.params);
  const smallest = modelSizes.find((m) => m.params === Math.min(...sizes))!;
  const largest = modelSizes.find((m) => m.params === Math.max(...sizes))!;
  return [
    { value: `${span}+`, label: "years of AI", sub: `since the first neuron model in ${first}` },
    { value: String(alexnet.year), label: "deep learning wins", sub: "AlexNet takes the ImageNet challenge" },
    {
      value: `${Math.round(err0.error / err1.error)}×`,
      label: "fewer image errors",
      sub: `ImageNet top-5 error, ${err0.error}% in ${err0.year} to ${err1.error}% in ${err1.year}`,
    },
    {
      value: `${(largest.params / smallest.params / 1e6).toLocaleString("en-US")} million×`,
      label: "more parameters",
      sub: `${smallest.name} (${smallest.year}) to ${largest.name} (${largest.year})`,
    },
  ];
}
