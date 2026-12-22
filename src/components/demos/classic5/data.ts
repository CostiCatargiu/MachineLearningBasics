import { gaussian, seeded } from "../ui";

/** A labelled 2D point. Coordinates live in the square from −1 to 1. */
export type Pt = { x: number; y: number; label: 0 | 1 };

export type DatasetId = "blobs" | "moons" | "circles" | "xor";

export const DATASETS: { id: DatasetId; name: string }[] = [
  { id: "blobs", name: "Two blobs" },
  { id: "moons", name: "Moons" },
  { id: "circles", name: "Circles" },
  { id: "xor", name: "XOR" },
];

const clamp = (v: number) => Math.max(-0.97, Math.min(0.97, v));

/** n points of a dataset, half of each class, always the same for the same seed. */
export function makeDataset(id: DatasetId, n: number, seed: number): Pt[] {
  const rand = seeded(seed);
  const pts: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const label = (i % 2) as 0 | 1;
    let x = 0;
    let y = 0;
    if (id === "blobs") {
      const c = label ? [0.4, 0.35] : [-0.4, -0.3];
      x = c[0] + 0.3 * gaussian(rand);
      y = c[1] + 0.3 * gaussian(rand);
    } else if (id === "moons") {
      const t = Math.PI * rand();
      if (label === 0) {
        x = Math.cos(t) - 0.5;
        y = Math.sin(t) - 0.25;
      } else {
        x = 1 - Math.cos(t) - 0.5;
        y = 0.5 - Math.sin(t) - 0.25;
      }
      x = x * 0.62 + 0.18 * gaussian(rand) * 0.62;
      y = y * 0.62 + 0.18 * gaussian(rand) * 0.62;
    } else if (id === "circles") {
      const t = 2 * Math.PI * rand();
      const r = (label ? 0.32 : 0.75) + 0.1 * gaussian(rand);
      x = r * Math.cos(t);
      y = r * Math.sin(t);
    } else {
      const sx = rand() < 0.5 ? -1 : 1;
      const sy = label ? -sx : sx;
      x = sx * (0.08 + 0.8 * rand());
      y = sy * (0.08 + 0.8 * rand());
      x += 0.07 * gaussian(rand);
      y += 0.07 * gaussian(rand);
    }
    // a few points carry the wrong label, as in real data
    const flipped = (rand() < 0.04 ? 1 - label : label) as 0 | 1;
    pts.push({ x: Math.round(clamp(x) * 1e4) / 1e4, y: Math.round(clamp(y) * 1e4) / 1e4, label: flipped });
  }
  return pts;
}
