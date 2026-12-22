import { seeded, gaussian } from "../ui";

export type HiddenAct = "tanh" | "relu" | "sigmoid";

export type Point = { x1: number; x2: number; label: 0 | 1 };

/**
 * A tiny fully connected network: 2 inputs, any number of hidden layers, 1 sigmoid output.
 * W[l][j * sizes[l] + i] is the weight from neuron i of layer l to neuron j of layer l + 1.
 */
export type Net = {
  sizes: number[];
  act: HiddenAct;
  W: Float64Array[];
  B: Float64Array[];
  rand: () => number;
  // Work buffers, reused for every sample.
  a: Float64Array[];
  d: Float64Array[];
  gW: Float64Array[];
  gB: Float64Array[];
};

const r4 = (v: number) => Math.round(v * 1e4) / 1e4;

const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));

function actFn(act: HiddenAct, z: number) {
  if (act === "tanh") return Math.tanh(z);
  if (act === "relu") return z > 0 ? z : 0;
  return sigmoid(z);
}

// Derivative written in terms of the activation output a.
function actGrad(act: HiddenAct, a: number) {
  if (act === "tanh") return 1 - a * a;
  if (act === "relu") return a > 0 ? 1 : 0;
  return a * (1 - a);
}

export function createNet(hidden: number[], act: HiddenAct, seed: number): Net {
  const sizes = [2, ...hidden, 1];
  const rand = seeded(seed);
  const W: Float64Array[] = [];
  const B: Float64Array[] = [];
  for (let l = 0; l < sizes.length - 1; l++) {
    const nIn = sizes[l];
    const nOut = sizes[l + 1];
    // Xavier-style scale; ReLU gets the larger He scale so fewer neurons start dead.
    const scale = Math.sqrt((act === "relu" && l < sizes.length - 2 ? 2 : 1) / nIn);
    const w = new Float64Array(nIn * nOut);
    // Rounded so the server and the browser start from identical weights.
    for (let k = 0; k < w.length; k++) w[k] = r4(gaussian(rand) * scale);
    W.push(w);
    B.push(new Float64Array(nOut).fill(act === "relu" && l < sizes.length - 2 ? 0.1 : 0));
  }
  return {
    sizes,
    act,
    W,
    B,
    rand,
    a: sizes.map((n) => new Float64Array(n)),
    d: sizes.map((n) => new Float64Array(n)),
    gW: W.map((w) => new Float64Array(w.length)),
    gB: B.map((b) => new Float64Array(b.length)),
  };
}

/** Runs the network on one point; fills net.a and returns the output probability. */
export function predict(net: Net, x1: number, x2: number) {
  const { sizes, W, B, a, act } = net;
  a[0][0] = x1;
  a[0][1] = x2;
  const last = sizes.length - 1;
  for (let l = 0; l < last; l++) {
    const nIn = sizes[l];
    const nOut = sizes[l + 1];
    const w = W[l];
    const prev = a[l];
    const out = a[l + 1];
    for (let j = 0; j < nOut; j++) {
      let z = B[l][j];
      const row = j * nIn;
      for (let i = 0; i < nIn; i++) z += w[row + i] * prev[i];
      out[j] = l + 1 === last ? sigmoid(z) : actFn(act, z);
    }
  }
  return a[last][0];
}

/** One pass over the data in shuffled mini-batches, with backpropagation. */
export function trainEpoch(net: Net, data: Point[], lr: number, batchSize = 10) {
  const { sizes, W, B, a, d, gW, gB, act, rand } = net;
  const last = sizes.length - 1;
  const order = data.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  for (let start = 0; start < order.length; start += batchSize) {
    const end = Math.min(order.length, start + batchSize);
    for (let l = 0; l < last; l++) {
      gW[l].fill(0);
      gB[l].fill(0);
    }
    for (let k = start; k < end; k++) {
      const p = data[order[k]];
      const yhat = predict(net, p.x1, p.x2);
      // Sigmoid output with binary cross-entropy: the error at the output is simply yhat - y.
      d[last][0] = yhat - p.label;
      for (let l = last - 1; l >= 0; l--) {
        const nIn = sizes[l];
        const nOut = sizes[l + 1];
        const w = W[l];
        for (let j = 0; j < nOut; j++) {
          const dj = d[l + 1][j];
          gB[l][j] += dj;
          const row = j * nIn;
          for (let i = 0; i < nIn; i++) gW[l][row + i] += dj * a[l][i];
        }
        if (l > 0) {
          for (let i = 0; i < nIn; i++) {
            let s = 0;
            for (let j = 0; j < nOut; j++) s += w[j * nIn + i] * d[l + 1][j];
            d[l][i] = s * actGrad(act, a[l][i]);
          }
        }
      }
    }
    const scale = lr / (end - start);
    for (let l = 0; l < last; l++) {
      const w = W[l];
      const g = gW[l];
      for (let k = 0; k < w.length; k++) w[k] -= scale * g[k];
      const b = B[l];
      const gb = gB[l];
      for (let k = 0; k < b.length; k++) b[k] -= scale * gb[k];
    }
  }
}

/** Mean binary cross-entropy and accuracy over the data. */
export function evaluate(net: Net, data: Point[]) {
  let loss = 0;
  let ok = 0;
  for (const p of data) {
    const y = Math.min(1 - 1e-7, Math.max(1e-7, predict(net, p.x1, p.x2)));
    loss += p.label ? -Math.log(y) : -Math.log(1 - y);
    if ((y > 0.5 ? 1 : 0) === p.label) ok++;
  }
  return { loss: loss / data.length, acc: ok / data.length };
}
