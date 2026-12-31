/** Small deterministic random generator without any page code, so it can also run in a worker. Same numbers as seeded in ui.tsx. */
export function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}
