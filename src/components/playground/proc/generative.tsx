"use client";

import { AMBER, CYAN, Cells, GREEN, PINK, T, VIOLET } from "./kit";
import { ask, define, f2, f3, num, short } from "./types";
import type { Frame } from "./types";

const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
const mean = (a: number[]) => sum(a) / a.length;
const sigmoid = (s: number) => 1 / (1 + Math.exp(-s));
const list = (a: number[], f = f2) => `[${a.map(f).join(" ")}]`;

// ---------- positional encoding ----------
type PosS = { p: number; done: number; angle: number[]; half: boolean };
export const positions = define<PosS>({
  id: "positional-encoding",
  input: "A position",
  output: "One vector for it",
  use: "Added to the token embeddings of a transformer, so that it can tell “dog bites man” from “man bites dog”.",
  remember: ["Attention does not see the order; the position must be part of the input.", "Each pair of numbers is the hand of a clock. The first clock is fast, the last one slow.", "Direct neighbours get similar vectors, and no two positions get the same one."],
  bug: "Adding the positions after the first block, or not at all. The model still trains, but it treats every text as a bag of words.",
  defaults: { p: 3 },
  thumb: 1,
  controls: [{ kind: "range", id: "p", label: "Position p", min: 0, max: 60, step: 1 }],
  tries: [
    { label: "The first position", set: { p: 0 }, look: "All hands point straight up: 0, 1, 0, 1, and so on. Position 0 has a code too, it is not just zeros." },
    { label: "One step further", set: { p: 1 }, look: "The first clock has clearly moved, the second a little, the last two hardly at all." },
    { label: "Far into the text", set: { p: 60 }, look: "The first clock has gone round more than nine times. The third one is only now moving visibly, so far positions stay different." },
  ],
  code: (p) => `import numpy as np

p = ${p.p}      # the position of the token
d = 8      # the vector has 8 numbers: 4 pairs
code = []  #@start
for i in range(0, d, 2):
    angle = p / 10000 ** (i / d)  #@angle
    code += [np.sin(angle), np.cos(angle)]  #@pair
print(np.round(code, 3))  #@out`,
  check: "code",
  run: (p) => {
    const pos = num(p, "p");
    const angle = [0, 2, 4, 6].map((i) => pos / 10000 ** (i / 8));
    const out: number[] = [];
    const frames: Frame<PosS>[] = [{ at: "start", note: `Position **${pos}** gets 8 numbers, in four pairs. Think of each pair as a clock with one hand.`, vars: [["p", pos]], s: { p: pos, done: 0, angle, half: false } }];
    angle.forEach((a, k) => {
      frames.push({
        at: "angle",
        note: `Clock ${k + 1} turns by ${pos} / ${10 ** k} = **${short(a, 3)}** radians.${a > 2 * Math.PI ? ` That is ${(a / 2 / Math.PI).toFixed(1)} full turns.` : ""}`,
        vars: [["i", 2 * k], ["angle", f3(a)]],
        s: { p: pos, done: k, angle, half: true },
        ask: k === 1 && pos ? ask("How fast is the second clock, compared with the first?", "10 times slower", ["the same speed", "2 times slower", "10 times faster"]) : undefined,
      });
      out.push(Math.sin(a), Math.cos(a));
      frames.push({ at: "pair", note: `The hand's position gives two numbers: sin = **${f3(Math.sin(a))}** and cos = **${f3(Math.cos(a))}**.`, vars: [["code", list(out)]], s: { p: pos, done: k + 1, angle, half: false } });
    });
    frames.push({ at: "out", note: "These 8 numbers are added to the token's embedding. The next position gets a slightly different vector.", vars: [["code", list(out)]], s: { p: pos, done: 4, angle, half: false }, ask: ask("What happens to this vector?", "It is added to the token's embedding", ["It replaces the embedding", "It is the output of the model", "It is used as the loss"]) });
    return { frames, result: out };
  },
  View: ({ s }) => (
    <svg viewBox="0 0 650 306" className="h-auto w-full">
      <T x={16} y={24} b>
        Position {s.p}
      </T>
      {s.angle.map((a, k) => {
        const cx = 92 + k * 156;
        const on = k < s.done;
        const now = s.half && k === s.done;
        const show = on || now;
        return (
          <g key={k} opacity={show ? 1 : 0.35}>
            <circle cx={cx} cy={112} r={56} fill={now ? AMBER : VIOLET} fillOpacity={0.1} stroke={now ? AMBER : VIOLET} strokeWidth={now ? 3.5 : 2} />
            <line x1={cx} x2={cx} y1={56} y2={64} stroke="currentColor" strokeWidth={2} />
            {show && (
              <g>
                <line x1={cx} y1={112} x2={cx + Math.sin(a) * 48} y2={112 - Math.cos(a) * 48} stroke={AMBER} strokeWidth={5} strokeLinecap="round" />
                {on && (
                  <g>
                    <line x1={cx} x2={cx + Math.sin(a) * 48} y1={112 - Math.cos(a) * 48} y2={112 - Math.cos(a) * 48} stroke={CYAN} strokeWidth={2} strokeDasharray="4 3" />
                    <line x1={cx} x2={cx} y1={112} y2={112 - Math.cos(a) * 48} stroke={PINK} strokeWidth={2} strokeDasharray="4 3" />
                  </g>
                )}
              </g>
            )}
            <circle cx={cx} cy={112} r={4} fill="currentColor" />
            <T x={cx} y={190} a="middle">
              clock {k + 1}: p / {10 ** k}
            </T>
          </g>
        );
      })}
      {s.angle.flatMap((a, k) =>
        [Math.sin(a), Math.cos(a)].map((v, j) => {
          const x = 24 + k * 156 + j * 68;
          const on = k < s.done;
          return (
            <g key={`${k}${j}`}>
              <rect x={x} y={216} width={64} height={40} rx={7} fill={j ? PINK : CYAN} fillOpacity={on ? 0.1 + Math.abs(v) * 0.45 : 0.03} stroke={j ? PINK : CYAN} strokeOpacity={on ? 1 : 0.3} />
              <T x={x + 32} y={241} a="middle" b>
                {on ? f2(v) : ""}
              </T>
              <T x={x + 32} y={276} a="middle" size={13} o={0.7}>
                {j ? "cos" : "sin"}
              </T>
            </g>
          );
        }),
      )}
      <T x={24} y={300} size={13} o={0.7}>
        the vector of this position: 8 numbers
      </T>
    </svg>
  ),
});

// ---------- patches ----------
const PICS: Record<string, { label: string; g: number[][] }> = {
  corner: { label: "a corner", g: [[9, 9, 9, 9, 9, 9], [9, 9, 9, 9, 9, 9], [9, 9, 0, 0, 0, 0], [9, 9, 0, 0, 0, 0], [9, 9, 0, 0, 0, 0], [9, 9, 0, 0, 0, 0]] },
  bars: { label: "two bars", g: [[8, 8, 8, 8, 8, 8], [1, 1, 1, 1, 1, 1], [1, 1, 1, 1, 1, 1], [8, 8, 8, 8, 8, 8], [1, 1, 1, 1, 1, 1], [1, 1, 1, 1, 1, 1]] },
};
type PatS = { g: number[][]; p: number; at: number; rows: number[][]; tokens: (number[] | null)[]; flat: boolean };
export const patches = define<PatS>({
  id: "patch-embedding",
  input: "A picture",
  output: "One token per patch",
  use: "The first step of every vision transformer: ViT, CLIP's image encoder, Segment Anything and DETR's successors.",
  remember: ["Patches do not overlap, and all of them use the same matrix E.", "Side H and patch P give (H / P)² tokens.", "It is the same as a convolution with a P × P kernel and stride P."],
  bug: "A reshape without swapping the axes. The shapes are right, but every “patch” then holds pixels from a whole row of the picture.",
  defaults: { pic: "corner", p: 2 },
  thumb: 0.45,
  controls: [
    { kind: "choice", id: "pic", label: "Picture", options: Object.entries(PICS).map(([k, v]) => [k, v.label]) },
    { kind: "choice", id: "p", label: "Patch side P", options: [[2, "2"], [3, "3"]] },
  ],
  tries: [
    { label: "Nine small patches", set: { pic: "corner", p: 2 }, look: "A 6 × 6 picture with P = 2 gives 9 tokens. The bright patches get 36 as their first number, the dark ones 0." },
    { label: "Four large patches", set: { pic: "corner", p: 3 }, look: "With P = 3 there are only 4 tokens of 9 pixels each. Fewer tokens, but each one has to describe more." },
    { label: "An edge inside a patch", set: { pic: "bars", p: 2 }, look: "The second number, top minus bottom, is 14 where a bright row lies over a dark one. A learned matrix can find such patterns by itself." },
  ],
  code: (p) => {
    const P = Number(p.p);
    const top = Math.ceil(P / 2);
    return `import numpy as np

image = np.array([
${PICS[p.pic].g.map((r) => `    [${r.join(", ")}],`).join("\n")}
])
P = ${P}
# an example matrix: brightness, and top minus bottom
row_sign = np.array([${Array.from({ length: P }, (_, i) => (P === 3 && i === 1 ? 0 : i < top ? 1 : -1)).join(", ")}])
E = np.stack([np.ones(P * P), np.repeat(row_sign, P)], axis=1)
tokens = []  #@start
for r in range(0, 6, P):
    for c in range(0, 6, P):
        x = image[r:r + P, c:c + P].ravel()  #@cut
        tokens.append(x @ E)  #@embed
tokens = np.array(tokens)
print(tokens.shape)
print(tokens)  #@out`;
  },
  check: "tokens.ravel()",
  run: (p) => {
    const P = num(p, "p");
    const g = PICS[p.pic].g;
    const per = 6 / P;
    const sign = Array.from({ length: P }, (_, i) => (P === 3 && i === 1 ? 0 : i < Math.ceil(P / 2) ? 1 : -1));
    const rows = Array.from({ length: per * per }, (_, k) => {
      const [r, c] = [Math.floor(k / per) * P, (k % per) * P];
      return Array.from({ length: P * P }, (_, i) => g[r + Math.floor(i / P)][c + (i % P)]);
    });
    const tok = rows.map((x) => [sum(x), sum(x.map((v, i) => v * sign[Math.floor(i / P)]))]);
    const none = rows.map(() => null as number[] | null);
    const st = (at: number, n: number, flat: boolean): PatS => ({ g, p: P, at, rows, tokens: none.map((_, i) => (i < n ? tok[i] : null)), flat });
    const frames: Frame<PatS>[] = [{ at: "start", note: `The picture has 6 × 6 pixels. With patches of ${P} × ${P}, it gives (6 / ${P})² tokens.`, vars: [["P", P]], s: st(-1, 0, false), ask: ask("How many tokens will there be?", String(per * per), ["2", "4", "6", "9", "36"].filter((v) => v !== String(per * per)).slice(0, 3)) }];
    rows.forEach((x, k) => {
      frames.push({ at: "cut", note: `Patch ${k + 1}: take its ${P * P} pixels and write them in one row.`, vars: [["r, c", `${Math.floor(k / per) * P}, ${(k % per) * P}`], ["x", `[${x.join(" ")}]`]], s: st(k, k, true) });
      frames.push({ at: "embed", note: `Multiply by the matrix E: the token is **(${tok[k].join(", ")})**. The first number is the brightness, the second top minus bottom.`, vars: [["token", `[${tok[k].join(" ")}]`]], s: st(k, k + 1, true) });
    });
    frames.push({ at: "out", note: `${per * per} rows of 2 numbers. A real model uses hundreds of numbers per token and learns E. Then it adds the positions.`, vars: [["shape", `(${per * per}, 2)`]], s: st(-1, rows.length, false) });
    return { frames, result: tok.flat() };
  },
  View: ({ s }) => {
    const c = 38;
    const per = 6 / s.p;
    const [r0, c0] = s.at >= 0 ? [Math.floor(s.at / per) * s.p, (s.at % per) * s.p] : [-9, -9];
    const x = s.at >= 0 ? s.rows[s.at] : null;
    return (
      <svg viewBox="0 0 650 306" className="h-auto w-full">
        <T x={16} y={24} b>
          Picture 6 × 6
        </T>
        <Cells g={s.g} x={16} y={38} c={c} fmt={(v) => String(v)} cell={(r, q) => ({ fill: VIOLET, k: 0.05 + s.g[r][q] / 16, ring: r >= r0 && r < r0 + s.p && q >= c0 && q < c0 + s.p ? AMBER : undefined })} />
        {Array.from({ length: per - 1 }, (_, i) => (
          <g key={i} stroke="currentColor" strokeWidth={2.5} strokeOpacity={0.7}>
            <line x1={15 + (i + 1) * s.p * c} x2={15 + (i + 1) * s.p * c} y1={36} y2={38 + 6 * c} />
            <line y1={37 + (i + 1) * s.p * c} y2={37 + (i + 1) * s.p * c} x1={14} x2={16 + 6 * c} />
          </g>
        ))}
        <T x={280} y={24} b>
          One row of pixels
        </T>
        {x && s.flat ? (
          <Cells g={[x]} x={280} y={38} c={s.p === 2 ? 38 : 38} fmt={(v) => String(v)} cell={() => ({ fill: AMBER, k: 0.3 })} />
        ) : (
          <T x={280} y={62} o={0.6}>
            {s.at < 0 && s.tokens[0] ? "all patches are done" : "no patch yet"}
          </T>
        )}
        <T x={280} y={108} b>
          Tokens: brightness, top − bottom
        </T>
        {s.tokens.map((t, i) => {
          const px = 280 + (i % 3) * 122;
          const py = 120 + Math.floor(i / 3) * 56;
          const on = i === s.at && t;
          return (
            <g key={i}>
              <rect x={px} y={py} width={114} height={46} rx={8} fill={t ? GREEN : "currentColor"} fillOpacity={t ? 0.18 : 0.03} stroke={on ? AMBER : t ? GREEN : "currentColor"} strokeOpacity={t ? 1 : 0.25} strokeWidth={on ? 3.5 : 1.5} />
              <T x={px + 8} y={py + 17} size={13} o={0.7}>
                patch {i + 1}
              </T>
              <T x={px + 57} y={py + 37} a="middle" b>
                {t ? `(${t.join(", ")})` : ""}
              </T>
            </g>
          );
        })}
      </svg>
    );
  },
});

// ---------- one training step of a GAN ----------
const REAL = [3, 4, 5];
const NOISE = [-1, 0, 1];
type GanS = { fake: number[]; w: [number, number]; round: number; dr?: number[]; df?: number[]; phase: "start" | "d" | "g"; moved?: number[] };
export const ganStep = define<GanS>({
  id: "gan-step",
  input: "Real data and noise",
  output: "Two better networks",
  use: "The training loop of every GAN: super-resolution, image translation, fast speech synthesis. The two halves never mix.",
  remember: ["Step 1: the judge learns that real is 1 and fake is 0. The generator is frozen.", "Step 2: the generator learns to get a 1. The judge is frozen.", "The generator never sees real data, only the slope that the judge gives it."],
  bug: "Forgetting detach() in step 1. The judge's loss then also trains the generator, and teaches it to be recognised.",
  defaults: { rounds: 1, rd: 0.2, rg: 1 },
  thumb: 1,
  controls: [
    { kind: "choice", id: "rounds", label: "Rounds", options: [[1, "1"], [2, "2"], [3, "3"]] },
    { kind: "choice", id: "rd", label: "Judge's rate", options: [[0.05, "0.05"], [0.2, "0.2"], [1, "1"]] },
    { kind: "choice", id: "rg", label: "Generator's rate", options: [[0.2, "0.2"], [1, "1"], [4, "4"]] },
  ],
  tries: [
    { label: "One full round", set: { rounds: 1, rd: 0.2, rg: 1 }, look: "The judge learns that larger numbers look real. Then all fakes move to the right, towards the real data they have never seen." },
    { label: "Three rounds", set: { rounds: 3, rd: 0.2, rg: 1 }, look: "Each round moves the fakes further to the right, and the judge has to adjust." },
    { label: "Both in a hurry", set: { rounds: 3, rd: 1, rg: 4 }, look: "After one round the fakes hit 4 by luck. Then they jump to −4 and to 20. With steps this large, the two networks chase each other and the game explodes." },
  ],
  code: (p) => `import numpy as np

sigmoid = lambda s: 1 / (1 + np.exp(-s))
real = np.array([3.0, 4.0, 5.0])
z = np.array([-1.0, 0.0, 1.0])   # the noise, kept fixed here
a, b = 1.0, 0.0                  # generator: x = a * z + b
w0, w1 = 0.0, 0.0                # judge: D(x) = sigmoid(w0 + w1 * x)
history = []
for round in range(${p.rounds}):
    x = a * z + b  #@fake
    # step 1: the judge learns
    d_real = sigmoid(w0 + w1 * real)
    d_fake = sigmoid(w0 + w1 * x)  #@judge
    loss_d = -np.log(d_real).mean() - np.log(1 - d_fake).mean()
    g0 = (d_real - 1).mean() + d_fake.mean()
    g1 = ((d_real - 1) * real).mean() + (d_fake * x).mean()
    w0, w1 = w0 - ${p.rd} * g0, w1 - ${p.rd} * g1  #@stepd
    # step 2: the generator learns, through the new judge
    d_fake = sigmoid(w0 + w1 * x)
    loss_g = -np.log(d_fake).mean()  #@lossg
    dx = (d_fake - 1) * w1
    a, b = a - ${p.rg} * (dx * z).mean(), b - ${p.rg} * dx.mean()  #@stepg
    history += [loss_d, loss_g, w0, w1, a, b]
print("fakes:", np.round(a * z + b, 2))  #@out`,
  check: "history",
  run: (p) => {
    let [a, b, w0, w1] = [1, 0, 0, 0];
    const [rd, rg] = [num(p, "rd"), num(p, "rg")];
    const out: number[] = [];
    const frames: Frame<GanS>[] = [];
    const D = (x: number) => sigmoid(w0 + w1 * x);
    for (let k = 0; k < num(p, "rounds"); k++) {
      const x = NOISE.map((z) => a * z + b);
      const st = (o: Partial<GanS>): GanS => ({ fake: x, w: [w0, w1], round: k + 1, phase: "start", ...o });
      frames.push({ at: "fake", note: `Round ${k + 1}. The generator turns the noise −1, 0, 1 into **${x.map((v) => short(v)).join(", ")}**. The real numbers are 3, 4 and 5.`, vars: [["a, b", `${f2(a)}, ${f2(b)}`], ["x", list(x)]], s: st({}) });
      const dr = REAL.map(D);
      const df = x.map(D);
      const ld = -mean(dr.map(Math.log)) - mean(df.map((v) => Math.log(1 - v)));
      frames.push({ at: "judge", note: k ? `The judge gives the real ones ${f2(mean(dr))} on average and the fakes ${f2(mean(df))}.` : "The judge has learned nothing yet: it says **0.50** to everything.", vars: [["d_real", list(dr)], ["d_fake", list(df)]], s: st({ phase: "d", dr, df }) });
      const g0 = mean(dr.map((v) => v - 1)) + mean(df);
      const g1 = mean(dr.map((v, i) => (v - 1) * REAL[i])) + mean(df.map((v, i) => v * x[i]));
      w0 -= rd * g0;
      w1 -= rd * g1;
      frames.push({
        at: "stepd",
        note: `**The judge learns.** Its loss was ${f3(ld)}. Now it gives the real ones ${f2(mean(REAL.map(D)))} and the fakes ${f2(mean(x.map(D)))}. The generator did not change.`,
        vars: [["loss_d", f3(ld)], ["w0, w1", `${f2(w0)}, ${f2(w1)}`]],
        s: st({ phase: "d", dr: REAL.map(D), df: x.map(D) }),
        ask: k === 0 ? ask("Which weights change in this step?", "Only the judge's", ["Only the generator's", "Both", "None"]) : undefined,
      });
      const d2 = x.map(D);
      const lg = -mean(d2.map(Math.log));
      frames.push({ at: "lossg", note: `The generator wants a 1 for its fakes. The new judge gives ${list(d2)}, so its loss is **${f3(lg)}**.`, vars: [["loss_g", f3(lg)]], s: st({ phase: "g", df: d2 }) });
      const dx = d2.map((v) => (v - 1) * w1);
      a -= rg * mean(dx.map((v, i) => v * NOISE[i]));
      b -= rg * mean(dx);
      const y = NOISE.map((z) => a * z + b);
      const way = mean(y) > mean(x) + 1e-9 ? "to the right" : mean(y) < mean(x) - 1e-9 ? "to the left" : "nowhere";
      frames.push({
        at: "stepg",
        note: `**The generator learns.** It moves its numbers to where the judge says “real”: the middle goes from ${f2(mean(x))} to **${f2(mean(y))}**.`,
        vars: [["dx", list(dx)], ["a, b", `${f2(a)}, ${f2(b)}`]],
        s: { fake: x, moved: y, w: [w0, w1], round: k + 1, phase: "g", df: y.map(D) },
        ask: ask("Where will the fakes move?", way, ["to the right", "to the left", "nowhere"]),
      });
      out.push(ld, lg, w0, w1, a, b);
    }
    const x = NOISE.map((z) => a * z + b);
    frames.push({ at: "out", note: `The fakes are now ${x.map((v) => short(v)).join(", ")}. ${Math.abs(mean(x) - 4) > 6 ? "The game is out of control." : mean(x) > 5.5 ? "They have overshot the real data." : mean(x) < 3 ? "They are on their way to 3, 4 and 5." : "They are close to 3, 4 and 5."}`, vars: [["fakes", list(x)]], s: { fake: x, w: [w0, w1], round: num(p, "rounds"), phase: "start" } });
    return { frames, result: out };
  },
  View: ({ s }) => {
    const X = (v: number) => 40 + ((Math.max(-2, Math.min(12, v)) + 2) / 14) * 580;
    const Y = (d: number) => 214 - d * 136;
    const curve = Array.from({ length: 60 }, (_, i) => -2 + (i * 14) / 59).map((x) => `${X(x)},${Y(sigmoid(s.w[0] + s.w[1] * x))}`);
    const dots = s.moved ?? s.fake;
    return (
      <svg viewBox="0 0 650 306" className="h-auto w-full">
        <T x={16} y={24} b>
          Round {s.round}
          {s.phase === "d" ? ", step 1: the judge learns" : s.phase === "g" ? ", step 2: the generator learns" : ""}
        </T>
        {[0, 0.5, 1].map((v) => (
          <g key={v}>
            <line x1={40} x2={620} y1={Y(v)} y2={Y(v)} stroke="currentColor" strokeOpacity={v ? 0.15 : 0.5} />
            <T x={34} y={Y(v) + 5} a="end" size={13} o={0.75}>
              {v}
            </T>
          </g>
        ))}
        <polyline points={curve.join(" ")} fill="none" stroke={s.phase === "d" ? CYAN : "currentColor"} strokeWidth={s.phase === "d" ? 4.5 : 2.5} strokeOpacity={s.phase === "d" ? 1 : 0.55} />
        <T x={620} y={62} a="end" size={13} o={0.8}>
          the line: how real the judge finds each number
        </T>
        {[0, 2, 4, 6, 8, 10].map((v) => (
          <T key={v} x={X(v)} y={234} a="middle" size={13} o={0.7}>
            {v}
          </T>
        ))}
        {REAL.map((v, i) => (
          <g key={v}>
            {s.dr && <line x1={X(v)} x2={X(v)} y1={214} y2={Y(s.dr[i])} stroke={CYAN} strokeWidth={2} strokeDasharray="4 3" />}
            <circle cx={X(v)} cy={214} r={9} fill={CYAN} stroke="currentColor" strokeWidth={1.5} />
          </g>
        ))}
        {dots.map((v, i) => (
          <g key={i}>
            {s.df && <line x1={X(v)} x2={X(v)} y1={214} y2={Y(s.df[i])} stroke={AMBER} strokeWidth={2} strokeDasharray="4 3" />}
            {s.moved && Math.abs(X(v) - X(s.fake[i])) > 6 && <path d={`M${X(s.fake[i])} ${250 + i * 9} H${X(v) - Math.sign(v - s.fake[i]) * 4} m${-7 * Math.sign(v - s.fake[i])} -4 l${7 * Math.sign(v - s.fake[i])} 4 l${-7 * Math.sign(v - s.fake[i])} 4`} fill="none" stroke={AMBER} strokeWidth={2.5} />}
            <rect x={X(v) - 8} y={206} width={16} height={16} rx={3} fill={AMBER} stroke="currentColor" strokeWidth={1.5} />
          </g>
        ))}
        <circle cx={48} cy={292} r={7} fill={CYAN} />
        <T x={62} y={297} size={13}>
          real
        </T>
        <rect x={112} y={285} width={14} height={14} rx={3} fill={AMBER} />
        <T x={132} y={297} size={13}>
          fake
        </T>
      </svg>
    );
  },
});

// ---------- adding and removing noise ----------
const CLEAN = [0.8, -0.4, 0.1, -1, 0.6];
const EPS = [-1, 0.5, 1.2, 0.3, -0.7];
type NoiS = { stage: 0 | 1 | 2 | 3 | 4; xt: number[]; guess: number[]; back: number[]; keep: number; noise: number };
export const noising = define<NoiS>({
  id: "diffusion-step",
  input: "A picture and noise",
  output: "A loss, and a cleaner picture",
  use: "The training of diffusion models such as Stable Diffusion. The same formula, solved for the picture, is used to generate.",
  remember: ["Noisy picture = √kept · picture + √(1 − kept) · noise. Any amount of noise in one step.", "The network guesses the noise, and the right answer is known: you added it yourself.", "With much noise, a small mistake in the guess becomes a large mistake in the picture."],
  bug: "Forgetting to tell the network how noisy the picture is. The time step t must be an input.",
  defaults: { kept: 0.25, off: 0.1 },
  thumb: 1,
  controls: [
    { kind: "choice", id: "kept", label: "Share of the picture kept", options: [[0.9, "0.9"], [0.5, "0.5"], [0.25, "0.25"], [0.02, "0.02"]] },
    { kind: "choice", id: "off", label: "The network's guess", options: [[0, "perfect"], [0.1, "0.1 too high"], [0.4, "0.4 too high"]] },
  ],
  tries: [
    { label: "The lesson's pixel", set: { kept: 0.25, off: 0.1 }, look: "The first pixel is the one from the lesson: 0.8 becomes −0.466, and with the guess −0.9 it comes back as 0.627." },
    { label: "A perfect guess", set: { kept: 0.02, off: 0 }, look: "Even with only 2 % of the picture left, the right noise gives back every pixel exactly." },
    { label: "Almost only noise", set: { kept: 0.02, off: 0.1 }, look: "The same small mistake of 0.1 now moves every pixel by 0.7. That is why a model needs many small steps." },
  ],
  code: (p) => `import numpy as np

x0 = np.array([0.8, -0.4, 0.1, -1.0, 0.6])     # five clean pixels  #@start
eps = np.array([-1.0, 0.5, 1.2, 0.3, -0.7])    # the noise
kept = ${p.kept}
xt = np.sqrt(kept) * x0 + np.sqrt(1 - kept) * eps  #@mix
guess = eps + ${p.off}   # what the network says, here an example  #@guess
loss = np.mean((guess - eps) ** 2)  #@loss
back = (xt - np.sqrt(1 - kept) * guess) / np.sqrt(kept)  #@back
print(np.round(back, 3))`,
  check: "np.concatenate([xt, [loss], back])",
  run: (p) => {
    const kept = num(p, "kept");
    const off = num(p, "off");
    const [k, n] = [Math.sqrt(kept), Math.sqrt(1 - kept)];
    const xt = CLEAN.map((v, i) => k * v + n * EPS[i]);
    const guess = EPS.map((v) => v + off);
    const back = xt.map((v, i) => (v - n * guess[i]) / k);
    const loss = mean(guess.map((v, i) => (v - EPS[i]) ** 2));
    const st = (stage: NoiS["stage"]): NoiS => ({ stage, xt, guess, back, keep: k, noise: n });
    const miss = Math.abs(back[0] - CLEAN[0]);
    const frames: Frame<NoiS>[] = [
      { at: "start", note: "Five pixels of a clean picture, with values from −1 to 1, and five random numbers: the **noise**.", vars: [["x0", list(CLEAN)], ["eps", list(EPS)]], s: st(0) },
      { at: "mix", note: `Mix them: ${f3(k)} parts picture and ${f3(n)} parts noise. The first pixel becomes ${f3(k)} · 0.8 + ${f3(n)} · (−1) = **${f3(xt[0])}**.`, vars: [["xt", list(xt)]], s: st(1), ask: ask("What does the network get to see?", "Only the mixture, and how noisy it is", ["The clean picture", "The noise alone", "Both parts separately"]) },
      { at: "guess", note: off ? `The network looks at the mixture and guesses the noise. Here every guess is ${off} too high.` : "The network looks at the mixture and guesses the noise. Here the guess is perfect.", vars: [["guess", list(guess)]], s: st(2) },
      { at: "loss", note: `The loss is the mean squared difference between guess and noise: **${f3(loss)}**. This is all that training needs.`, vars: [["loss", f3(loss)]], s: st(3), ask: ask("What is the right answer that the guess is compared with?", "The noise that was added", ["The label of the picture", "The next picture", "A judge's opinion"]) },
      { at: "back", note: off ? `Take the guessed noise away and rescale. The first pixel comes back as **${f3(back[0])}** instead of 0.8, off by ${f2(miss)}.` : "Take the noise away and rescale: every pixel comes back exactly.", vars: [["back", list(back)]], s: st(4) },
    ];
    return { frames, result: [...xt, loss, ...back] };
  },
  View: ({ s }) => {
    const rows: { t: string; v: number[]; color: string; from: number }[] = [
      { t: "clean picture", v: CLEAN, color: CYAN, from: 0 },
      { t: "noise", v: EPS, color: PINK, from: 0 },
      { t: "mixture", v: s.xt, color: VIOLET, from: 1 },
      { t: "guessed noise", v: s.guess, color: AMBER, from: 2 },
      { t: "picture, taken back", v: s.back, color: GREEN, from: 4 },
    ];
    return (
      <svg viewBox="0 0 650 306" className="h-auto w-full">
        {rows.map((r, i) => {
          const y = 10 + i * 57;
          const on = s.stage >= r.from;
          const hot = (s.stage === r.from && r.from > 0) || (s.stage === 3 && (i === 1 || i === 3));
          return (
            <g key={r.t} opacity={on ? 1 : 0.25}>
              <T x={166} y={y + 29} a="end" b={hot}>
                {r.t}
              </T>
              {r.v.map((v, j) => {
                const grey = Math.round(Math.max(0, Math.min(1, (v + 1.6) / 3.2)) * 255);
                return (
                  <g key={j}>
                    <rect x={182 + j * 84} y={y} width={78} height={46} rx={7} fill={r.color} fillOpacity={on ? 0.14 : 0.03} stroke={hot ? AMBER : r.color} strokeWidth={hot ? 3 : 1.5} />
                    {on && (
                      <g>
                        <rect x={188 + j * 84} y={y + 9} width={22} height={28} rx={3} fill={`rgb(${grey},${grey},${grey})`} stroke="currentColor" strokeOpacity={0.4} />
                        <T x={214 + j * 84} y={y + 28} size={13} b>
                          {f2(v)}
                        </T>
                      </g>
                    )}
                  </g>
                );
              })}
            </g>
          );
        })}
        <T x={182} y={300} size={13} o={0.7}>
          five pixels; the small squares show their brightness
        </T>
      </svg>
    );
  },
});
