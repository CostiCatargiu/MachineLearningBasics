import type { Pt } from "./data";
import { seeded } from "../ui";

/** A trained model gives, for any point, the probability-like score of class 1 (0 to 1). */
export type Predictor = (x: number, y: number) => number;

// ---------- k-nearest neighbours ----------

export function knn(train: Pt[], k: number): Predictor {
  const kk = Math.max(1, Math.min(k, train.length));
  return (x, y) => {
    // keep the k smallest squared distances with a small insertion list
    const bestD: number[] = [];
    const bestL: number[] = [];
    for (const p of train) {
      const d = (p.x - x) ** 2 + (p.y - y) ** 2;
      let i: number;
      if (bestD.length < kk) {
        bestD.push(d);
        bestL.push(p.label);
        i = bestD.length - 1;
      } else if (d < bestD[kk - 1]) {
        i = kk - 1;
      } else continue;
      while (i > 0 && bestD[i - 1] > d) {
        bestD[i] = bestD[i - 1];
        bestL[i] = bestL[i - 1];
        i--;
      }
      bestD[i] = d;
      bestL[i] = p.label;
    }
    let ones = 0;
    for (const l of bestL) ones += l;
    return ones / bestL.length;
  };
}

// ---------- support vector machine (dual coordinate descent) ----------

export type SvmModel = {
  predict: Predictor;
  /** The raw score f(x): positive means class 1, |f| below 1 means inside the margin. */
  score: (x: number, y: number) => number;
  /** Indices of the support vectors (alpha above zero). */
  support: number[];
  /** For the linear kernel: f(x) = w1 x + w2 y + b. */
  linear?: { w1: number; w2: number; b: number };
};

/**
 * Trains a soft-margin SVM by coordinate descent on its dual problem. The bias is folded into the
 * kernel (K + 1), a standard trick that keeps every update to one variable at a time.
 */
export function svm(train: Pt[], kernel: "linear" | "rbf", C: number, gamma: number, epochs = kernel === "linear" ? 3000 : 400): SvmModel {
  const n = train.length;
  const ys = train.map((p) => (p.label ? 1 : -1));
  const K = (a: { x: number; y: number }, b: { x: number; y: number }) =>
    kernel === "linear" ? a.x * b.x + a.y * b.y + 1 : Math.exp(-gamma * ((a.x - b.x) ** 2 + (a.y - b.y) ** 2)) + 1;
  const G = new Float64Array(n * n);
  for (let i = 0; i < n; i++) for (let j = i; j < n; j++) G[i * n + j] = G[j * n + i] = K(train[i], train[j]);
  const alpha = new Float64Array(n);
  const f = new Float64Array(n); // f(x_i) = sum_j alpha_j y_j K_ij
  const rand = seeded(7);
  const order = Array.from({ length: n }, (_, i) => i);
  for (let e = 0; e < epochs; e++) {
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    let change = 0;
    for (const i of order) {
      const g = ys[i] * f[i] - 1;
      const next = Math.min(C, Math.max(0, alpha[i] - g / G[i * n + i]));
      const delta = next - alpha[i];
      if (delta === 0) continue;
      alpha[i] = next;
      change = Math.max(change, Math.abs(delta));
      const dy = delta * ys[i];
      for (let j = 0; j < n; j++) f[j] += dy * G[i * n + j];
    }
    if (change < 1e-5) break;
  }
  const support: number[] = [];
  for (let i = 0; i < n; i++) if (alpha[i] > 1e-6) support.push(i);
  let linear: SvmModel["linear"];
  if (kernel === "linear") {
    let w1 = 0;
    let w2 = 0;
    let b = 0;
    for (const i of support) {
      w1 += alpha[i] * ys[i] * train[i].x;
      w2 += alpha[i] * ys[i] * train[i].y;
      b += alpha[i] * ys[i];
    }
    linear = { w1, w2, b };
  }
  const score = (x: number, y: number) => {
    if (linear) return linear.w1 * x + linear.w2 * y + linear.b;
    let s = 0;
    for (const i of support) s += alpha[i] * ys[i] * K(train[i], { x, y });
    return s;
  };
  // a soft score for the shading: sure far from the boundary, pale near it
  const predict: Predictor = (x, y) => 1 / (1 + Math.exp(-2.5 * score(x, y)));
  return { predict, score, support, linear };
}

// ---------- decision tree (CART with Gini) and random forest ----------

export type TreeNode =
  | { leaf: true; p: number; n: number }
  | { leaf: false; feature: 0 | 1; threshold: number; left: TreeNode; right: TreeNode; n: number };

export function giniOf(ones: number, n: number) {
  if (n === 0) return 0;
  const p = ones / n;
  return 1 - p * p - (1 - p) * (1 - p);
}

const coord = (p: Pt, f: 0 | 1) => (f === 0 ? p.x : p.y);

export function buildTree(pts: Pt[], maxDepth: number, rand?: () => number, depth = 0): TreeNode {
  const n = pts.length;
  let ones = 0;
  for (const p of pts) ones += p.label;
  if (depth >= maxDepth || n < 2 || ones === 0 || ones === n) return { leaf: true, p: n ? ones / n : 0.5, n };
  // a random forest looks at one random feature per split; a single tree looks at both
  const features: (0 | 1)[] = rand ? [rand() < 0.5 ? 0 : 1] : [0, 1];
  let best = { score: giniOf(ones, n) - 1e-12, feature: -1 as -1 | 0 | 1, threshold: 0 };
  for (const f of features) {
    const sorted = [...pts].sort((a, b) => coord(a, f) - coord(b, f));
    let leftOnes = 0;
    for (let i = 0; i < n - 1; i++) {
      leftOnes += sorted[i].label;
      const a = coord(sorted[i], f);
      const b = coord(sorted[i + 1], f);
      if (a === b) continue;
      const nl = i + 1;
      const nr = n - nl;
      const s = (nl / n) * giniOf(leftOnes, nl) + (nr / n) * giniOf(ones - leftOnes, nr);
      if (s < best.score) best = { score: s, feature: f, threshold: (a + b) / 2 };
    }
  }
  if (best.feature === -1) return { leaf: true, p: ones / n, n };
  const f = best.feature;
  const left = pts.filter((p) => coord(p, f) <= best.threshold);
  const right = pts.filter((p) => coord(p, f) > best.threshold);
  return {
    leaf: false,
    feature: f,
    threshold: best.threshold,
    left: buildTree(left, maxDepth, rand, depth + 1),
    right: buildTree(right, maxDepth, rand, depth + 1),
    n,
  };
}

export function treePredict(node: TreeNode, x: number, y: number): number {
  let cur = node;
  while (!cur.leaf) cur = (cur.feature === 0 ? x : y) <= cur.threshold ? cur.left : cur.right;
  return cur.p;
}

/** A split line clipped to the region of its node, for drawing. */
export type Segment = { x1: number; y1: number; x2: number; y2: number; depth: number };

export function treeSegments(node: TreeNode, box = { x0: -1, x1: 1, y0: -1, y1: 1 }, depth = 0, out: Segment[] = []): Segment[] {
  if (node.leaf) return out;
  const t = node.threshold;
  if (node.feature === 0) {
    out.push({ x1: t, y1: box.y0, x2: t, y2: box.y1, depth });
    treeSegments(node.left, { ...box, x1: t }, depth + 1, out);
    treeSegments(node.right, { ...box, x0: t }, depth + 1, out);
  } else {
    out.push({ x1: box.x0, y1: t, x2: box.x1, y2: t, depth });
    treeSegments(node.left, { ...box, y1: t }, depth + 1, out);
    treeSegments(node.right, { ...box, y0: t }, depth + 1, out);
  }
  return out;
}

export function countLeaves(node: TreeNode): number {
  return node.leaf ? 1 : countLeaves(node.left) + countLeaves(node.right);
}

export type Forest = { trees: TreeNode[]; predict: Predictor; importance: [number, number] };

/** Many trees, each on a bootstrap sample and with a random feature per split; they vote. */
export function forest(train: Pt[], nTrees: number, maxDepth: number, seed = 11): Forest {
  const rand = seeded(seed);
  const trees: TreeNode[] = [];
  for (let t = 0; t < nTrees; t++) {
    const sample = Array.from({ length: train.length }, () => train[Math.floor(rand() * train.length)]);
    trees.push(buildTree(sample, maxDepth, rand));
  }
  const predict: Predictor = (x, y) => {
    let votes = 0;
    for (const tr of trees) votes += treePredict(tr, x, y) > 0.5 ? 1 : 0;
    return votes / trees.length;
  };
  return { trees, predict, importance: importance(trees, train) };
}

/** Gini importance: how much each feature lowers the impurity, summed over all splits and trees. */
export function importance(trees: TreeNode[], train: Pt[]): [number, number] {
  const imp: [number, number] = [0, 0];
  const walk = (node: TreeNode, pts: Pt[]) => {
    if (node.leaf || pts.length === 0) return;
    const f = node.feature;
    const left = pts.filter((p) => coord(p, f) <= node.threshold);
    const right = pts.filter((p) => coord(p, f) > node.threshold);
    const g = (a: Pt[]) => giniOf(a.reduce((s, p) => s + p.label, 0), a.length);
    imp[f] += pts.length * g(pts) - left.length * g(left) - right.length * g(right);
    walk(node.left, left);
    walk(node.right, right);
  };
  for (const t of trees) walk(t, train);
  const total = imp[0] + imp[1];
  return total > 0 ? [imp[0] / total, imp[1] / total] : [0.5, 0.5];
}

export function accuracy(pred: Predictor, pts: Pt[]) {
  if (pts.length === 0) return 0;
  let ok = 0;
  for (const p of pts) if ((pred(p.x, p.y) > 0.5 ? 1 : 0) === p.label) ok++;
  return ok / pts.length;
}
