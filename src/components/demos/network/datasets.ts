import { seeded, gaussian } from "../ui";
import type { Point } from "./mlp";

export type DatasetName = "circle" | "xor" | "spiral" | "blobs";

export const DATASETS: Record<DatasetName, string> = {
  circle: "Circle",
  xor: "XOR",
  spiral: "Spiral",
  blobs: "Blobs",
};

/** Points live roughly in [-1, 1] x [-1, 1]; the plot shows [-RANGE, RANGE]. */
export const RANGE = 1.4;

const N = 200;

// Rounded so the server and the browser produce identical numbers (Math.log/cos can differ in the last digit).
const r4 = (v: number) => Math.round(v * 1e4) / 1e4;

/** Deterministic dataset: the same name and noise always give the same points. */
export function makeDataset(name: DatasetName, noise: number): Point[] {
  const rand = seeded(name.length * 101 + 17);
  const pts: Point[] = [];
  const jitter = () => gaussian(rand) * noise * 0.4;
  const push = (x1: number, x2: number, label: 0 | 1) => pts.push({ x1: r4(x1), x2: r4(x2), label });

  if (name === "circle") {
    for (let i = 0; i < N; i++) {
      const label: 0 | 1 = i % 2 === 0 ? 1 : 0;
      const r = label ? rand() * 0.45 : 0.7 + rand() * 0.3;
      const t = rand() * 2 * Math.PI;
      push(r * Math.cos(t) + jitter(), r * Math.sin(t) + jitter(), label);
    }
  } else if (name === "xor") {
    for (let i = 0; i < N; i++) {
      const pad = 0.06;
      let x1 = rand() * 2 - 1;
      let x2 = rand() * 2 - 1;
      x1 += x1 > 0 ? pad : -pad;
      x2 += x2 > 0 ? pad : -pad;
      const label: 0 | 1 = x1 * x2 > 0 ? 1 : 0;
      push(x1 + jitter(), x2 + jitter(), label);
    }
  } else if (name === "spiral") {
    const half = N / 2;
    for (let i = 0; i < half; i++) {
      const r = (i / half) * 1.0;
      const t = (1.75 * i * 2 * Math.PI) / half;
      push(r * Math.sin(t) + jitter(), r * Math.cos(t) + jitter(), 1);
      push(r * Math.sin(t + Math.PI) + jitter(), r * Math.cos(t + Math.PI) + jitter(), 0);
    }
  } else {
    for (let i = 0; i < N / 2; i++) {
      const s = 0.22 + noise * 0.5;
      push(0.5 + gaussian(rand) * s, 0.5 + gaussian(rand) * s, 1);
      push(-0.5 + gaussian(rand) * s, -0.5 + gaussian(rand) * s, 0);
    }
  }
  return pts;
}
