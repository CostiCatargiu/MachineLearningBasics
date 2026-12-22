/** Black or white text, whichever reads better on a solid background colour given as #rrggbb. */
export function textOn(hex: string): string {
  const lin = (i: number) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  const l = 0.2126 * lin(1) + 0.7152 * lin(3) + 0.0722 * lin(5);
  // Contrast with white is 1.05 / (l + 0.05); with near-black #0b1020 it is (l + 0.05) / 0.056.
  return 1.05 / (l + 0.05) >= (l + 0.05) / 0.056 ? "#ffffff" : "#0b1020";
}
