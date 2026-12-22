// Frames from short video clips: frames of one clip are near-twins, so a random split of frames leaks.

export const CLASSES = 3;
export const CLIPS_PER_CLASS = 30;
export const FRAMES = 8;
const CLASS_R = 1;
const CLIP_SD = 0.85;
const FRAME_SD = 0.03;

export type Pt = { x: number; y: number; label: number; clip: number };

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

function gauss(r: () => number) {
  const u = Math.max(r(), 1e-9);
  const v = r();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

export const classCentre = (c: number) => {
  const a = Math.PI / 2 + (c * 2 * Math.PI) / CLASSES;
  return { x: CLASS_R * Math.cos(a), y: CLASS_R * Math.sin(a) };
};

/** Clips of frames; clip ids start at `firstClip`. */
export function makeClips(seed: number, firstClip = 0): Pt[] {
  const r = rng(seed * 7919 + 13);
  for (let i = 0; i < 5; i++) r();
  const pts: Pt[] = [];
  let clip = firstClip;
  for (let k = 0; k < CLIPS_PER_CLASS; k++) {
    for (let c = 0; c < CLASSES; c++) {
      const m = classCentre(c);
      const cx = m.x + CLIP_SD * gauss(r);
      const cy = m.y + CLIP_SD * gauss(r);
      for (let f = 0; f < FRAMES; f++) pts.push({ x: cx + FRAME_SD * gauss(r), y: cy + FRAME_SD * gauss(r), label: c, clip });
      clip++;
    }
  }
  return pts;
}

/** 1-nearest neighbour: the label of the closest training point. */
export function predict(train: Pt[], p: { x: number; y: number }) {
  let best = Infinity;
  let label = 0;
  for (const t of train) {
    const d = (t.x - p.x) ** 2 + (t.y - p.y) ** 2;
    if (d < best) {
      best = d;
      label = t.label;
    }
  }
  return label;
}

export type Split = { test: boolean[]; testAcc: number; newAcc: number; testN: number; testClips: number; wrong: boolean[]; newWrong: boolean[] };

function shuffle(n: number, r: () => number) {
  const idx = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  return idx;
}

function score(data: Pt[], test: boolean[], fresh: Pt[]): Split {
  const train = data.filter((_, i) => !test[i]);
  const wrong = data.map((p, i) => test[i] && predict(train, p) !== p.label);
  const testN = test.filter(Boolean).length;
  const newWrong = fresh.map((p) => predict(train, p) !== p.label);
  const clips = new Set(data.filter((_, i) => test[i]).map((p) => p.clip));
  return {
    test,
    testN,
    testClips: clips.size,
    wrong,
    newWrong,
    testAcc: testN ? 1 - wrong.filter(Boolean).length / testN : 0,
    newAcc: 1 - newWrong.filter(Boolean).length / fresh.length,
  };
}

/** A random share of the frames goes to the test set. */
export function randomSplit(data: Pt[], share: number, seed: number, fresh: Pt[]) {
  const r = rng(seed * 31 + 7);
  const n = Math.round(share * data.length);
  const test = Array(data.length).fill(false);
  for (const i of shuffle(data.length, r).slice(0, n)) test[i] = true;
  return score(data, test, fresh);
}

/** Whole clips go to the test set, the same number from each class. */
export function groupSplit(data: Pt[], share: number, seed: number, fresh: Pt[]) {
  const r = rng(seed * 31 + 7);
  const per = Math.max(1, Math.round(share * CLIPS_PER_CLASS));
  const chosen = new Set<number>();
  for (let c = 0; c < CLASSES; c++) {
    const clips = [...new Set(data.filter((p) => p.label === c).map((p) => p.clip))];
    for (const i of shuffle(clips.length, r).slice(0, per)) chosen.add(clips[i]);
  }
  return score(data, data.map((p) => chosen.has(p.clip)), fresh);
}

export function runAll(seed: number, share: number) {
  const data = makeClips(seed);
  const fresh = makeClips(seed + 100000, 1000);
  return { data, fresh, random: randomSplit(data, share, seed, fresh), group: groupSplit(data, share, seed, fresh) };
}
