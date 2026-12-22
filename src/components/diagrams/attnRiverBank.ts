// The worked example of lesson 27, "the river bank": example embeddings with 3 numbers (water, money, function word)
// and two attention heads with d = 2. Shared by RiverBankAnimDiagram and MultiHeadDiagram.

export type Mat = number[][];

export const TOKENS = ["the", "river", "bank"];
export const X: Mat = [
  [0, 0, 1],
  [1, 0, 0],
  [0.5, 0.5, 0],
];
// The same sentence with "money" instead of "river".
export const X_MONEY: Mat = [
  [0, 0, 1],
  [0, 1, 0],
  [0.5, 0.5, 0],
];

export const HEAD1 = {
  WQ: [
    [2, 2],
    [2, 2],
    [0, 0],
  ],
  WK: [
    [1, 0],
    [0, 1],
    [0, 0],
  ],
  WV: [
    [1, 0],
    [0, 1],
    [0, 0],
  ],
};
export const HEAD2 = {
  WQ: [
    [2, 0],
    [2, 0],
    [0, 0],
  ],
  WK: [
    [0, 0],
    [0, 0],
    [2, 0],
  ],
  WV: [
    [0, 0],
    [0, 0],
    [1, 1],
  ],
};

export const matmul = (A: Mat, B: Mat): Mat => A.map((r) => B[0].map((_, j) => r.reduce((s, x, k) => s + x * B[k][j], 0)));
const transpose = (A: Mat): Mat => A[0].map((_, j) => A.map((r) => r[j]));
const softmax = (r: number[]) => {
  const m = Math.max(...r);
  const e = r.map((x) => Math.exp(x - m));
  const s = e.reduce((a, b) => a + b, 0);
  return e.map((x) => x / s);
};

export function runHead(x: Mat, h: { WQ: Mat; WK: Mat; WV: Mat }) {
  const Q = matmul(x, h.WQ);
  const K = matmul(x, h.WK);
  const V = matmul(x, h.WV);
  const d = h.WQ[0].length;
  const S = matmul(Q, transpose(K));
  const scaled = S.map((r) => r.map((v) => v / Math.sqrt(d)));
  const exps = scaled.map((r) => r.map(Math.exp));
  const W = scaled.map(softmax);
  const O = matmul(W, V);
  return { Q, K, V, S, scaled, exps, W, O, d };
}

/** Rounds for display: 3 decimals at most, trailing zeros dropped, a real minus sign. */
export const num = (v: number, digits = 3) => {
  const r = +v.toFixed(digits);
  return r < 0 ? `−${-r}` : `${Object.is(r, -0) ? 0 : r}`;
};
export const vec = (v: number[], digits = 3) => `(${v.map((x) => num(x, digits)).join(", ")})`;
