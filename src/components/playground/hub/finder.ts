// Everything the start page can open directly: used by its search box and its "I want to" links.
import { FILTER_OPS } from "../imagelab/filters";
import { RECIPES } from "../imagelab/recipes";
import { CASES } from "../fix/cases";
import { CATALOG } from "../gallery/catalog";
import { MISSIONS } from "../missions";
import type { Mission } from "../missions";
import { OPS } from "../ops/catalog";
import type { OpId } from "../ops/catalog";
import { PROC_META } from "../proc/meta";
import { COMPARE } from "../proc/store";
import { examples } from "../python/examples";
import type { ImagePreset } from "../ImageLab";

/** A place in the Playground. */
export type Target =
  | { tab: "proc"; proc: string }
  | { tab: "ops"; op: OpId }
  | { tab: "images"; preset: Omit<ImagePreset, "n"> }
  | { tab: "python"; example: string }
  | { tab: "gallery"; demo: string }
  | { tab: "live" }
  | { tab: "detection" }
  | { tab: "teach" }
  | { tab: "fix"; case?: string }
  | { tab: "mission"; mission: Mission };

export type Found = { kind: "Procedure" | "Operation" | "Photo filter" | "Photo recipe" | "Python" | "Mission" | "Case" | "Demo"; title: string; line: string; words: string; to: Target };

/** Kinds in the order they win when two results match equally well. */
export const KINDS: Found["kind"][] = ["Procedure", "Operation", "Photo filter", "Photo recipe", "Python", "Mission", "Case", "Demo"];

const GROUP_WORDS = { cnn: "cnn", detect: "detection detector", classify: "classification classifier", train: "training", llm: "language model llm chatbot", gen: "generative ai image generation", yolo: "yolo detector detection" };

export const ALL_ITEMS: Found[] = [
  ...Object.entries(PROC_META).map(([id, m]): Found => ({ kind: "Procedure", title: m.name, line: m.line, words: `${m.words} ${GROUP_WORDS[m.group]}`, to: { tab: "proc", proc: id } })),
  { kind: "Procedure", title: "Six classifiers, one dataset", line: "Logistic regression, k-NN, tree, forest and two SVMs side by side.", words: "compare classification random forest svm rbf kernel logistic decision tree border", to: { tab: "proc", proc: COMPARE } },
  ...OPS.map((o): Found => ({ kind: "Operation", title: o.label, line: o.blurb, words: o.id, to: { tab: "ops", op: o.id } })),
  ...FILTER_OPS.map((o): Found => ({ kind: "Photo filter", title: o.label, line: o.about, words: `${o.group} opencv cv2`, to: { tab: "images", preset: { filter: { op: o.id } } } })),
  ...RECIPES.map((r): Found => ({ kind: "Photo recipe", title: r.title, line: r.usedIn, words: "pipeline opencv", to: { tab: "images", preset: { recipe: r.id } } })),
  ...examples.map((e): Found => ({ kind: "Python", title: e.title, line: e.about, words: `${e.topic} ${e.level} ${e.id} numpy code`, to: { tab: "python", example: e.id } })),
  ...MISSIONS.map((m): Found => ({ kind: "Mission", title: m.title, line: m.steps[0], words: m.tab, to: { tab: "mission", mission: m } })),
  ...CASES.map((c): Found => ({ kind: "Case", title: c.name, line: c.says, words: "fix the model broken case diagnose debug", to: { tab: "fix", case: c.id } })),
  ...CATALOG.map((d): Found => ({ kind: "Demo", title: d.title, line: d.about, words: `${d.topic} ${d.kind}`, to: { tab: "gallery", demo: d.id } })),
];

const plain = (s: string) => s.toLowerCase().replace(/neighbor/g, "neighbour").replace(/[^a-z0-9.+]+/g, " ");
const SKIP = new Set("a an and for how i in is of on the to what with".split(" "));
const HAY = ALL_ITEMS.map((f) => ({ title: ` ${plain(f.title)}`, words: ` ${plain(f.words)}`, line: ` ${plain(f.line)}` }));

/** The best matches: every word must occur. Titles count most, then the search words, then the description. */
export function find(query: string, max = 12): Found[] {
  const terms = plain(query).split(" ").filter((t) => t && !SKIP.has(t));
  if (!terms.length) return [];
  const hits: { f: Found; score: number }[] = [];
  ALL_ITEMS.forEach((f, i) => {
    let score = 0;
    for (const t of terms) {
      const h = HAY[i];
      const s = h.title.includes(` ${t}`) ? 8 : h.words.includes(` ${t}`) ? (f.kind === "Procedure" ? 8 : 6) : h.line.includes(` ${t}`) ? 2 : h.title.includes(t) ? 2 : 0;
      if (!s) return;
      score += s;
    }
    hits.push({ f, score: score + (KINDS.length - KINDS.indexOf(f.kind)) * 0.3 });
  });
  return hits.sort((a, b) => b.score - a.score).slice(0, max).map((h) => h.f);
}

/** Things people come to do, each one click from its place. */
export const INTENTS: { icon: string; text: string; to: Target }[] = [
  { icon: "🎥", text: "Teach a model my own objects", to: { tab: "teach" } },
  { icon: "🩺", text: "Find out what is wrong with a model", to: { tab: "fix" } },
  { icon: "💬", text: "See how a chatbot picks the next word", to: { tab: "proc", proc: "sampling" } },
  { icon: "🩻", text: "See inside a real YOLO", to: { tab: "gallery", demo: "YoloXrayDemo" } },
  { icon: "🧬", text: "Train a tiny YOLO from noise", to: { tab: "gallery", demo: "MiniYoloTrainDemo" } },
  { icon: "🎭", text: "Watch a GAN learn, and fail", to: { tab: "gallery", demo: "GanPlayground" } },
  { icon: "🔍", text: "See how a detector searches an image", to: { tab: "proc", proc: "sliding-window" } },
  { icon: "🧮", text: "Understand convolution, number by number", to: { tab: "proc", proc: "convolution" } },
  { icon: "✂️", text: "Remove duplicate boxes with NMS", to: { tab: "proc", proc: "nms" } },
  { icon: "⚔️", text: "Compare six classifiers", to: { tab: "proc", proc: COMPARE } },
  { icon: "⚖️", text: "Choose a threshold, see precision and recall", to: { tab: "proc", proc: "metrics" } },
  { icon: "🧹", text: "Clean a noisy photo", to: { tab: "images", preset: { sample: "portrait", filter: { op: "median", noise: "salt", amount: 8 } } } },
  { icon: "🪙", text: "Count coins in a photo", to: { tab: "images", preset: { recipe: "coins" } } },
  { icon: "✏️", text: "Find the edges in a photo", to: { tab: "images", preset: { sample: "street", filter: { op: "canny" } } } },
  { icon: "📷", text: "Detect objects in my own photo", to: { tab: "live" } },
  { icon: "🧠", text: "Train a small network in Python", to: { tab: "python", example: "xor-network" } },
];
