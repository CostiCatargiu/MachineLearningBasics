// Toy data for OpenVocabDetectDemo: a drawn street scene, candidate regions with example region
// embeddings, a keyword "text encoder", scoring by cosine similarity, a threshold and class-wise NMS.

function cosine(a: number[], b: number[]) {
  const na = Math.hypot(...a);
  const nb = Math.hypot(...b);
  if (na === 0 || nb === 0) return 0;
  return a.reduce((s, x, i) => s + x * b[i], 0) / (na * nb);
}

export const DET_FEATURES = ["person", "vehicle", "engine", "animal", "cat-like", "bag", "on back", "luggage", "plant", "light"] as const;
type F = (typeof DET_FEATURES)[number];
const v = (o: Partial<Record<F, number>>) => DET_FEATURES.map((f) => o[f] ?? 0);

export type Box = { x: number; y: number; w: number; h: number };
export type Region = Box & { id: number; what: string; emb: number[] };

// Candidate regions as a detector's first stage would propose them. Example values, chosen by hand.
export const REGIONS: Region[] = [
  { id: 0, what: "person", x: 108, y: 128, w: 78, h: 204, emb: v({ person: 0.95, bag: 0.2, "on back": 0.15 }) },
  { id: 1, what: "person (shifted copy)", x: 116, y: 142, w: 74, h: 182, emb: v({ person: 0.9, bag: 0.25, "on back": 0.2, plant: 0.1 }) },
  { id: 2, what: "backpack", x: 158, y: 180, w: 40, h: 64, emb: v({ person: 0.25, bag: 0.8, "on back": 0.6 }) },
  { id: 3, what: "car", x: 336, y: 226, w: 196, h: 100, emb: v({ vehicle: 0.9, engine: 0.8 }) },
  { id: 4, what: "car (smaller copy)", x: 352, y: 238, w: 168, h: 84, emb: v({ vehicle: 0.85, engine: 0.7, light: 0.1 }) },
  { id: 5, what: "dog", x: 222, y: 280, w: 82, h: 52, emb: v({ animal: 0.9, "cat-like": 0.05 }) },
  { id: 6, what: "suitcase", x: 552, y: 252, w: 54, h: 80, emb: v({ bag: 0.7, luggage: 0.7, vehicle: 0.1 }) },
  { id: 7, what: "traffic light", x: 288, y: 56, w: 30, h: 80, emb: v({ light: 0.9, vehicle: 0.1 }) },
  { id: 8, what: "tree", x: 12, y: 40, w: 92, h: 196, emb: v({ plant: 0.9 }) },
  { id: 9, what: "window", x: 438, y: 64, w: 56, h: 52, emb: v({ light: 0.25, person: 0.25, vehicle: 0.25, plant: 0.25, bag: 0.15 }) },
];

export const DET_LEXICON: Record<string, number[]> = {
  person: v({ person: 1 }),
  people: v({ person: 1 }),
  pedestrian: v({ person: 1 }),
  man: v({ person: 1 }),
  woman: v({ person: 1 }),
  car: v({ vehicle: 0.8, engine: 0.6 }),
  automobile: v({ vehicle: 0.8, engine: 0.6 }),
  vehicle: v({ vehicle: 1 }),
  bicycle: v({ vehicle: 0.8 }),
  bike: v({ vehicle: 0.8 }),
  backpack: v({ bag: 0.7, "on back": 0.7 }),
  rucksack: v({ bag: 0.7, "on back": 0.7 }),
  bag: v({ bag: 1 }),
  handbag: v({ bag: 1 }),
  suitcase: v({ bag: 0.6, luggage: 0.8 }),
  luggage: v({ bag: 0.6, luggage: 0.8 }),
  dog: v({ animal: 0.9 }),
  puppy: v({ animal: 0.9 }),
  cat: v({ animal: 0.6, "cat-like": 0.8 }),
  kitten: v({ animal: 0.6, "cat-like": 0.8 }),
  animal: v({ animal: 1 }),
  tree: v({ plant: 1 }),
  plant: v({ plant: 1 }),
  traffic: v({ vehicle: 0.3 }),
  light: v({ light: 1 }),
  lamp: v({ light: 1 }),
};

const STOP = new Set(["a", "an", "the", "of", "on", "with", "photo"]);

export function encodeDetText(prompt: string) {
  const words = prompt.toLowerCase().match(/[a-z]+/g) ?? [];
  const emb = DET_FEATURES.map(() => 0);
  const unknown: string[] = [];
  let known = 0;
  for (const raw of words) {
    if (STOP.has(raw)) continue;
    const w = DET_LEXICON[raw] ? raw : raw.endsWith("s") && DET_LEXICON[raw.slice(0, -1)] ? raw.slice(0, -1) : null;
    if (!w) {
      unknown.push(raw);
      continue;
    }
    known++;
    DET_LEXICON[w].forEach((x, i) => (emb[i] += x));
  }
  return { emb, unknown, known };
}

export function iou(a: Box, b: Box) {
  const ix = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x));
  const iy = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  const inter = ix * iy;
  return inter / (a.w * a.h + b.w * b.h - inter);
}

export type Status = "kept" | "suppressed" | "below";
export type Scored = { region: Region; scores: number[]; best: number; score: number; status: Status; by?: number };

/** Scores every region against every prompt, keeps the best prompt per region, applies the threshold, then NMS per class. */
export function detect(prompts: string[], threshold: number, nmsIou = 0.5): Scored[] {
  const texts = prompts.map((p) => encodeDetText(p).emb);
  const out: Scored[] = REGIONS.map((r) => {
    const scores = texts.map((t) => Math.max(0, cosine(r.emb, t)));
    let best = -1;
    let score = 0;
    scores.forEach((s, j) => {
      if (s > score) [best, score] = [j, s];
    });
    return { region: r, scores, best, score, status: best >= 0 && score >= threshold ? "kept" : "below" };
  });
  const order = out.filter((d) => d.status === "kept").sort((a, b) => b.score - a.score || a.region.id - b.region.id);
  const kept: Scored[] = [];
  for (const d of order) {
    const winner = kept.find((k) => k.best === d.best && iou(k.region, d.region) > nmsIou);
    if (winner) {
      d.status = "suppressed";
      d.by = winner.region.id;
    } else kept.push(d);
  }
  return out;
}
