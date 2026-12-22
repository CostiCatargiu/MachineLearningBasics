import { gaussian, seeded } from "../ui";

/** The data: 24 points around y = 2x + 1, with x between -2 and 2. Seeded, so everyone sees the same points. */
export const DATA = (() => {
  const rand = seeded(24);
  const xs: number[] = [];
  const ys: number[] = [];
  for (let i = 0; i < 24; i++) {
    const x = -2 + (4 * (i + rand())) / 24;
    xs.push(x);
    ys.push(2 * x + 1 + 0.5 * gaussian(rand));
  }
  return { xs, ys };
})();

/** The least-squares line through the data: where training should end up. */
export const BEST = (() => {
  const { xs, ys } = DATA;
  const n = xs.length;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let sxy = 0;
  let sxx = 0;
  for (let i = 0; i < n; i++) {
    sxy += (xs[i] - mx) * (ys[i] - my);
    sxx += (xs[i] - mx) ** 2;
  }
  const w = sxy / sxx;
  const b = my - w * mx;
  const loss = xs.reduce((a, x, i) => a + (w * x + b - ys[i]) ** 2, 0) / n;
  return { w, b, loss };
})();

export type LoopState = {
  w: number;
  b: number;
  /** Index of the step that was done last: 0 forward, 1 loss, 2 zero gradients, 3 backward, 4 update; -1 before the start. */
  phase: number;
  pred: number[] | null;
  loss: number | null;
  /** The stored gradients, like w.grad and b.grad in PyTorch. */
  gw: number;
  gb: number;
  /** Gradients of this batch alone, computed in the last backward step. */
  dw: number | null;
  db: number | null;
  /** w and b before the last update, to show the update rule with numbers. */
  prevW: number;
  prevB: number;
  history: number[];
  iter: number;
};

export const INITIAL: LoopState = {
  w: 0,
  b: 0,
  phase: -1,
  pred: null,
  loss: null,
  gw: 0,
  gb: 0,
  dw: null,
  db: null,
  prevW: 0,
  prevB: 0,
  history: [],
  iter: 0,
};

export const isDiverged = (s: LoopState) =>
  !Number.isFinite(s.w) || !Number.isFinite(s.b) || Math.abs(s.w) > 1e3 || Math.abs(s.b) > 1e3 || (s.loss ?? 0) > 1e5;

/** Runs the next of the five steps. With skipZero, step 3 does nothing, so gradients pile up as in PyTorch without zero_grad(). */
export function advance(s: LoopState, lr: number, skipZero: boolean): LoopState {
  const { xs, ys } = DATA;
  const n = xs.length;
  const phase = (s.phase + 1) % 5;
  switch (phase) {
    case 0:
      return { ...s, phase, iter: s.iter + 1, pred: xs.map((x) => s.w * x + s.b), loss: null, dw: null, db: null };
    case 1: {
      const pred = s.pred ?? xs.map((x) => s.w * x + s.b);
      const loss = pred.reduce((a, p, i) => a + (p - ys[i]) ** 2, 0) / n;
      return { ...s, phase, loss, history: [...s.history, loss] };
    }
    case 2:
      return skipZero ? { ...s, phase } : { ...s, phase, gw: 0, gb: 0 };
    case 3: {
      const pred = s.pred ?? xs.map((x) => s.w * x + s.b);
      let dw = 0;
      let db = 0;
      for (let i = 0; i < n; i++) {
        const e = pred[i] - ys[i];
        dw += (2 / n) * e * xs[i];
        db += (2 / n) * e;
      }
      return { ...s, phase, dw, db, gw: s.gw + dw, gb: s.gb + db };
    }
    default:
      return { ...s, phase, prevW: s.w, prevB: s.b, w: s.w - lr * s.gw, b: s.b - lr * s.gb };
  }
}

/** Runs steps until a whole iteration (ending with the update) is done. */
export function advanceIteration(s: LoopState, lr: number, skipZero: boolean): LoopState {
  let t = advance(s, lr, skipZero);
  while (t.phase !== 4) t = advance(t, lr, skipZero);
  return t;
}
