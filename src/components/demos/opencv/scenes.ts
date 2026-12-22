// Procedural test photos for the OpenCV demos, drawn pixel by pixel (pure, deterministic).
import { gaussian, seeded } from "../ui";
import type { Img } from "./imgproc";
import { blank } from "./imgproc";
import { applyH, homographyFrom4 } from "./geometry";
import type { Pt } from "./geometry";

type RGB = [number, number, number];

const clamp255 = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v);

export type SceneObject = { kind: "coin" | "square" | "triangle"; x: number; y: number; r: number; color: RGB };

/** The objects of the coins scene: 9 coins and 3 other shapes, all well separated. */
export const COIN_OBJECTS: SceneObject[] = [
  { kind: "coin", x: 46, y: 50, r: 22, color: [214, 178, 92] },
  { kind: "coin", x: 112, y: 42, r: 17, color: [196, 198, 204] },
  { kind: "coin", x: 176, y: 56, r: 24, color: [214, 178, 92] },
  { kind: "coin", x: 270, y: 44, r: 19, color: [190, 120, 74] },
  { kind: "coin", x: 60, y: 128, r: 19, color: [196, 198, 204] },
  { kind: "coin", x: 236, y: 124, r: 22, color: [214, 178, 92] },
  { kind: "coin", x: 40, y: 200, r: 23, color: [190, 120, 74] },
  { kind: "coin", x: 196, y: 196, r: 18, color: [196, 198, 204] },
  { kind: "coin", x: 286, y: 200, r: 20, color: [214, 178, 92] },
  { kind: "square", x: 140, y: 126, r: 22, color: [92, 196, 160] },
  { kind: "triangle", x: 118, y: 200, r: 27, color: [222, 110, 150] },
  { kind: "square", x: 292, y: 122, r: 12, color: [230, 210, 120] },
];

function inside(o: SceneObject, x: number, y: number) {
  const dx = x - o.x;
  const dy = y - o.y;
  if (o.kind === "coin") return dx * dx + dy * dy <= o.r * o.r;
  if (o.kind === "square") return Math.abs(dx) <= o.r && Math.abs(dy) <= o.r;
  // triangle pointing up, height 1.7 r
  const top = o.y - o.r;
  const bottom = o.y + 0.7 * o.r;
  if (y < top || y > bottom) return false;
  const half = ((y - top) / (bottom - top)) * o.r * 1.1;
  return Math.abs(dx) <= half;
}

/**
 * 320 x 240 RGB: coins and shapes on a blue-gray table. The light falls off towards the
 * bottom left, so the left side is much darker than the right: one threshold for the whole
 * image struggles, a local (adaptive) threshold does not.
 */
export function coinsScene(): Img {
  const w = 320;
  const h = 240;
  const img = blank(w, h, 3);
  const rand = seeded(11);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const light = 0.42 + 0.68 * Math.min(1, Math.max(0, (x / w) * 0.75 + (1 - y / h) * 0.45));
      let c: RGB = [62, 78, 96];
      for (const o of COIN_OBJECTS) {
        if (inside(o, x, y)) {
          c = o.color;
          if (o.kind === "coin") {
            // a darker ring and a small emblem, like a real coin
            const d = Math.hypot(x - o.x, y - o.y) / o.r;
            const f = d > 0.8 && d < 0.88 ? 0.78 : d < 0.35 && (x + y) % 5 === 0 ? 0.85 : 1;
            c = [c[0] * f, c[1] * f, c[2] * f];
          }
          break;
        }
      }
      const n = 7 * gaussian(rand);
      const o = (y * w + x) * 3;
      img.data[o] = clamp255(c[0] * light + n);
      img.data[o + 1] = clamp255(c[1] * light + n);
      img.data[o + 2] = clamp255(c[2] * light + n);
    }
  }
  // a few salt-and-pepper specks
  for (let i = 0; i < 160; i++) {
    const x = Math.floor(rand() * w);
    const y = Math.floor(rand() * h);
    const v = rand() < 0.5 ? 0 : 255;
    const o = (y * w + x) * 3;
    img.data[o] = img.data[o + 1] = img.data[o + 2] = v;
  }
  return img;
}

/** The corners of the document in the document scene, clockwise from top left. */
export const DOC_CORNERS: Pt[] = [
  { x: 92, y: 30 },
  { x: 250, y: 52 },
  { x: 236, y: 222 },
  { x: 60, y: 196 },
];

/** Document content at (u, v) in 0..1: white paper, a title, text lines, a box. Returns gray 0..255. */
export function docInk(u: number, v: number, words: number[][]): number {
  const paper = 238;
  if (u < 0.08 || u > 0.92 || v < 0.06 || v > 0.94) return paper;
  // title bar
  if (v > 0.08 && v < 0.14) return u < 0.62 ? 40 : paper;
  // a framed box at the bottom right
  if (u > 0.56 && u < 0.9 && v > 0.62 && v < 0.88) {
    const edge = u < 0.58 || u > 0.88 || v < 0.635 || v > 0.865;
    if (edge) return 60;
    // a small bar chart inside
    const bars = [0.5, 0.8, 0.35, 0.65];
    const bi = Math.floor((u - 0.6) / 0.07);
    if (bi >= 0 && bi < 4 && (u - 0.6) % 0.07 < 0.045 && v > 0.84 - bars[bi] * 0.17) return 120;
    return paper;
  }
  // text lines
  const line = Math.floor((v - 0.2) / 0.055);
  if (line < 0 || line >= words.length) return paper;
  const inLine = (v - 0.2) % 0.055;
  if (inLine > 0.026) return paper;
  const maxU = u > 0.54 && v > 0.6 ? 0.54 : 0.92;
  if (u > maxU) return paper;
  // words: alternating ink and gaps along the line
  let pos = 0.08;
  for (const len of words[line]) {
    if (u >= pos && u < pos + len) return 55;
    pos += len + 0.025;
    if (pos > 0.92) break;
  }
  return paper;
}

export function docWords(seed = 5): number[][] {
  const rand = seeded(seed);
  const lines: number[][] = [];
  for (let i = 0; i < 13; i++) {
    const ws: number[] = [];
    const end = i % 4 === 3 ? 0.55 : 0.92;
    let pos = 0.08;
    while (pos < end) {
      const len = 0.04 + rand() * 0.11;
      if (pos + len > end) break;
      ws.push(len);
      pos += len + 0.025;
    }
    lines.push(ws);
  }
  return lines;
}

/**
 * 320 x 240 RGB: a sheet of paper photographed at an angle, lying on a wooden table,
 * with a shadow across it (uneven light).
 */
export function documentScene(): Img {
  const w = 320;
  const h = 240;
  const img = blank(w, h, 3);
  const rand = seeded(23);
  const words = docWords();
  // maps scene pixels to document coordinates (u, v) in 0..1
  const H = homographyFrom4(DOC_CORNERS, [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 1, y: 1 },
    { x: 0, y: 1 },
  ]);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const grain = Math.sin(y * 0.35 + Math.sin(x * 0.05) * 3) * 10;
      let c: RGB = [120 + grain, 84 + grain * 0.7, 56 + grain * 0.5];
      const p = H ? applyH(H, x + 0.5, y + 0.5) : null;
      if (p && p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1) {
        const g = docInk(p.x, p.y, words);
        c = [g, g * 0.99, g * 0.96];
      }
      const shade = 1 - 0.45 * Math.max(0, Math.min(1, (x - 150) / 170 + (y - 30) / 400));
      const n = 5 * gaussian(rand);
      const o = (y * w + x) * 3;
      img.data[o] = clamp255(c[0] * shade + n);
      img.data[o + 1] = clamp255(c[1] * shade + n);
      img.data[o + 2] = clamp255(c[2] * shade + n);
    }
  }
  return img;
}

// ---------------------------------------------------------------------------------------------
// More test photos for the Image lab of the playground (400 x 300 or 320 x 360, deterministic).
// ---------------------------------------------------------------------------------------------

const smooth01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** Coverage of a pixel by a shape, from the signed distance d to its border (negative inside): soft 1-pixel edges. */
const cover = (d: number) => smooth01(0.5 - d);

function put(img: Img, x: number, y: number, c: RGB, n: number) {
  const o = (y * img.w + x) * 3;
  img.data[o] = clamp255(c[0] + n);
  img.data[o + 1] = clamp255(c[1] + n);
  img.data[o + 2] = clamp255(c[2] + n);
}

/** The vanishing point and the bottom ends of the 3 lane lines of the street scene (left, centre, right). */
export const STREET = { vx: 200, vy: 128, w: 400, h: 300, lanes: [62, 200, 338] };

/**
 * 400 x 300 RGB: a road seen from the driver's seat. A yellow line on the left, a dashed centre line
 * and a white line on the right meet at the horizon; a red car drives ahead in the right lane.
 */
export function streetScene(): Img {
  const { w, h, vx, vy, lanes } = STREET;
  const img = blank(w, h, 3);
  const rand = seeded(31);
  const lineColors: RGB[] = [
    [230, 190, 40],
    [235, 235, 235],
    [235, 235, 235],
  ];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let c: RGB;
      const hill = 112 + 7 * Math.sin(x * 0.045) + 4 * Math.sin(x * 0.13 + 1);
      if (y < vy) {
        c = mix([110, 160, 220], [205, 220, 235], y / vy);
        if (y > hill) c = mix([70, 110, 72], [52, 88, 58], (y - hill) / 16);
        // two trees on the left
        for (const [tx, ty, r] of [
          [34, 92, 24],
          [86, 104, 15],
        ]) {
          const d = Math.hypot(x - tx, y - ty) - r;
          if (d < 0.5) c = mix(c, [38 + (x % 3) * 6, 78, 44], cover(d));
        }
      } else {
        const t = (y - vy) / (h - vy);
        // the road widens towards the bottom; outside it there is grass
        const half = 14 + 236 * t;
        const dRoad = Math.abs(x - vx) - half;
        const grass: RGB = [86 + ((x * 7 + y * 13) % 11), 132 + ((x * 3 + y * 5) % 13), 66];
        const asphalt: RGB = [100 - 8 * t, 100 - 8 * t, 106 - 8 * t];
        c = mix(grass, asphalt, cover(dRoad));
        // lane lines: their width grows with the distance from the horizon
        const lw = 0.4 + 4.6 * t;
        const depth = 1 / Math.max(t, 1e-3);
        lanes.forEach((bx, li) => {
          const lx = vx + (bx - vx) * t;
          const dash = li !== 1 || (depth * 3) % 2 < 1;
          if (dash && y > vy + 6) c = mix(c, lineColors[li], cover(Math.abs(x - lx) - lw));
        });
        // the car: shadow, body, rear window, lights and wheels
        if (y >= 222 && y < 232 && x >= 212 && x < 284) c = mix(c, [40, 40, 44], 0.7);
        if (x >= 216 && x < 280 && y >= 196 && y < 226) {
          c = [176, 32, 36];
          if (y < 200) c = [150, 26, 30];
          if (y >= 204 && y < 210 && (x < 226 || x >= 270)) c = [255, 120, 70];
          if (y >= 214 && y < 220 && x >= 238 && x < 258) c = [220, 220, 210];
        }
        if (x >= 224 && x < 272 && y >= 180 && y < 196) c = x < 228 || x >= 268 || y < 184 ? [160, 28, 32] : [52, 62, 74];
        if (y >= 226 && y < 232 && ((x >= 220 && x < 232) || (x >= 264 && x < 276))) c = [24, 24, 26];
      }
      put(img, x, y, c, 4 * gaussian(rand));
    }
  }
  return img;
}

/**
 * 320 x 360 RGB: a head-and-shoulders portrait drawn with soft shading (light from the left),
 * with some skin blemishes and film grain, for smoothing and sharpening filters.
 */
export function portraitScene(): Img {
  const w = 320;
  const h = 360;
  const img = blank(w, h, 3);
  const rand = seeded(41);
  const skin: RGB = [222, 176, 146];
  const hair: RGB = [64, 44, 34];
  const shirt: RGB = [52, 96, 150];
  const spots: [number, number][] = [];
  for (let i = 0; i < 22; i++) spots.push([118 + rand() * 84, 120 + rand() * 90]);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      // background: a soft studio gradient
      let c: RGB = mix([92, 120, 128], [170, 186, 180], smooth01(1 - Math.hypot(x - 110, y - 90) / 300));
      // shoulders and shirt
      const shoulders = (y - 380) ** 2 / 150 ** 2 + (x - 160) ** 2 / 165 ** 2 - 1;
      if (shoulders < 0.05) c = mix(c, mix(shirt, [30, 60, 100], smooth01((x - 60) / 260)), cover(shoulders * 80));
      // neck
      const dNeck = Math.max(Math.abs(x - 160) - 30, 220 - y, y - 300);
      if (dNeck < 0.5 && shoulders > -0.02) c = mix(c, mix(skin, [150, 104, 84], 0.25 + 0.4 * smooth01((x - 140) / 50)), cover(dNeck));
      // face: an ellipse with light from the top left
      const fx = (x - 160) / 66;
      const fy = (y - 160) / 86;
      const dFace = (Math.hypot(fx, fy) - 1) * 70;
      if (dFace < 0.5) {
        const shade = 0.62 + 0.42 * smooth01(0.7 - 0.55 * fx - 0.25 * fy + 0.2 * (1 - fx * fx - fy * fy));
        c = mix(c, [skin[0] * shade, skin[1] * shade, skin[2] * shade], cover(dFace));
      }
      // hair: a cap over the top of the head
      const dHair = (Math.hypot((x - 160) / 76, (y - 136) / 82) - 1) * 70;
      if (dHair < 0.5 && (y < 112 + 0.004 * (x - 150) ** 2 || Math.abs(x - 160) > 62)) c = mix(c, hair, cover(dHair));
      // eyes, brows, nose shadow and mouth
      for (const ex of [134, 186]) {
        const de = (Math.hypot((x - ex) / 11, (y - 158) / 5) - 1) * 5;
        if (de < 0.5) c = mix(c, [250, 246, 240], cover(de));
        const di = Math.hypot(x - ex, y - 158) - 4.2;
        if (di < 0.5) c = mix(c, [58, 42, 32], cover(di));
        const db = Math.abs(y - 143 - 0.02 * (x - ex) ** 2) - 2;
        if (db < 0.5 && Math.abs(x - ex) < 15) c = mix(c, hair, cover(db));
      }
      const dn = Math.abs(x - 168 + (y - 170) * 0.15) - 2.5;
      if (dn < 0.5 && y > 162 && y < 196) c = mix(c, [176, 128, 104], 0.6 * cover(dn));
      const dm = Math.abs(y - 214 + 0.025 * (x - 160) ** 2) - 2.6;
      if (dm < 0.5 && Math.abs(x - 160) < 22) c = mix(c, [168, 72, 76], cover(dm));
      // blemishes
      if (dFace < -4) {
        for (const [sx, sy] of spots) {
          const ds = Math.hypot(x - sx, y - sy) - 1.8;
          if (ds < 0.5) c = mix(c, [180, 120, 100], 0.7 * cover(ds));
        }
      }
      put(img, x, y, c, 6 * gaussian(rand));
    }
  }
  return img;
}

/**
 * 400 x 300 gray-on-RGB test chart for aliasing: a zone plate (rings that get finer towards the
 * edge) on the left, and fine stripes, a checkerboard and a brick wall on the right.
 */
export function stripesScene(): Img {
  const w = 400;
  const h = 300;
  const img = blank(w, h, 3);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let v: number;
      if (x < 210) {
        // zone plate: the local frequency grows linearly with the distance from the centre
        const r2 = (x - 105) ** 2 + (y - 150) ** 2;
        v = 128 + 120 * Math.cos((Math.PI * r2) / 300);
      } else if (y < 70) {
        v = x % 4 < 2 ? 230 : 30; // vertical stripes, period 4
      } else if (y < 140) {
        v = (x + y) % 6 < 3 ? 220 : 40; // diagonal stripes, period 6
      } else if (y < 210) {
        v = (Math.floor(x / 3) + Math.floor(y / 3)) % 2 ? 215 : 45; // 3-pixel checkerboard
      } else {
        // brick wall: 8-pixel rows, bricks 20 pixels long, offset every other row, light mortar
        const row = Math.floor((y - 210) / 8);
        const bx = (x + (row % 2) * 10) % 20;
        const mortar = (y - 210) % 8 === 0 || bx === 0;
        v = mortar ? 210 : 90 + ((row * 37 + Math.floor((x + (row % 2) * 10) / 20) * 53) % 40);
      }
      const o = (y * w + x) * 3;
      img.data[o] = img.data[o + 1] = img.data[o + 2] = clamp255(v);
      if (x >= 210 && y >= 210 && v < 200) {
        img.data[o] = clamp255(v * 1.5);
        img.data[o + 1] = clamp255(v * 0.75);
        img.data[o + 2] = clamp255(v * 0.6);
      }
    }
  }
  // a thin separator between the two halves
  for (let y = 0; y < h; y++) for (let x = 208; x < 212; x++) put(img, x, y, [20, 20, 24], 0);
  return img;
}

/**
 * 400 x 300 RGB: a street at night, photographed with a phone in low light. Very dark, with a
 * street lamp, lit windows and strong sensor noise (grain plus a few hot pixels).
 */
export function nightScene(): Img {
  const w = 400;
  const h = 300;
  const img = blank(w, h, 3);
  const rand = seeded(53);
  const buildings = [
    { x0: 0, x1: 92, top: 70 },
    { x0: 92, x1: 170, top: 120 },
    { x0: 190, x1: 300, top: 46 },
    { x0: 300, x1: 400, top: 100 },
  ];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let c: RGB = mix([10, 14, 30], [26, 26, 40], y / 230);
      for (const b of buildings) {
        if (x >= b.x0 && x < b.x1 && y >= b.top) {
          c = [18, 18, 22];
          // windows on a grid, about one in three is lit
          const wx = (x - b.x0 - 8) % 22;
          const wy = (y - b.top - 10) % 26;
          const lit = ((Math.floor((x - b.x0) / 22) * 7 + Math.floor((y - b.top) / 26) * 3 + b.x0) % 5) < 2;
          if (x - b.x0 >= 8 && y - b.top >= 10 && wx < 12 && wy < 14 && x < b.x1 - 6 && y < 236) c = lit ? [120, 92, 46] : [24, 26, 34];
        }
      }
      if (y >= 236) c = [22, 22, 26]; // the street
      // the lamp post and the pool of light under the lamp
      if (x >= 176 && x < 180 && y >= 80) c = [30, 30, 32];
      const glow = Math.exp(-((x - 178) ** 2 + (y - 80) ** 2) / 900);
      const pool = y >= 236 ? Math.exp(-((x - 178) ** 2) / 2500 - (y - 270) ** 2 / 900) : 0;
      c = mix(c, [255, 214, 150], Math.min(1, 0.9 * glow + 0.35 * pool));
      // a bright sign on the right building
      if (x >= 318 && x < 382 && y >= 128 && y < 146) c = (x - 318) % 9 < 6 && y >= 132 && y < 142 ? [70, 170, 150] : [28, 52, 48];
      // sensor noise: stronger in the dark (shot noise is roughly proportional to the square root)
      const s = 6 + 0.25 * Math.sqrt(c[0] + c[1] + c[2]);
      const o = (y * w + x) * 3;
      img.data[o] = clamp255(c[0] + s * gaussian(rand));
      img.data[o + 1] = clamp255(c[1] + s * gaussian(rand));
      img.data[o + 2] = clamp255(c[2] + s * gaussian(rand));
    }
  }
  for (let i = 0; i < 260; i++) {
    const x = Math.floor(rand() * w);
    const y = Math.floor(rand() * h);
    const o = (y * w + x) * 3;
    const ch = Math.floor(rand() * 3);
    img.data[o + ch] = 255;
  }
  return img;
}

export type FruitObject = { x: number; y: number; rx: number; ry: number; color: RGB; name: string };

/** Fruit and objects of the color scene. */
export const FRUIT: FruitObject[] = [
  { x: 52, y: 62, rx: 34, ry: 32, color: [205, 32, 38], name: "red apple" },
  { x: 136, y: 58, rx: 32, ry: 30, color: [240, 132, 20], name: "orange" },
  { x: 226, y: 66, rx: 52, ry: 20, color: [236, 206, 40], name: "banana" },
  { x: 60, y: 150, rx: 26, ry: 26, color: [80, 172, 50], name: "lime" },
  { x: 140, y: 150, rx: 30, ry: 36, color: [44, 92, 200], name: "blue cup" },
  { x: 222, y: 148, rx: 30, ry: 28, color: [120, 52, 150], name: "plum" },
  { x: 284, y: 140, rx: 20, ry: 20, color: [200, 30, 70], name: "cherry" },
];

/** 320 x 200 RGB: colored fruit on a pale table, each lit from the top left (dark and bright sides). */
export function fruitScene(): Img {
  const w = 320;
  const h = 200;
  const img = blank(w, h, 3);
  const rand = seeded(3);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let c: RGB = [212, 204, 190];
      let shade = 0.82 + 0.18 * (1 - y / h);
      for (const f of FRUIT) {
        const dx = (x - f.x) / f.rx;
        const dy = (y - f.y) / f.ry;
        const d2 = dx * dx + dy * dy;
        if (d2 <= 1) {
          c = f.color;
          // light from the top left: bright on that side, darker on the other
          shade = 0.45 + 0.75 * Math.max(0, Math.min(1, 0.65 - 0.45 * dx - 0.45 * dy + 0.25 * (1 - d2)));
          break;
        }
        // soft shadow to the bottom right
        const sx = (x - f.x - 6) / f.rx;
        const sy = (y - f.y - 6) / f.ry;
        if (sx * sx + sy * sy <= 1) shade = Math.min(shade, 0.72);
      }
      const n = 4 * gaussian(rand);
      const o = (y * w + x) * 3;
      img.data[o] = clamp255(c[0] * shade + n);
      img.data[o + 1] = clamp255(c[1] * shade + n);
      img.data[o + 2] = clamp255(c[2] * shade + n);
    }
  }
  return img;
}
