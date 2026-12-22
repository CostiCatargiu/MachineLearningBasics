import { seeded, gaussian } from "../ui";

/** Each dimension has a meaning, so students can read a vector. Real embeddings have no names. */
export const DIMS = [
  "living",
  "physical",
  "person",
  "animal",
  "food",
  "place",
  "action",
  "colour",
  "royal",
  "male",
  "young",
  "past",
  "capital",
  "cat-like",
  "big",
  "fruit",
  "east",
  "north",
  "fast",
  "water",
] as const;

type Dim = (typeof DIMS)[number];

export const GROUPS = [
  { id: "people", label: "People", color: "#7c5cff" },
  { id: "animals", label: "Animals", color: "#f472b6" },
  { id: "food", label: "Food", color: "#fbbf24" },
  { id: "places", label: "Places", color: "#22d3ee" },
  { id: "verbs", label: "Verbs", color: "#34d399" },
  { id: "colours", label: "Colours", color: "#fb7185" },
] as const;

export type GroupId = (typeof GROUPS)[number]["id"];

// The group's own dimension, so words of one group sit together.
const GROUP_DIM: Record<GroupId, Dim> = {
  people: "person",
  animals: "animal",
  food: "food",
  places: "place",
  verbs: "action",
  colours: "colour",
};

// Countries sit on a rough map: east and north. A capital is its country plus "capital".
const geo = (east: number, north: number) => ({ east: east * 1.5, north: north * 1.5 });
const FR = geo(0.2, 0.5);
const DE = geo(0.45, 0.8);
const IT = geo(0.45, 0.1);
const RO = geo(0.85, 0.45);
const JP = geo(1.5, 0.35);

const RAW: [string, GroupId, Partial<Record<Dim, number>>][] = [
  ["king", "people", { royal: 1, male: 1 }],
  ["queen", "people", { royal: 1, male: -1 }],
  ["prince", "people", { royal: 1, male: 1, young: 1 }],
  ["princess", "people", { royal: 1, male: -1, young: 1 }],
  ["man", "people", { male: 1 }],
  ["woman", "people", { male: -1 }],
  ["boy", "people", { male: 1, young: 1 }],
  ["girl", "people", { male: -1, young: 1 }],

  ["cat", "animals", { "cat-like": 1 }],
  ["kitten", "animals", { "cat-like": 1, young: 1 }],
  ["dog", "animals", { "cat-like": -1 }],
  ["puppy", "animals", { "cat-like": -1, young: 1 }],
  ["lion", "animals", { "cat-like": 0.8, big: 1, royal: 0.3 }],
  ["tiger", "animals", { "cat-like": 0.8, big: 1, east: 0.5 }],
  ["horse", "animals", { big: 1, fast: 0.6 }],
  ["cow", "animals", { big: 1, food: 0.3 }],

  ["apple", "food", { fruit: 1 }],
  ["banana", "food", { fruit: 1 }],
  ["orange", "food", { fruit: 1, colour: 0.5 }],
  ["grape", "food", { fruit: 1 }],
  ["bread", "food", {}],
  ["cheese", "food", { animal: 0.2 }],

  ["France", "places", { ...FR }],
  ["Paris", "places", { ...FR, capital: 1 }],
  ["Germany", "places", { ...DE }],
  ["Berlin", "places", { ...DE, capital: 1 }],
  ["Italy", "places", { ...IT }],
  ["Rome", "places", { ...IT, capital: 1 }],
  ["Romania", "places", { ...RO }],
  ["Bucharest", "places", { ...RO, capital: 1 }],
  ["Japan", "places", { ...JP }],
  ["Tokyo", "places", { ...JP, capital: 1 }],

  ["run", "verbs", { fast: 1 }],
  ["walk", "verbs", { fast: 0.3 }],
  ["swim", "verbs", { fast: 0.4, water: 1 }],
  ["ran", "verbs", { fast: 1, past: 1 }],
  ["walked", "verbs", { fast: 0.3, past: 1 }],
  ["swam", "verbs", { fast: 0.4, water: 1, past: 1 }],

  ["red", "colours", { fruit: 0.1 }],
  ["blue", "colours", { water: 0.2 }],
  ["green", "colours", { fruit: 0.1 }],
];

// Two broad dimensions shared by several groups: is it alive, is it a physical thing?
// They spread the groups around the 2D map instead of piling them up in the middle.
const GROUP_BROAD: Record<GroupId, { living: number; physical: number }> = {
  people: { living: 1.6, physical: 0.8 },
  animals: { living: 1.4, physical: 1.6 },
  food: { living: 0.4, physical: 1.8 },
  colours: { living: 0, physical: 1 },
  places: { living: 0.2, physical: 0 },
  verbs: { living: 0.9, physical: 0 },
};

const GROUP_WEIGHT = 0.8;
const NOISE = 0.05;

// Rounded so the server and the browser get identical numbers (Math.log/cos can differ in the last digit).
const r4 = (v: number) => Math.round(v * 1e4) / 1e4;

export type Word = { word: string; group: GroupId; vec: number[] };

function buildWords(): Word[] {
  const rand = seeded(42);
  return RAW.map(([word, group, feats]) => {
    const vec = DIMS.map((d) => {
      const broad = d === "living" || d === "physical" ? GROUP_BROAD[group][d] : 0;
      const base = broad + (d === GROUP_DIM[group] ? GROUP_WEIGHT : 0) + (feats[d] ?? 0);
      return r4(base + gaussian(rand) * NOISE);
    });
    return { word, group, vec };
  });
}

export const WORDS: Word[] = buildWords();

export const dot = (a: number[], b: number[]) => a.reduce((s, v, i) => s + v * b[i], 0);
export const norm = (a: number[]) => Math.sqrt(dot(a, a));
export const cosine = (a: number[], b: number[]) => dot(a, b) / (norm(a) * norm(b) || 1);

export function nearest(vec: number[], k: number, exclude: number[] = []) {
  return WORDS.map((w, i) => ({ i, sim: cosine(vec, w.vec) }))
    .filter((x) => !exclude.includes(x.i))
    .sort((a, b) => b.sim - a.sim)
    .slice(0, k);
}

/** a - b + c, the classic analogy arithmetic. */
export const analogy = (a: number[], b: number[], c: number[]) => a.map((v, i) => v - b[i] + c[i]);

// PCA: the two directions along which the words spread out most, found by power iteration.
function pca(rows: number[][]) {
  const n = rows.length;
  const d = rows[0].length;
  const mean = Array.from({ length: d }, (_, j) => rows.reduce((s, r) => s + r[j], 0) / n);
  const X = rows.map((r) => r.map((v, j) => v - mean[j]));
  const cov = Array.from({ length: d }, (_, a) =>
    Array.from({ length: d }, (_, b) => X.reduce((s, r) => s + r[a] * r[b], 0) / n),
  );
  const comps: number[][] = [];
  for (let c = 0; c < 2; c++) {
    let v = Array.from({ length: d }, (_, j) => 1 + j * 0.1 * (c + 1));
    for (let it = 0; it < 300; it++) {
      // Remove the components already found (deflation), then multiply by the covariance.
      for (const p of comps) {
        const k = dot(v, p);
        v = v.map((x, j) => x - k * p[j]);
      }
      const w = cov.map((row) => dot(row, v));
      const len = norm(w) || 1;
      v = w.map((x) => x / len);
    }
    // Fix the sign so the picture never flips.
    const big = v.reduce((m, x, j) => (Math.abs(x) > Math.abs(v[m]) ? j : m), 0);
    if (v[big] < 0) v = v.map((x) => -x);
    comps.push(v);
  }
  return { mean, comps };
}

const PCA = pca(WORDS.map((w) => w.vec));

/** 2D position of any vector on the map (rounded for identical server and browser output). */
export function project(vec: number[]): [number, number] {
  const c = vec.map((v, j) => v - PCA.mean[j]);
  return [r4(dot(c, PCA.comps[0])), r4(dot(c, PCA.comps[1]))];
}

export const POINTS = WORDS.map((w) => project(w.vec));

export const PRESETS: { a: string; b: string; c: string; expect: string; label: string }[] = [
  { a: "king", b: "man", c: "woman", expect: "queen", label: "king − man + woman" },
  { a: "Paris", b: "France", c: "Italy", expect: "Rome", label: "Paris − France + Italy" },
  { a: "walked", b: "walk", c: "swim", expect: "swam", label: "walked − walk + swim" },
  { a: "puppy", b: "dog", c: "cat", expect: "kitten", label: "puppy − dog + cat" },
];

export const indexOf = (word: string) => WORDS.findIndex((w) => w.word === word);
