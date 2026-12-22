/**
 * Marching squares on a regular grid of values: returns an SVG path that traces where the values
 * cross `level`. `vals[r * cols + c]` is the value at column c, row r; row 0 is the top edge.
 * `px(c)` and `py(r)` turn grid coordinates (fractional) into SVG coordinates.
 */
export function contourPath(vals: ArrayLike<number>, cols: number, rows: number, level: number, px: (c: number) => number, py: (r: number) => number): string {
  const parts: string[] = [];
  const at = (c: number, r: number) => vals[r * cols + c] - level;
  const fmt = (v: number) => v.toFixed(1);
  for (let r = 0; r < rows - 1; r++) {
    for (let c = 0; c < cols - 1; c++) {
      const a = at(c, r); // top-left
      const b = at(c + 1, r); // top-right
      const d = at(c + 1, r + 1); // bottom-right
      const e = at(c, r + 1); // bottom-left
      const pts: [number, number][] = [];
      const edge = (u: number, v: number, x0: number, y0: number, x1: number, y1: number) => {
        if (u > 0 === v > 0) return;
        const t = u / (u - v);
        pts.push([x0 + t * (x1 - x0), y0 + t * (y1 - y0)]);
      };
      edge(a, b, c, r, c + 1, r);
      edge(b, d, c + 1, r, c + 1, r + 1);
      edge(d, e, c + 1, r + 1, c, r + 1);
      edge(e, a, c, r + 1, c, r);
      for (let k = 0; k + 1 < pts.length; k += 2) {
        parts.push(`M${fmt(px(pts[k][0]))} ${fmt(py(pts[k][1]))}L${fmt(px(pts[k + 1][0]))} ${fmt(py(pts[k + 1][1]))}`);
      }
    }
  }
  return parts.join("");
}
