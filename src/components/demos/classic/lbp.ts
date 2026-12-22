// Local binary patterns on a small procedural grayscale image. Shared by LbpDemo.

import { seeded } from "../ui";

export const SIZE = 32;

/** Neighbour offsets [row, column], clockwise from the top-left neighbour (the most significant bit). */
export const NEIGHBOURS: [number, number][] = [
  [-1, -1],
  [-1, 0],
  [-1, 1],
  [0, 1],
  [1, 1],
  [1, 0],
  [1, -1],
  [0, -1],
];

/** Four textures in four 16 × 16 quadrants, gray values from 60 to 180. */
export function makeTextureImage(): number[][] {
  const rand = seeded(11);
  const img: number[][] = [];
  for (let r = 0; r < SIZE; r++) {
    const row: number[] = [];
    for (let c = 0; c < SIZE; c++) {
      const noise = Math.floor(rand() * 121) + 60;
      let v: number;
      if (r < 16 && c < 16) v = c % 4 < 2 ? 160 : 80; // vertical stripes
      else if (r < 16) v = (r + c) % 6 < 3 ? 150 : 90; // diagonal stripes
      else if (c < 16) {
        const dr = ((r - 16) % 5) - 2;
        const dc = (c % 5) - 2;
        v = dr * dr + dc * dc <= 1 ? 170 : 70; // bright dots
      } else v = noise; // noise
      row.push(v);
    }
    img.push(row);
  }
  return img;
}

export const QUADRANT_NAMES = ["vertical stripes", "diagonal stripes", "dots", "noise"];

export function quadrantOf(r: number, c: number) {
  return (r < 16 ? 0 : 2) + (c < 16 ? 0 : 1);
}

/** The 8 bits of a pixel (1 if the neighbour is at least as bright as the centre), in reading order. */
export function lbpBits(img: number[][], r: number, c: number): number[] {
  const centre = img[r][c];
  return NEIGHBOURS.map(([dr, dc]) => (img[r + dr][c + dc] >= centre ? 1 : 0));
}

export function bitsToCode(bits: number[]) {
  return bits.reduce((acc, b) => acc * 2 + b, 0);
}

/** Number of 0/1 changes when the 8 bits are read in a circle. */
export function transitions(bits: number[]) {
  let t = 0;
  for (let i = 0; i < bits.length; i++) if (bits[i] !== bits[(i + 1) % bits.length]) t++;
  return t;
}

/** Rotation-invariant uniform bin (10 bins): the number of 1s for a uniform code, 9 for all other codes. */
export function riuBin(bits: number[]) {
  return transitions(bits) <= 2 ? bits.reduce((a, b) => a + b, 0) : 9;
}

/** LBP code of every inner pixel; the one-pixel border gets -1. */
export function lbpImage(img: number[][]): number[][] {
  return img.map((row, r) =>
    row.map((_, c) => (r === 0 || c === 0 || r === SIZE - 1 || c === SIZE - 1 ? -1 : bitsToCode(lbpBits(img, r, c)))),
  );
}

/** The 10-bin histogram of one quadrant's inner pixels. */
export function quadrantHistogram(img: number[][], q: number) {
  const h = Array<number>(10).fill(0);
  for (let r = 1; r < SIZE - 1; r++)
    for (let c = 1; c < SIZE - 1; c++) if (quadrantOf(r, c) === q) h[riuBin(lbpBits(img, r, c))]++;
  return h;
}
