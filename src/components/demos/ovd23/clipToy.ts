// Toy data for ClipMatchDemo: hand-made example embeddings and a tiny keyword "text encoder".
// Real CLIP embeddings have hundreds of learned numbers; these have 8 named ones so you can read them.

export const FEATURES = ["animal", "furry", "cat-like", "vehicle", "engine", "big", "food", "drink"] as const;

export type ToyImage = { id: string; name: string; emb: number[] };

// Example values, chosen by hand.
export const IMAGES: ToyImage[] = [
  { id: "cat", name: "cat", emb: [0.9, 0.8, 0.9, 0, 0, 0.1, 0, 0] },
  { id: "dog", name: "dog", emb: [0.9, 0.8, 0.1, 0, 0, 0.4, 0, 0] },
  { id: "car", name: "car", emb: [0, 0, 0, 0.9, 0.8, 0.4, 0, 0] },
  { id: "bicycle", name: "bicycle", emb: [0, 0, 0, 0.9, 0, 0.1, 0, 0] },
  { id: "truck", name: "truck", emb: [0, 0, 0, 0.9, 0.8, 0.9, 0, 0] },
  { id: "apple", name: "apple", emb: [0, 0, 0, 0, 0, 0, 0.9, 0.1] },
  { id: "cup", name: "cup of coffee", emb: [0, 0, 0, 0, 0, 0.1, 0.2, 0.9] },
];

const v = (o: Partial<Record<(typeof FEATURES)[number], number>>) => FEATURES.map((f) => o[f] ?? 0);

// The toy text encoder: each known word adds its vector; template words are skipped.
export const LEXICON: Record<string, number[]> = {
  cat: v({ animal: 0.7, furry: 0.5, "cat-like": 0.9 }),
  kitten: v({ animal: 0.7, furry: 0.6, "cat-like": 0.9 }),
  dog: v({ animal: 0.8, furry: 0.6, big: 0.3 }),
  puppy: v({ animal: 0.8, furry: 0.7, big: 0.1 }),
  animal: v({ animal: 1 }),
  pet: v({ animal: 0.8, furry: 0.5 }),
  car: v({ vehicle: 0.8, engine: 0.7, big: 0.2 }),
  automobile: v({ vehicle: 0.8, engine: 0.7, big: 0.2 }),
  truck: v({ vehicle: 0.8, engine: 0.7, big: 0.9 }),
  lorry: v({ vehicle: 0.8, engine: 0.7, big: 0.9 }),
  bus: v({ vehicle: 0.8, engine: 0.6, big: 1 }),
  bicycle: v({ vehicle: 0.9, big: 0.1 }),
  bike: v({ vehicle: 0.9, big: 0.1 }),
  vehicle: v({ vehicle: 1 }),
  big: v({ big: 1 }),
  large: v({ big: 1 }),
  apple: v({ food: 0.9 }),
  fruit: v({ food: 1 }),
  food: v({ food: 1 }),
  cup: v({ drink: 0.9, food: 0.1 }),
  mug: v({ drink: 0.9 }),
  coffee: v({ drink: 1, food: 0.2 }),
  tea: v({ drink: 1 }),
  drink: v({ drink: 1 }),
};

const STOP = new Set(["a", "an", "the", "photo", "picture", "image", "of", "some", "this", "that", "my"]);

export type Encoded = { emb: number[]; known: string[]; unknown: string[] };

export function encodeText(prompt: string): Encoded {
  const words = prompt.toLowerCase().match(/[a-z]+/g) ?? [];
  const emb = FEATURES.map(() => 0);
  const known: string[] = [];
  const unknown: string[] = [];
  for (const raw of words) {
    if (STOP.has(raw)) continue;
    const w = LEXICON[raw] ? raw : raw.endsWith("s") && LEXICON[raw.slice(0, -1)] ? raw.slice(0, -1) : null;
    if (!w) {
      unknown.push(raw);
      continue;
    }
    known.push(raw);
    LEXICON[w].forEach((x, i) => (emb[i] += x));
  }
  return { emb, known, unknown };
}

export const norm = (a: number[]) => Math.sqrt(a.reduce((s, x) => s + x * x, 0));

export function cosine(a: number[], b: number[]) {
  const na = norm(a);
  const nb = norm(b);
  if (na === 0 || nb === 0) return 0;
  return a.reduce((s, x, i) => s + x * b[i], 0) / (na * nb);
}

export function softmax(z: number[]) {
  if (z.length === 0) return [];
  const m = Math.max(...z);
  const e = z.map((x) => Math.exp(x - m));
  const s = e.reduce((a, b) => a + b, 0);
  return e.map((x) => x / s);
}
