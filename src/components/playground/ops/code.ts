// The NumPy code of the "Step by step on numbers" grids, built from the current numbers.
import type { Grid, Kern } from "./grid";

const num = (v: number) => (Number.isInteger(v) ? String(v) : String(Math.round(v * 1e6) / 1e6));

/** A grid as a NumPy array literal, one row per line. */
export function npArray(name: string, g: Grid, dtype = "float"): string {
  return `${name} = np.array([\n${g.map((r) => `    [${r.map(num).join(", ")}],`).join("\n")}\n], dtype=${dtype})`;
}

/** A kernel as an array over its divisor. */
export function npKernel(name: string, k: Kern): string {
  return k.div === 1 ? npArray(name, k.num) : `${npArray(name, k.num)} / ${num(k.div)}`;
}

/** The imports and a print helper that rounds like the grids (2 decimals, halves up). */
export const PY_HEAD = `import numpy as np

def show(a, d=2):
    # print a grid rounded like the page: up to d decimals, halves rounded up
    for row in np.atleast_2d(a):
        print("  ".join(f"{np.floor(v * 10**d + 0.5) / 10**d + 0.0:.10g}" for v in row))
`;
