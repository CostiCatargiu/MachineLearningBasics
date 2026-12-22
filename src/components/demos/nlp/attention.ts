import { seeded } from "../ui";

export type Head = { id: string; label: string; description: string };

export const HEADS: Head[] = [
  {
    id: "coref",
    label: "Who is it?",
    description: "Pronouns such as it, he and her look back at the noun they stand for.",
  },
  {
    id: "previous",
    label: "Previous word",
    description: "Each word looks at the word just before it, which tells the model about word order.",
  },
  {
    id: "syntax",
    label: "Verbs and partners",
    description: "Verbs look at who does the action and what it is done to. Words like the look at their noun.",
  },
];

/** [query word, key word, strength]. Words are unique within each sentence ("The" and "the" differ). */
type Link = [string, string, number];

type SentenceSpec = { text: string; tokens: string[]; focus: string; links: Record<string, Link[]> };

const SPECS: SentenceSpec[] = [
  {
    text: "The animal didn't cross the street because it was too tired",
    tokens: ["The", "animal", "didn't", "cross", "the", "street", "because", "it", "was", "too", "tired"],
    focus: "it",
    links: {
      coref: [
        ["it", "animal", 5],
        ["it", "street", 1],
        ["tired", "animal", 2],
        ["was", "it", 1],
      ],
      syntax: [
        ["The", "animal", 3],
        ["didn't", "animal", 3],
        ["cross", "animal", 3],
        ["cross", "street", 2.5],
        ["the", "street", 3],
        ["because", "cross", 1.5],
        ["because", "tired", 1.5],
        ["was", "it", 2.5],
        ["too", "tired", 3],
        ["tired", "it", 2.5],
      ],
    },
  },
  {
    text: "The cat sat on the mat because it was warm",
    tokens: ["The", "cat", "sat", "on", "the", "mat", "because", "it", "was", "warm"],
    focus: "it",
    links: {
      coref: [
        ["it", "mat", 5],
        ["it", "cat", 1.2],
        ["warm", "mat", 2],
        ["was", "it", 1],
      ],
      syntax: [
        ["The", "cat", 3],
        ["sat", "cat", 3],
        ["sat", "mat", 1.5],
        ["on", "mat", 3],
        ["the", "mat", 3],
        ["because", "sat", 1.5],
        ["because", "warm", 1.5],
        ["was", "it", 2.5],
        ["warm", "it", 2.5],
      ],
    },
  },
  {
    text: "Maria gave Ion the book and he thanked her",
    tokens: ["Maria", "gave", "Ion", "the", "book", "and", "he", "thanked", "her"],
    focus: "he",
    links: {
      coref: [
        ["he", "Ion", 5],
        ["he", "Maria", 0.6],
        ["her", "Maria", 5],
        ["her", "Ion", 0.5],
        ["thanked", "he", 1],
      ],
      syntax: [
        ["Maria", "gave", 2],
        ["gave", "Maria", 3],
        ["gave", "Ion", 2],
        ["gave", "book", 2],
        ["Ion", "gave", 2],
        ["the", "book", 3],
        ["book", "gave", 2],
        ["and", "gave", 1.5],
        ["and", "thanked", 1.5],
        ["he", "thanked", 1.5],
        ["thanked", "he", 3],
        ["thanked", "her", 2.5],
      ],
    },
  },
];

export type Sentence = { text: string; tokens: string[]; focus: number; heads: Record<string, number[][]> };

// Rounded so the server and the browser get identical numbers.
const r3 = (v: number) => Math.round(v * 1e3) / 1e3;

/** Scores from the rules plus a little noise, turned into weights with softmax so each row sums to 1. */
function buildMatrix(spec: SentenceSpec, headId: string, seed: number): number[][] {
  const n = spec.tokens.length;
  const rand = seeded(seed);
  const idx = (w: string) => spec.tokens.indexOf(w);
  const scores = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => 0.3 * rand() + (i === j ? 1 : 0)),
  );
  if (headId === "previous") {
    for (let i = 0; i < n; i++) {
      if (i > 0) {
        scores[i][i - 1] += 4;
        scores[i][i] -= 1;
      } else scores[i][i] += 3;
    }
  }
  for (const [q, k, s] of spec.links[headId] ?? []) {
    const i = idx(q);
    const j = idx(k);
    if (i >= 0 && j >= 0) {
      scores[i][j] += s;
      scores[i][i] -= 1;
    }
  }
  return scores.map((row) => {
    const m = Math.max(...row);
    const e = row.map((s) => Math.exp(s - m));
    const sum = e.reduce((a, b) => a + b, 0);
    return e.map((v) => r3(v / sum));
  });
}

export const SENTENCES: Sentence[] = SPECS.map((spec, si) => ({
  text: spec.text,
  tokens: spec.tokens,
  focus: spec.tokens.indexOf(spec.focus),
  heads: Object.fromEntries(HEADS.map((h, hi) => [h.id, buildMatrix(spec, h.id, 100 + si * 10 + hi)])),
}));
