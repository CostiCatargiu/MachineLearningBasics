"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

// A tiny skip-gram model with 2D embeddings: each word predicts the words seen around it.
// Words that share context words (pet, fur, vet) are pushed in the same direction.
const DATA: Record<string, string[]> = {
  cat: ["pet", "fur", "vet", "purr"],
  dog: ["pet", "fur", "vet", "bark"],
  horse: ["pet", "fur", "vet", "ride"],
  apple: ["eat", "sweet", "fresh", "tree"],
  banana: ["eat", "sweet", "fresh", "peel"],
  cake: ["eat", "sweet", "fresh", "bake"],
  car: ["drive", "road", "fuel", "park"],
  bus: ["drive", "road", "fuel", "ticket"],
  truck: ["drive", "road", "fuel", "load"],
};
const WORDS = Object.keys(DATA);
const CTX = [...new Set(Object.values(DATA).flat())];
// The shared context words appear twice as often as the word's own one.
const PAIRS = WORDS.flatMap((w, i) =>
  [...DATA[w].slice(0, 3), ...DATA[w]].map((c) => [i, CTX.indexOf(c)] as const),
);
const LR = 0.1;
const EPOCHS = [0, 1, 2, 3, 4, 5, 6, 8, 16];

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const softmax = (s: number[]) => {
  const m = Math.max(...s);
  const e = s.map((v) => Math.exp(v - m));
  const z = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / z);
};

const SNAPS = (() => {
  const rnd = mulberry32(5);
  const E = WORDS.map(() => [(rnd() * 2 - 1) * 1.2, (rnd() * 2 - 1) * 1.2]);
  const U = CTX.map(() => [(rnd() * 2 - 1) * 0.5, (rnd() * 2 - 1) * 0.5]);
  const loss = () =>
    PAIRS.reduce((acc, [w, c]) => acc - Math.log(softmax(U.map((u) => u[0] * E[w][0] + u[1] * E[w][1]))[c]), 0) / PAIRS.length;
  // Rounded, so that the server and the browser draw exactly the same numbers.
  const snap = (epoch: number) => ({ epoch, E: E.map((v) => v.map((x) => Math.round(x * 1000) / 1000)), loss: Math.round(loss() * 1000) / 1000 });
  const snaps = [snap(0)];
  for (let ep = 1; ep <= EPOCHS[EPOCHS.length - 1]; ep++) {
    for (const [w, c] of PAIRS) {
      const e = E[w];
      const p = softmax(U.map((u) => u[0] * e[0] + u[1] * e[1]));
      const ge = [0, 0];
      U.forEach((u, k) => {
        const g = p[k] - (k === c ? 1 : 0);
        ge[0] += g * u[0];
        ge[1] += g * u[1];
        u[0] -= LR * g * e[0];
        u[1] -= LR * g * e[1];
      });
      e[0] -= LR * ge[0];
      e[1] -= LR * ge[1];
    }
    if (EPOCHS.includes(ep)) snaps.push(snap(ep));
  }
  return snaps;
})();

const cos = (a: number[], b: number[]) => (a[0] * b[0] + a[1] * b[1]) / (Math.hypot(a[0], a[1]) * Math.hypot(b[0], b[1]));
const PAIRS_SHOWN = [
  ["cat", "dog"],
  ["apple", "banana"],
  ["bus", "truck"],
  ["cat", "apple"],
  ["dog", "car"],
].map(([a, b]) => ({ a, b, i: WORDS.indexOf(a), j: WORDS.indexOf(b) }));
const COS = SNAPS.map((sn) => PAIRS_SHOWN.map((p) => cos(sn.E[p.i], sn.E[p.j])));

const f2 = (v: number) => v.toFixed(2).replace("-", "−");
const LAST = SNAPS.length - 1;

const steps: AnimStep[] = SNAPS.map((sn, k) => {
  const [catDog, , , catApple] = COS[k];
  if (k === 0)
    return {
      label: `Before training, the ${WORDS.length} words get random 2D vectors: cat and dog have cosine similarity ${f2(catDog)}, cat and apple ${f2(catApple)}. Loss ${sn.loss.toFixed(2)}.`,
      ms: 3000,
    };
  if (k === LAST)
    return {
      label: (
        <>
          After {sn.epoch} passes the words form three groups: cat and dog <b className="text-foreground">{f2(catDog)}</b>, cat and apple{" "}
          <b className="text-foreground">{f2(catApple)}</b>. Loss {sn.loss.toFixed(2)}.
        </>
      ),
      ms: 3400,
    };
  return {
    label: `After ${sn.epoch} pass${sn.epoch > 1 ? "es" : ""} over the pairs: cat and dog ${f2(catDog)}, cat and apple ${f2(catApple)}, loss ${sn.loss.toFixed(2)}.`,
    ms: 1700,
  };
});

const PINK = "#f472b6";
const AMBER = "#fbbf24";
const CYAN = "#22d3ee";
const GROUP_COLOR = [PINK, AMBER, CYAN];
const GROUP_NAME = ["pet, fur, vet", "eat, sweet, fresh", "drive, road, fuel"];

const MAP = 270;
const R = Math.max(...SNAPS.flatMap((sn) => sn.E.flat().map(Math.abs))) * 1.08;
// Rounded: the training runs on the server and again in the browser, and Math.exp / Math.log may differ in
// the last digit between the two, which would make the drawn positions differ (a hydration mismatch).
const r2 = (v: number) => Math.round(v * 100) / 100;
const mx = (v: number) => r2(10 + ((v + R) / (2 * R)) * MAP);
const my = (v: number) => r2(24 + ((R - v) / (2 * R)) * MAP);
// For every snapshot, each label takes the first spot next to its point that stays on the map
// and does not cover another point or a label placed before it.
const CHAR_W = 8.6;
const SPOTS = [[9, 4], [9, -8], [9, 16], [-9, 4], [-9, -8], [-9, 16], [9, -20], [-9, -20], [9, 28], [-9, 28], [9, -32], [-9, -32], [9, 40], [-9, 40]];
type Rect = { x1: number; y1: number; x2: number; y2: number };
const hit = (a: Rect, b: Rect) => a.x1 < b.x2 && b.x1 < a.x2 && a.y1 < b.y2 && b.y1 < a.y2;
const LABELS = SNAPS.map((sn) => {
  const P = sn.E.map((v) => [mx(v[0]), my(v[1])]);
  const taken: Rect[] = P.map(([x, y]) => ({ x1: x - 6, y1: y - 6, x2: x + 6, y2: y + 6 }));
  return WORDS.map((w, i) => {
    const [x, y] = P[i];
    const lw = w.length * CHAR_W;
    const boxes = SPOTS.map(([dx, dy]) => {
      const x1 = dx > 0 ? x + dx : x + dx - lw;
      return { x1: x1 - 2, y1: y + dy - 12, x2: x1 + lw + 2, y2: y + dy + 3 };
    });
    const onMap = (b: Rect) => b.x1 >= 12 && b.x2 <= 8 + MAP && b.y1 >= 26 && b.y2 <= 22 + MAP;
    const k = Math.max(0, boxes.findIndex((b) => onMap(b) && taken.every((t, ti) => ti === i || !hit(t, b))));
    taken.push(boxes[k]);
    return { dx: boxes[k].x1 + 2 - x, dy: SPOTS[k][1] };
  });
});

/** The 2D map, 290 × 300. */
function Map2D({ s }: { s: number }) {
  const E = SNAPS[s].E;
  const E0 = SNAPS[0].E;
  return (
    <g fill="currentColor">
      <text x={10} y={14} fontSize={13} fontWeight={600}>
        The embedding table as points
      </text>
      <rect x={10} y={24} width={MAP} height={MAP} rx={6} fill="currentColor" fillOpacity={0.03} stroke="currentColor" strokeOpacity={0.25} />
      <line x1={mx(0)} x2={mx(0)} y1={24} y2={24 + MAP} stroke="currentColor" strokeOpacity={0.12} />
      <line x1={10} x2={10 + MAP} y1={my(0)} y2={my(0)} stroke="currentColor" strokeOpacity={0.12} />
      {WORDS.map((w, i) => {
        const g = Math.floor(i / 3);
        const dx = mx(E[i][0]) - mx(E0[i][0]);
        const dy = my(E[i][1]) - my(E0[i][1]);
        const l0 = LABELS[0][i];
        const l = LABELS[s][i];
        return (
          <g key={w}>
            <circle cx={mx(E0[i][0])} cy={my(E0[i][1])} r={6} fill={GROUP_COLOR[g]} stroke="currentColor" strokeWidth={1} style={{ transform: `translate(${dx}px, ${dy}px)` }} />
            <text
              x={mx(E0[i][0]) + l0.dx}
              y={my(E0[i][1]) + l0.dy}
              fontSize={13}
              fontWeight={600}
              style={{ transform: `translate(${dx + l.dx - l0.dx}px, ${dy + l.dy - l0.dy}px)` }}
            >
              {w}
            </text>
          </g>
        );
      })}
    </g>
  );
}

const AX = 220;
const ax = (v: number) => r2(104 + ((v + 1) / 2) * (AX - 104));

/** Cosine similarities and the legend, 230 × 300. */
function Panel({ s }: { s: number }) {
  return (
    <g fill="currentColor" fontSize={13}>
      <text x={0} y={14} fontWeight={600}>
        Cosine similarity
      </text>
      <g fontSize={12} opacity={0.65} textAnchor="middle">
        <text x={ax(-1)} y={34}>
          −1
        </text>
        <text x={ax(0)} y={34}>
          0
        </text>
        <text x={ax(1)} y={34}>
          1
        </text>
      </g>
      {PAIRS_SHOWN.map((p, k) => {
        const y = 56 + k * 30;
        const v = COS[s][k];
        return (
          <g key={k}>
            <text x={0} y={y + 4} fontSize={12}>
              {p.a}, {p.b}
            </text>
            <line x1={ax(-1)} x2={ax(1)} y1={y} y2={y} stroke="currentColor" strokeOpacity={0.25} strokeWidth={2} />
            <line x1={ax(0)} x2={ax(0)} y1={y - 6} y2={y + 6} stroke="currentColor" strokeOpacity={0.35} />
            <circle cx={ax(0)} cy={y} r={6} fill={v > 0.5 ? "#34d399" : v < 0 ? PINK : AMBER} stroke="currentColor" strokeWidth={1} style={{ transform: `translate(${ax(v) - ax(0)}px, 0px)` }} />
          </g>
        );
      })}
      <text x={0} y={222} fontWeight={600}>
        Each word predicts
      </text>
      {GROUP_NAME.map((t, g) => (
        <g key={t}>
          <circle cx={6} cy={242 + g * 22 - 4} r={6} fill={GROUP_COLOR[g]} stroke="currentColor" strokeWidth={1} />
          <text x={18} y={242 + g * 22} fontSize={12}>
            {t}, + 1 own word
          </text>
        </g>
      ))}
    </g>
  );
}

/** Word vectors moving into groups while a tiny word2vec-style model trains. */
export function EmbeddingTrainingAnimDiagram() {
  const last = SNAPS[LAST];
  return (
    <AnimatedDiagram
      title="Training pulls words with similar contexts together"
      steps={steps}
      ariaLabel={`Animation: nine words start at random points on a 2D map. A tiny word2vec-style model learns to predict each word's context words: pet, fur and vet for cat, dog and horse; eat, sweet and fresh for apple, banana and cake; drive, road and fuel for car, bus and truck. Over ${last.epoch} passes the points move into three groups, and the cosine similarity of cat and dog rises to ${f2(COS[LAST][0])} while cat and apple ends at ${f2(COS[LAST][3])}.`}
      caption={`A real model learns hundreds of numbers per word from billions of words of text. This one learns 2 numbers per word from ${PAIRS.length} word pairs, computed in your browser.`}
    >
      {(s) => (
        <div>
          <svg viewBox="0 0 540 304" className="mx-auto hidden h-auto w-full max-w-2xl sm:block">
            <Map2D s={s} />
            <g transform="translate(306 6)">
              <Panel s={s} />
            </g>
          </svg>
          <svg viewBox="0 0 290 610" className="mx-auto block h-auto w-full max-w-xs sm:hidden">
            <Map2D s={s} />
            <g transform="translate(26 310)">
              <Panel s={s} />
            </g>
          </svg>
        </div>
      )}
    </AnimatedDiagram>
  );
}
