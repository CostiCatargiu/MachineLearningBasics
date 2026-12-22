// Forward pass of the small MNIST CNN trained by scripts/train-mnist-cnn.mjs (same math, same memory layout).
// Feature maps are [channel][row][col]; conv weights are [out][in][ky][kx]; dense weights are [out][in].

export type ModelJson = {
  created: string;
  paramCount: number;
  testAccuracy: number;
  training?: { images?: number; epochs?: number };
  weights: Record<string, { shape: number[]; data: string }>;
};

export type CnnModel = {
  conv1W: Float32Array; // 8 x 1 x 5 x 5
  conv1b: Float32Array; // 8
  conv2W: Float32Array; // 16 x 8 x 5 x 5
  conv2b: Float32Array; // 16
  denseW: Float32Array; // 10 x 256
  denseb: Float32Array; // 10
  paramCount: number;
  testAccuracy: number;
  trainImages: number;
  created: string;
};

export type CnnOutput = {
  conv1: Float32Array; // 8 maps of 24 x 24, after ReLU
  conv2: Float32Array; // 16 maps of 8 x 8, after ReLU
  probs: Float32Array; // 10 softmax probabilities
  digit: number;
};

const SIZES: Record<string, number> = {
  conv1W: 200,
  conv1b: 8,
  conv2W: 3200,
  conv2b: 16,
  denseW: 2560,
  denseb: 10,
};

function decodeFloat32(b64: string): Float32Array {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  // The file stores little-endian floats; read through a DataView so byte order never matters.
  const view = new DataView(bytes.buffer);
  const out = new Float32Array(bytes.length / 4);
  for (let i = 0; i < out.length; i++) out[i] = view.getFloat32(i * 4, true);
  return out;
}

export function parseModel(json: ModelJson): CnnModel {
  const w: Record<string, Float32Array> = {};
  for (const [name, size] of Object.entries(SIZES)) {
    const entry = json.weights[name];
    if (!entry) throw new Error(`Missing weights: ${name}`);
    const arr = decodeFloat32(entry.data);
    if (arr.length !== size) throw new Error(`Wrong size for ${name}: ${arr.length}, expected ${size}`);
    w[name] = arr;
  }
  return {
    conv1W: w.conv1W,
    conv1b: w.conv1b,
    conv2W: w.conv2W,
    conv2b: w.conv2b,
    denseW: w.denseW,
    denseb: w.denseb,
    paramCount: json.paramCount,
    testAccuracy: json.testAccuracy,
    trainImages: json.training?.images ?? 60000,
    created: json.created,
  };
}

/** Runs the network on a 28 x 28 image with values 0..1 (white digit on black). */
export function forward(m: CnnModel, x: Float32Array): CnnOutput {
  const c1 = new Float32Array(8 * 576);
  const p1 = new Float32Array(8 * 144);
  const c2 = new Float32Array(16 * 64);
  const p2 = new Float32Array(256);
  const probs = new Float32Array(10);

  // conv1 (5 x 5, no padding) + ReLU: 28 x 28 x 1 -> 24 x 24 x 8
  for (let f = 0; f < 8; f++) {
    for (let oy = 0; oy < 24; oy++) {
      for (let ox = 0; ox < 24; ox++) {
        let s = m.conv1b[f];
        for (let ky = 0; ky < 5; ky++) {
          for (let kx = 0; kx < 5; kx++) s += x[(oy + ky) * 28 + ox + kx] * m.conv1W[f * 25 + ky * 5 + kx];
        }
        c1[f * 576 + oy * 24 + ox] = s > 0 ? s : 0;
      }
    }
  }
  // max pool 2 x 2: -> 12 x 12 x 8
  for (let c = 0; c < 8; c++) {
    for (let py = 0; py < 12; py++) {
      for (let px = 0; px < 12; px++) {
        const i = c * 576 + py * 48 + px * 2;
        p1[c * 144 + py * 12 + px] = Math.max(c1[i], c1[i + 1], c1[i + 24], c1[i + 25]);
      }
    }
  }
  // conv2 (5 x 5 over 8 channels) + ReLU: -> 8 x 8 x 16
  for (let f = 0; f < 16; f++) {
    for (let oy = 0; oy < 8; oy++) {
      for (let ox = 0; ox < 8; ox++) {
        let s = m.conv2b[f];
        for (let c = 0; c < 8; c++) {
          for (let ky = 0; ky < 5; ky++) {
            for (let kx = 0; kx < 5; kx++) {
              s += p1[c * 144 + (oy + ky) * 12 + ox + kx] * m.conv2W[(f * 8 + c) * 25 + ky * 5 + kx];
            }
          }
        }
        c2[f * 64 + oy * 8 + ox] = s > 0 ? s : 0;
      }
    }
  }
  // max pool 2 x 2: -> 4 x 4 x 16, flattened as channel, row, col
  for (let c = 0; c < 16; c++) {
    for (let py = 0; py < 4; py++) {
      for (let px = 0; px < 4; px++) {
        const i = c * 64 + py * 16 + px * 2;
        p2[c * 16 + py * 4 + px] = Math.max(c2[i], c2[i + 1], c2[i + 8], c2[i + 9]);
      }
    }
  }
  // dense 256 -> 10, then softmax
  let max = -Infinity;
  for (let k = 0; k < 10; k++) {
    let s = m.denseb[k];
    for (let j = 0; j < 256; j++) s += m.denseW[k * 256 + j] * p2[j];
    probs[k] = s;
    if (s > max) max = s;
  }
  let sum = 0;
  for (let k = 0; k < 10; k++) {
    probs[k] = Math.exp(probs[k] - max);
    sum += probs[k];
  }
  let digit = 0;
  for (let k = 0; k < 10; k++) {
    probs[k] /= sum;
    if (probs[k] > probs[digit]) digit = k;
  }
  return { conv1: c1, conv2: c2, probs, digit };
}
