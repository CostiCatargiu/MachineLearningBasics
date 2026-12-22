// Trains the small CNN used by the "draw a digit" demo (src/components/demos/DigitClassifier.tsx).
//
//   node scripts/train-mnist-cnn.mjs [--epochs=3] [--limit=60000] [--seed=1]
//   node scripts/train-mnist-cnn.mjs --samples-only   (rebuild mnist-samples.json from the saved weights)
//
// Pure JavaScript, no packages. Reads the 4 MNIST .gz files from MNIST_DIR
// (default: <os temp dir>/driveai-cli/mnist) and writes
//   public/models/mnist-cnn.json      weights (base64 Float32, little-endian) and metadata
//   public/models/mnist-samples.json  one test image per digit for the "Try an example" button
//
// Architecture (all feature maps stored channel-major: [channel][row][col]):
//   input 28x28x1 (0..1)
//   conv1 8 filters 5x5, stride 1, no padding -> 24x24x8 -> ReLU -> maxpool 2x2 -> 12x12x8
//   conv2 16 filters 5x5 (over 8 channels)    -> 8x8x16  -> ReLU -> maxpool 2x2 -> 4x4x16
//   flatten 256 (index = channel*16 + row*4 + col) -> dense 10 -> softmax

import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, v] = a.replace(/^--/, "").split("=");
    return [k, v ?? "1"];
  }),
);
const EPOCHS = Number(args.epochs ?? 3);
const LIMIT = Number(args.limit ?? 60000);
const SEED = Number(args.seed ?? 1);
const BATCH = 32;
const MOMENTUM = 0.9;
const LR = [0.02, 0.01, 0.004, 0.002];
const SHIFT = 2; // random shift of +-2 px (data augmentation)

const DATA_DIR = process.env.MNIST_DIR ?? join(tmpdir(), "driveai-cli", "mnist");
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT_MODEL = join(ROOT, "public", "models", "mnist-cnn.json");
const OUT_SAMPLES = join(ROOT, "public", "models", "mnist-samples.json");
const FILES = [
  "train-images-idx3-ubyte.gz",
  "train-labels-idx1-ubyte.gz",
  "t10k-images-idx3-ubyte.gz",
  "t10k-labels-idx1-ubyte.gz",
];

// ---------- data ----------

function checkData() {
  const missing = FILES.filter((f) => !existsSync(join(DATA_DIR, f)));
  if (missing.length === 0) return;
  console.error(`Missing MNIST files in ${DATA_DIR}:`);
  for (const f of missing) console.error("  " + f);
  console.error("\nDownload them from https://storage.googleapis.com/cvdf-datasets/mnist/<file>");
  console.error("(mirror: https://ossci-datasets.s3.amazonaws.com/mnist/<file>), for example in PowerShell:\n");
  console.error(`  New-Item -ItemType Directory -Force "${DATA_DIR}"`);
  for (const f of missing) {
    console.error(
      `  Invoke-WebRequest -UseBasicParsing https://storage.googleapis.com/cvdf-datasets/mnist/${f} -OutFile "${join(DATA_DIR, f)}"`,
    );
  }
  console.error("\nOr set MNIST_DIR to a folder that holds them.");
  process.exit(1);
}

function readIdx(file) {
  const buf = gunzipSync(readFileSync(join(DATA_DIR, file)));
  const magic = buf.readUInt32BE(0);
  const dims = magic & 0xff;
  const shape = [];
  for (let i = 0; i < dims; i++) shape.push(buf.readUInt32BE(4 + 4 * i));
  const offset = 4 + 4 * dims;
  return { shape, data: new Uint8Array(buf.buffer, buf.byteOffset + offset, buf.length - offset) };
}

function loadSet(prefix) {
  const img = readIdx(`${prefix}-images-idx3-ubyte.gz`);
  const lab = readIdx(`${prefix}-labels-idx1-ubyte.gz`);
  const n = img.shape[0];
  const x = new Float32Array(n * 784);
  for (let i = 0; i < n * 784; i++) x[i] = img.data[i] / 255;
  return { n, x, raw: img.data, y: Uint8Array.from(lab.data) };
}

// ---------- random ----------

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gaussian(rand) {
  const u = Math.max(rand(), 1e-12);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand());
}

// ---------- network ----------
// Arr is Float32Array for training and Float64Array for the gradient check.

const SHAPES = {
  conv1W: [8, 1, 5, 5],
  conv1b: [8],
  conv2W: [16, 8, 5, 5],
  conv2b: [16],
  denseW: [10, 256],
  denseb: [10],
};

function createParams(Arr, rand) {
  const p = {};
  for (const [name, shape] of Object.entries(SHAPES)) {
    const size = shape.reduce((a, b) => a * b, 1);
    p[name] = new Arr(size);
    if (name.endsWith("W")) {
      const fanIn = size / shape[0];
      const std = Math.sqrt(2 / fanIn); // He initialization
      for (let i = 0; i < size; i++) p[name][i] = gaussian(rand) * std;
    }
  }
  return p;
}

function zerosLike(Arr, p) {
  const g = {};
  for (const k of Object.keys(p)) g[k] = new Arr(p[k].length);
  return g;
}

function createNet(Arr, P) {
  const c1 = new Arr(8 * 576); // conv1 after ReLU, 24x24x8
  const p1 = new Arr(8 * 144); // pool1, 12x12x8
  const p1i = new Int32Array(8 * 144);
  const c2 = new Arr(16 * 64); // conv2 after ReLU, 8x8x16
  const p2 = new Arr(256); // pool2, 4x4x16
  const p2i = new Int32Array(256);
  const probs = new Arr(10);
  const dp2 = new Arr(256);
  const dc2 = new Arr(16 * 64);
  const dp1 = new Arr(8 * 144);
  const dc1 = new Arr(8 * 576);

  function forward(x, xo) {
    const W1 = P.conv1W, b1 = P.conv1b, W2 = P.conv2W, b2 = P.conv2b, W3 = P.denseW, b3 = P.denseb;
    // conv1 + ReLU
    for (let f = 0; f < 8; f++) {
      const wo = f * 25;
      for (let oy = 0; oy < 24; oy++) {
        for (let ox = 0; ox < 24; ox++) {
          let s = b1[f];
          for (let ky = 0; ky < 5; ky++) {
            const xr = xo + (oy + ky) * 28 + ox;
            const wr = wo + ky * 5;
            for (let kx = 0; kx < 5; kx++) s += x[xr + kx] * W1[wr + kx];
          }
          c1[f * 576 + oy * 24 + ox] = s > 0 ? s : 0;
        }
      }
    }
    // pool1
    for (let c = 0; c < 8; c++) {
      for (let py = 0; py < 12; py++) {
        for (let px = 0; px < 12; px++) {
          const i0 = c * 576 + py * 2 * 24 + px * 2;
          let bi = i0, bv = c1[i0];
          if (c1[i0 + 1] > bv) { bv = c1[i0 + 1]; bi = i0 + 1; }
          if (c1[i0 + 24] > bv) { bv = c1[i0 + 24]; bi = i0 + 24; }
          if (c1[i0 + 25] > bv) { bv = c1[i0 + 25]; bi = i0 + 25; }
          p1[c * 144 + py * 12 + px] = bv;
          p1i[c * 144 + py * 12 + px] = bi;
        }
      }
    }
    // conv2 + ReLU
    for (let f = 0; f < 16; f++) {
      for (let oy = 0; oy < 8; oy++) {
        for (let ox = 0; ox < 8; ox++) {
          let s = b2[f];
          for (let c = 0; c < 8; c++) {
            const wo = (f * 8 + c) * 25;
            const io = c * 144;
            for (let ky = 0; ky < 5; ky++) {
              const ir = io + (oy + ky) * 12 + ox;
              const wr = wo + ky * 5;
              for (let kx = 0; kx < 5; kx++) s += p1[ir + kx] * W2[wr + kx];
            }
          }
          c2[f * 64 + oy * 8 + ox] = s > 0 ? s : 0;
        }
      }
    }
    // pool2
    for (let c = 0; c < 16; c++) {
      for (let py = 0; py < 4; py++) {
        for (let px = 0; px < 4; px++) {
          const i0 = c * 64 + py * 2 * 8 + px * 2;
          let bi = i0, bv = c2[i0];
          if (c2[i0 + 1] > bv) { bv = c2[i0 + 1]; bi = i0 + 1; }
          if (c2[i0 + 8] > bv) { bv = c2[i0 + 8]; bi = i0 + 8; }
          if (c2[i0 + 9] > bv) { bv = c2[i0 + 9]; bi = i0 + 9; }
          p2[c * 16 + py * 4 + px] = bv;
          p2i[c * 16 + py * 4 + px] = bi;
        }
      }
    }
    // dense + softmax
    let max = -Infinity;
    for (let k = 0; k < 10; k++) {
      let s = b3[k];
      const wo = k * 256;
      for (let j = 0; j < 256; j++) s += W3[wo + j] * p2[j];
      probs[k] = s;
      if (s > max) max = s;
    }
    let sum = 0;
    for (let k = 0; k < 10; k++) {
      const e = Math.exp(probs[k] - max);
      probs[k] = e;
      sum += e;
    }
    for (let k = 0; k < 10; k++) probs[k] /= sum;
    return probs;
  }

  // Adds the gradient of the cross-entropy loss for one sample (scaled by `scale`) into G.
  function backward(x, xo, label, G, scale) {
    const W2 = P.conv2W, W3 = P.denseW;
    // dense
    dp2.fill(0);
    for (let k = 0; k < 10; k++) {
      const d = (probs[k] - (k === label ? 1 : 0)) * scale;
      G.denseb[k] += d;
      const wo = k * 256;
      for (let j = 0; j < 256; j++) {
        G.denseW[wo + j] += d * p2[j];
        dp2[j] += d * W3[wo + j];
      }
    }
    // pool2 + ReLU
    dc2.fill(0);
    for (let j = 0; j < 256; j++) {
      const i = p2i[j];
      if (c2[i] > 0) dc2[i] = dp2[j];
    }
    // conv2
    dp1.fill(0);
    for (let f = 0; f < 16; f++) {
      for (let oy = 0; oy < 8; oy++) {
        for (let ox = 0; ox < 8; ox++) {
          const g = dc2[f * 64 + oy * 8 + ox];
          if (g === 0) continue;
          G.conv2b[f] += g;
          for (let c = 0; c < 8; c++) {
            const wo = (f * 8 + c) * 25;
            const io = c * 144;
            for (let ky = 0; ky < 5; ky++) {
              const ir = io + (oy + ky) * 12 + ox;
              const wr = wo + ky * 5;
              for (let kx = 0; kx < 5; kx++) {
                G.conv2W[wr + kx] += g * p1[ir + kx];
                dp1[ir + kx] += g * W2[wr + kx];
              }
            }
          }
        }
      }
    }
    // pool1 + ReLU
    dc1.fill(0);
    for (let j = 0; j < 8 * 144; j++) {
      const i = p1i[j];
      if (c1[i] > 0) dc1[i] = dp1[j];
    }
    // conv1
    for (let f = 0; f < 8; f++) {
      const wo = f * 25;
      for (let oy = 0; oy < 24; oy++) {
        for (let ox = 0; ox < 24; ox++) {
          const g = dc1[f * 576 + oy * 24 + ox];
          if (g === 0) continue;
          G.conv1b[f] += g;
          for (let ky = 0; ky < 5; ky++) {
            const xr = xo + (oy + ky) * 28 + ox;
            const wr = wo + ky * 5;
            for (let kx = 0; kx < 5; kx++) G.conv1W[wr + kx] += g * x[xr + kx];
          }
        }
      }
    }
  }

  return { forward, backward };
}

// ---------- gradient check ----------

function gradientCheck(train) {
  const rand = mulberry32(12345);
  const P = createParams(Float64Array, rand);
  for (const k of ["conv1b", "conv2b", "denseb"]) for (let i = 0; i < P[k].length; i++) P[k][i] = 0.05 * gaussian(rand);
  const net = createNet(Float64Array, P);
  const n = 4;
  const x = new Float64Array(n * 784);
  for (let i = 0; i < n * 784; i++) x[i] = train.x[i];
  const y = train.y.subarray(0, n);

  const loss = () => {
    let l = 0;
    for (let s = 0; s < n; s++) l -= Math.log(net.forward(x, s * 784)[y[s]]) / n;
    return l;
  };
  const G = zerosLike(Float64Array, P);
  for (let s = 0; s < n; s++) {
    net.forward(x, s * 784);
    net.backward(x, s * 784, y[s], G, 1 / n);
  }

  const eps = 1e-5;
  let worst = 0;
  const report = [];
  for (const name of Object.keys(SHAPES)) {
    const count = Math.min(P[name].length, 40);
    let maxRel = 0;
    for (let t = 0; t < count; t++) {
      const i = Math.floor(rand() * P[name].length);
      const old = P[name][i];
      P[name][i] = old + eps;
      const lp = loss();
      P[name][i] = old - eps;
      const lm = loss();
      P[name][i] = old;
      const ana = G[name][i];
      const relErr = (num) => Math.abs(num - ana) / Math.max(1e-8, Math.abs(num) + Math.abs(ana));
      let rel = relErr((lp - lm) / (2 * eps));
      if (rel > 1e-5) {
        // A ReLU or max-pool switch inside [x-eps, x+eps] makes the central difference wrong; retry closer.
        const e2 = 1e-8;
        P[name][i] = old + e2;
        const lp2 = loss();
        P[name][i] = old - e2;
        const lm2 = loss();
        P[name][i] = old;
        rel = Math.min(rel, relErr((lp2 - lm2) / (2 * e2)));
      }
      if (rel > maxRel) maxRel = rel;
    }
    report.push(`${name} ${maxRel.toExponential(2)}`);
    if (maxRel > worst) worst = maxRel;
  }
  console.log(`Gradient check (4 images, float64): max relative error ${worst.toExponential(2)}  [${report.join(", ")}]`);
  if (worst > 1e-4) {
    console.error("Gradient check FAILED");
    process.exit(1);
  }
}

// ---------- training ----------

function evaluate(net, set) {
  let correct = 0;
  for (let s = 0; s < set.n; s++) {
    const p = net.forward(set.x, s * 784);
    let best = 0;
    for (let k = 1; k < 10; k++) if (p[k] > p[best]) best = k;
    if (best === set.y[s]) correct++;
  }
  return correct / set.n;
}

function toBase64(f32) {
  return Buffer.from(f32.buffer, f32.byteOffset, f32.byteLength).toString("base64");
}

function main() {
  checkData();
  const t0 = performance.now();
  const train = loadSet("train");
  const test = loadSet("t10k");
  console.log(`Loaded ${train.n} training and ${test.n} test images from ${DATA_DIR}`);

  gradientCheck(train);

  const rand = mulberry32(SEED);
  const P = createParams(Float32Array, rand);
  const G = zerosLike(Float32Array, P);
  const V = zerosLike(Float32Array, P);
  const net = createNet(Float32Array, P);
  const nTrain = Math.min(LIMIT, train.n);
  const order = new Int32Array(nTrain);
  for (let i = 0; i < nTrain; i++) order[i] = i;
  const xb = new Float32Array(784); // augmented input
  const tTrain = performance.now();
  let testAcc = 0;
  const history = [];

  for (let epoch = 0; epoch < EPOCHS; epoch++) {
    // Fisher-Yates shuffle with the seeded generator
    for (let i = nTrain - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const t = order[i];
      order[i] = order[j];
      order[j] = t;
    }
    const lr = LR[Math.min(epoch, LR.length - 1)];
    let lossSum = 0, correct = 0, seen = 0;
    for (let b = 0; b + BATCH <= nTrain; b += BATCH) {
      for (const k of Object.keys(G)) G[k].fill(0);
      for (let s = 0; s < BATCH; s++) {
        const idx = order[b + s];
        const dx = Math.floor(rand() * (2 * SHIFT + 1)) - SHIFT;
        const dy = Math.floor(rand() * (2 * SHIFT + 1)) - SHIFT;
        const src = idx * 784;
        for (let yy = 0; yy < 28; yy++) {
          const sy = yy - dy;
          for (let xx = 0; xx < 28; xx++) {
            const sx = xx - dx;
            xb[yy * 28 + xx] = sy >= 0 && sy < 28 && sx >= 0 && sx < 28 ? train.x[src + sy * 28 + sx] : 0;
          }
        }
        const label = train.y[idx];
        const p = net.forward(xb, 0);
        lossSum -= Math.log(Math.max(p[label], 1e-12));
        let best = 0;
        for (let k = 1; k < 10; k++) if (p[k] > p[best]) best = k;
        if (best === label) correct++;
        seen++;
        net.backward(xb, 0, label, G, 1 / BATCH);
      }
      for (const k of Object.keys(P)) {
        const p = P[k], g = G[k], v = V[k];
        for (let i = 0; i < p.length; i++) {
          v[i] = MOMENTUM * v[i] - lr * g[i];
          p[i] += v[i];
        }
      }
      if (seen % 4992 === 0 || b + 2 * BATCH > nTrain) {
        const el = (performance.now() - tTrain) / 1000;
        console.log(
          `epoch ${epoch + 1} ${String(b + BATCH).padStart(5)}/${nTrain}  loss ${(lossSum / seen).toFixed(4)}  acc ${((100 * correct) / seen).toFixed(2)}%  ${el.toFixed(1)}s`,
        );
      }
    }
    testAcc = evaluate(net, test);
    history.push({ epoch: epoch + 1, lr, trainLoss: +(lossSum / seen).toFixed(4), testAccuracy: testAcc });
    console.log(
      `== epoch ${epoch + 1} done: test accuracy ${(100 * testAcc).toFixed(2)}%  (${((performance.now() - tTrain) / 1000).toFixed(1)}s)`,
    );
  }
  const trainSeconds = (performance.now() - tTrain) / 1000;

  let paramCount = 0;
  for (const k of Object.keys(P)) paramCount += P[k].length;
  const model = {
    name: "mnist-cnn",
    description: "Small CNN for handwritten digits, trained on MNIST by scripts/train-mnist-cnn.mjs",
    created: new Date().toISOString().slice(0, 10),
    input: { width: 28, height: 28, channels: 1, range: [0, 1], background: 0 },
    layers: [
      { type: "conv", name: "conv1", filters: 8, kernel: 5, stride: 1, padding: 0, activation: "relu", output: [24, 24, 8] },
      { type: "maxpool", size: 2, output: [12, 12, 8] },
      { type: "conv", name: "conv2", filters: 16, kernel: 5, stride: 1, padding: 0, activation: "relu", output: [8, 8, 16] },
      { type: "maxpool", size: 2, output: [4, 4, 16] },
      { type: "flatten", output: [256], order: "channel, row, col" },
      { type: "dense", name: "dense", units: 10, activation: "softmax" },
    ],
    layout: "feature maps are [channel][row][col]; conv weights are [out][in][ky][kx]; dense weights are [out][in]",
    paramCount,
    testAccuracy: +testAcc.toFixed(4),
    training: {
      images: nTrain,
      epochs: EPOCHS,
      batch: BATCH,
      optimizer: `SGD, momentum ${MOMENTUM}`,
      learningRates: LR.slice(0, EPOCHS),
      augmentation: `random shift +-${SHIFT} px`,
      seed: SEED,
      seconds: Math.round(trainSeconds),
      history,
    },
    encoding: "base64 of little-endian Float32 arrays",
    weights: Object.fromEntries(Object.keys(P).map((k) => [k, { shape: SHAPES[k], data: toBase64(P[k]) }])),
  };
  mkdirSync(dirname(OUT_MODEL), { recursive: true });
  writeFileSync(OUT_MODEL, JSON.stringify(model, null, 1));

  writeSamples(net, test);

  console.log(`Saved ${OUT_MODEL} (${paramCount} parameters, test accuracy ${(100 * testAcc).toFixed(2)}%)`);
  console.log(`Total time ${((performance.now() - t0) / 1000).toFixed(1)}s, training ${trainSeconds.toFixed(1)}s`);
}

// For each digit, the first test image the network classifies correctly ("Try an example" in the demo).
function writeSamples(net, test) {
  const samples = [];
  for (let d = 0; d < 10; d++) {
    let i = 0;
    for (; i < test.n; i++) {
      if (test.y[i] !== d) continue;
      const p = net.forward(test.x, i * 784);
      let best = 0;
      for (let k = 1; k < 10; k++) if (p[k] > p[best]) best = k;
      if (best === d) break;
    }
    samples.push({ label: d, index: i, pixels: Buffer.from(test.raw.subarray(i * 784, i * 784 + 784)).toString("base64") });
  }
  writeFileSync(
    OUT_SAMPLES,
    JSON.stringify(
      {
        source: "MNIST test set: for each digit, the first image the network classifies correctly",
        encoding: "base64 of 784 bytes (28x28, 0..255)",
        samples,
      },
      null,
      1,
    ),
  );
  console.log(`Saved ${OUT_SAMPLES}`);
}

// --samples-only: rebuild mnist-samples.json from the saved weights without training.
function samplesOnly() {
  checkData();
  const json = JSON.parse(readFileSync(OUT_MODEL, "utf8"));
  const P = {};
  for (const k of Object.keys(SHAPES)) {
    const buf = Buffer.from(json.weights[k].data, "base64");
    P[k] = new Float32Array(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length));
  }
  writeSamples(createNet(Float32Array, P), loadSet("t10k"));
}

if (args["samples-only"]) samplesOnly();
else main();
