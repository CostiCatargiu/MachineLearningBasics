// A tiny word-level language model: counts of word triples, pairs and single words from a short text,
// mixed together (interpolation) so that every word in the vocabulary gets some probability.

export const NG_CORPUS = `the cat sat on the mat. the cat is soft and warm. the dog sat on the rug. the dog likes to run in the park.
the cat likes to sleep in the sun. the sun is warm and bright. the bird sings in the tree. the bird likes to fly over the park.
the dog and the cat are friends. the dog runs to the cat. the cat runs to the tree. the little girl has a red ball.
the little boy has a blue kite. the girl throws the ball to the dog. the dog runs after the ball. the boy flies the kite in the park.
the kite flies over the tree. the wind is cold and the sky is blue. the moon is bright at night. the cat sleeps at night.
the dog sleeps on the rug. the bird sleeps in the tree. in the morning the sun is warm. in the morning the bird sings.
the girl and the boy play in the park. they play with the ball and the kite. the dog is happy. the cat is happy.
after the rain the park is green. the girl likes to read a book. the boy likes to eat an apple. the cat likes to eat fish.
the dog likes to eat a bone. the little cat sits by the window. the window is open and the wind is cold.
the boy reads a book about the moon. the girl reads a book about a dog. once upon a time a little cat lived in a big house.
the big house had a red door. every day the cat sat by the red door. one day the door was open. the cat ran into the park.
the cat saw a bird in the tree. the bird flew over the park. the cat ran home to the big house.
the girl gave the cat some fish. the cat was happy and went to sleep.`;

export function words(text: string): string[] {
  return text.toLowerCase().match(/[a-z']+|[.,!?]/g) ?? [];
}

const TOKENS = words(NG_CORPUS);
export const VOCAB = [...new Set(TOKENS)].sort();
const INDEX = new Map(VOCAB.map((w, i) => [w, i]));
const V = VOCAB.length;

const uni = new Array<number>(V).fill(0);
const bi = new Map<number, Map<number, number>>();
const tri = new Map<string, Map<number, number>>();

function add<K>(m: Map<K, Map<number, number>>, k: K, w: number) {
  let row = m.get(k);
  if (!row) m.set(k, (row = new Map()));
  row.set(w, (row.get(w) ?? 0) + 1);
}

for (let i = 0; i < TOKENS.length; i++) {
  const w = INDEX.get(TOKENS[i])!;
  uni[w]++;
  if (i >= 1) add(bi, INDEX.get(TOKENS[i - 1])!, w);
  if (i >= 2) add(tri, `${TOKENS[i - 2]} ${TOKENS[i - 1]}`, w);
}
const N = TOKENS.length;

export const MIX = { tri: 0.7, bi: 0.25, uni: 0.05 };

export type Prediction = {
  probs: number[];
  /** How many times the last two words and the last word appear in the training text. */
  triSeen: number;
  biSeen: number;
};

/** Probability of every vocabulary word coming next, given the words so far. */
export function predict(context: string[]): Prediction {
  const a = context.length >= 2 ? context[context.length - 2] : null;
  const b = context.length >= 1 ? context[context.length - 1] : null;
  const triRow = a !== null && b !== null ? tri.get(`${a} ${b}`) : undefined;
  const bIdx = b !== null ? INDEX.get(b) : undefined;
  const biRow = bIdx !== undefined ? bi.get(bIdx) : undefined;
  const sum = (row?: Map<number, number>) => (row ? [...row.values()].reduce((s, x) => s + x, 0) : 0);
  const triSeen = sum(triRow);
  const biSeen = sum(biRow);
  let wt = triSeen ? MIX.tri : 0;
  let wb = biSeen ? MIX.bi : 0;
  let wu = MIX.uni;
  const total = wt + wb + wu;
  wt /= total;
  wb /= total;
  wu /= total;
  const probs = uni.map((c) => (wu * c) / N);
  if (triRow) for (const [w, c] of triRow) probs[w] += (wt * c) / triSeen;
  if (biRow) for (const [w, c] of biRow) probs[w] += (wb * c) / biSeen;
  return { probs, triSeen, biSeen };
}

export type Settings = { temperature: number; topK: number | null; topP: number | null };

export type Distribution = {
  /** Vocabulary indices, most likely first. */
  order: number[];
  /** Probabilities after temperature, before top-k and top-p. */
  tempered: number[];
  /** Final probabilities after top-k and top-p; 0 for words that were cut. */
  final: number[];
  kept: number;
};

export function distribution(probs: number[], s: Settings): Distribution {
  const logits = probs.map((p) => Math.log(p) / s.temperature);
  const m = Math.max(...logits);
  const e = logits.map((l) => Math.exp(l - m));
  const z = e.reduce((x, y) => x + y, 0);
  const tempered = e.map((v) => v / z);
  const order = tempered.map((_, i) => i).sort((i, j) => tempered[j] - tempered[i] || i - j);
  let kept = order.length;
  if (s.topK !== null) kept = Math.min(kept, s.topK);
  if (s.topP !== null) {
    let cum = 0;
    for (let r = 0; r < kept; r++) {
      cum += tempered[order[r]];
      if (cum >= s.topP - 1e-12) {
        kept = r + 1;
        break;
      }
    }
  }
  const final = new Array<number>(tempered.length).fill(0);
  let keptSum = 0;
  for (let r = 0; r < kept; r++) keptSum += tempered[order[r]];
  for (let r = 0; r < kept; r++) final[order[r]] = tempered[order[r]] / keptSum;
  return { order, tempered, final, kept };
}

/** Pick a word: walk along the kept words, most likely first, until the running total passes r (0 to 1). */
export function sample(d: Distribution, r: number): number {
  let cum = 0;
  for (let k = 0; k < d.kept; k++) {
    cum += d.final[d.order[k]];
    if (r < cum) return d.order[k];
  }
  return d.order[d.kept - 1];
}

export function isKnown(w: string) {
  return INDEX.has(w);
}
