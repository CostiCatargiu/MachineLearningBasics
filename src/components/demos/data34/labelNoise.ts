// Two classes in 2D, k-NN, wrong labels and a rare class.

export const N_TRAIN = 240;
export const N_TEST = 400;
export const TEST_NOISE = 0.05;
export const LIM_X: [number, number] = [-3, 3.4];
export const LIM_Y: [number, number] = [-2.6, 2.6];
export const GRID_W = 80;
export const GRID_H = 60;

export type P = { x: number; y: number; label: number; shown: number; flipped: boolean };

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

/** The common class (0) is a wide cloud, the rare class (1) a tighter one that overlaps its edge. */
function draw(r: () => number, label: number) {
  return label === 0 ? { x: -0.6 + 1.0 * gauss(r), y: 0.9 * gauss(r) } : { x: 1.2 + 0.6 * gauss(r), y: 0.3 + 0.6 * gauss(r) };
}

/**
 * Points are drawn once per seed; the sliders only choose how many of each class to use and which labels flip,
 * so the picture changes smoothly. Flips use one fixed random number per point: a point flipped at 10 % is still flipped at 20 %.
 */
function makeSet(seed: number, n: number, rare: number, noise: number) {
  const r = rng(seed);
  for (let i = 0; i < 5; i++) r();
  const pools = [0, 1].map((label) => Array.from({ length: n }, () => ({ ...draw(r, label), u: r() })));
  const order = Array.from({ length: n }, () => r());
  const n1 = Math.max(1, Math.round(rare * n));
  const pts: P[] = [];
  for (let i = 0; i < n - n1; i++) {
    const p = pools[0][i];
    pts.push({ x: p.x, y: p.y, label: 0, shown: p.u < noise ? 1 : 0, flipped: p.u < noise });
  }
  for (let i = 0; i < n1; i++) {
    const p = pools[1][i];
    pts.push({ x: p.x, y: p.y, label: 1, shown: p.u < noise ? 0 : 1, flipped: p.u < noise });
  }
  // A fixed shuffle, so drawing order does not depend on the class.
  return pts.map((p, i) => ({ p, k: order[i % n] + i * 1e-9 })).sort((a, b) => a.k - b.k).map((o) => o.p);
}

export function makeData(seed: number, rare: number, noise: number) {
  return { train: makeSet(seed * 101 + 1, N_TRAIN, rare, noise), test: makeSet(seed * 101 + 2, N_TEST, rare, TEST_NOISE) };
}

/** Share of the k nearest training labels (as written) that say "rare". */
export function knn(train: P[], x: number, y: number, k: number) {
  const best: { d: number; l: number }[] = [];
  for (const t of train) {
    const d = (t.x - x) ** 2 + (t.y - y) ** 2;
    if (best.length < k) {
      best.push({ d, l: t.shown });
      best.sort((a, b) => a.d - b.d);
    } else if (d < best[k - 1].d) {
      best[k - 1] = { d, l: t.shown };
      best.sort((a, b) => a.d - b.d);
    }
  }
  let s = 0;
  for (const b of best) s += b.l;
  return s / best.length;
}

export const predict = (train: P[], x: number, y: number, k: number) => (knn(train, x, y, k) > 0.5 ? 1 : 0);

export function evaluate(train: P[], test: P[], k: number, testNoisy: boolean) {
  const pred = test.map((p) => predict(train, p.x, p.y, k));
  let clean = 0;
  let noisy = 0;
  let rareN = 0;
  let rareHit = 0;
  test.forEach((p, i) => {
    if (pred[i] === p.label) clean++;
    if (pred[i] === (testNoisy ? p.shown : p.label)) noisy++;
    if (p.label === 1) {
      rareN++;
      if (pred[i] === 1) rareHit++;
    }
  });
  const common = test.filter((p) => p.label === 0).length;
  return {
    pred,
    clean: clean / test.length,
    measured: noisy / test.length,
    recall: rareN ? rareHit / rareN : 0,
    rareN,
    rareHit,
    baseline: common / test.length,
    flippedTrain: train.filter((p) => p.flipped).length,
    flippedTest: test.filter((p) => p.flipped).length,
  };
}

export function regions(train: P[], k: number) {
  const out = new Float32Array(GRID_W * GRID_H);
  for (let j = 0; j < GRID_H; j++) {
    const y = LIM_Y[1] - ((j + 0.5) / GRID_H) * (LIM_Y[1] - LIM_Y[0]);
    for (let i = 0; i < GRID_W; i++) {
      const x = LIM_X[0] + ((i + 0.5) / GRID_W) * (LIM_X[1] - LIM_X[0]);
      out[j * GRID_W + i] = knn(train, x, y, k);
    }
  }
  return out;
}
