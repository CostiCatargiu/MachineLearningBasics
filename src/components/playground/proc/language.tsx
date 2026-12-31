"use client";

import { AMBER, CYAN, Cells, GREEN, PINK, T, VIOLET } from "./kit";
import { ask, define, f2, f3, num, short } from "./types";
import type { Frame } from "./types";

const HUES = [VIOLET, CYAN, PINK, AMBER, GREEN];
const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);

// ---------- byte-pair encoding ----------
const CORPORA: Record<string, { label: string; words: string[]; fresh: string }> = {
  hug: { label: "hug hugs bug bugs", words: ["hug", "hug", "hugs", "bug", "bugs"], fresh: "mugs" },
  low: { label: "low lower newest", words: ["low", "low", "lower", "newest", "newest", "widest"], fresh: "lowest" },
  learn: { label: "learn learning", words: ["learn", "learns", "learning", "earning", "ear"], fresh: "learner" },
};
type BpeS = { words: string[][]; pair?: [string, string]; counts: [string, number][]; merges: [string, string, number][]; fresh?: string[]; last?: string };

const join = (tokens: string[], a: string, b: string) => {
  const out: string[] = [];
  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i] === a && tokens[i + 1] === b) {
      out.push(a + b);
      i++;
    } else out.push(tokens[i]);
  }
  return out;
};

/** Words as rows of token chips. */
function Chips({ tokens, x, y, mark }: { tokens: string[]; x: number; y: number; mark?: string }) {
  const width = (t: string) => 14 + t.length * 9.5;
  return (
    <g>
      {tokens.map((t, i) => {
        const w = width(t);
        const px = x + sum(tokens.slice(0, i).map(width)) + i * 4;
        const on = t === mark;
        return (
          <g key={i}>
            <rect x={px} y={y} width={w} height={27} rx={6} fill={on ? AMBER : t.length > 1 ? VIOLET : "currentColor"} fillOpacity={on ? 0.45 : t.length > 1 ? 0.28 : 0.07} stroke={on ? AMBER : "currentColor"} strokeOpacity={on ? 1 : 0.25} strokeWidth={on ? 2.5 : 1} />
            <text x={px + w / 2} y={y + 18.5} textAnchor="middle" fontSize={15} fontFamily="var(--font-geist-mono), monospace" fill="currentColor">
              {t}
            </text>
          </g>
        );
      })}
    </g>
  );
}

export const bpe = define<BpeS>({
  id: "bpe",
  input: "A training text",
  output: "A list of merges",
  use: "The first step of every language model: the tokenizer of GPT models was built this way, with tens of thousands of merges.",
  remember: ["Start from single characters and keep merging the most frequent pair of neighbours.", "New text is cut by the same merges in the same order.", "No word is ever unknown: at worst it falls apart into characters."],
  bug: "Using the tokenizer of one model with another model. The ids then point to different pieces, and the output is nonsense without any error.",
  defaults: { text: "hug", n: 3 },
  thumb: 0.7,
  controls: [
    { kind: "choice", id: "text", label: "Training text", options: Object.entries(CORPORA).map(([k, c]) => [k, c.label]) },
    { kind: "range", id: "n", label: "Number of merges", min: 1, max: 5, step: 1 },
  ],
  tries: [
    { label: "One merge only", set: { text: "hug", n: 1 }, look: "u and g stand side by side 5 times, more than any other pair, so “ug” becomes the first new token." },
    { label: "A word it never saw", set: { text: "hug", n: 3 }, look: "“mugs” was not in the text. It is cut into m, ug and s: one familiar piece between single letters." },
    { label: "A useful ending", set: { text: "low", n: 5 }, look: "“est” becomes one token, because it ends three words of the text. The new word “lowest” needs only two pieces: low and est." },
  ],
  code: (p) => `from collections import Counter

words = [list(w) for w in "${CORPORA[p.text].words.join(" ")}".split()]  #@start
merges, best = [], []

def merge(word, a, b):
    out, i = [], 0
    while i < len(word):
        pair = word[i] == a and word[i + 1:i + 2] == [b]
        out.append(a + b if pair else word[i])
        i += 2 if pair else 1
    return out

for step in range(${p.n}):
    pairs = Counter(p for w in words for p in zip(w, w[1:]))  #@count
    if not pairs:
        break
    (a, b), n = max(pairs.items(), key=lambda x: x[1])  #@best
    words = [merge(w, a, b) for w in words]  #@merge
    merges.append((a, b)); best.append(n)

new = list("${CORPORA[p.text].fresh}")
for a, b in merges:  #@apply
    new = merge(new, a, b)
print(merges)
print(new)  #@out`,
  check: "best + [len(t) for t in new] + [len(w) for w in words]",
  run: (p) => {
    const c = CORPORA[p.text];
    let words = c.words.map((w) => w.split(""));
    const merges: [string, string, number][] = [];
    const frames: Frame<BpeS>[] = [{ at: "start", note: `Every word starts as single characters: **${sum(words.map((w) => w.length))} tokens** for ${words.length} words.`, vars: [["tokens", sum(words.map((w) => w.length))]], s: { words, counts: [], merges: [] } }];
    for (let k = 0; k < num(p, "n"); k++) {
      const m = new Map<string, number>();
      for (const w of words) for (let i = 0; i + 1 < w.length; i++) m.set(`${w[i]} ${w[i + 1]}`, (m.get(`${w[i]} ${w[i + 1]}`) ?? 0) + 1);
      if (!m.size) break;
      const all = [...m];
      const top = Math.max(...m.values());
      const [key, n] = all.find(([, v]) => v === top)!;
      const [a, b] = key.split(" ") as [string, string];
      const counts = [...all].sort((x, y) => y[1] - x[1]).slice(0, 7);
      const tie = all.filter(([, v]) => v === top).length > 1;
      frames.push({ at: "count", note: `Count all neighbours inside the words. ${all.length} different pairs occur.`, vars: [["pairs", all.length]], s: { words, counts, merges: [...merges] } });
      const wrong = counts.filter(([q, v]) => q !== key && v < top).map(([q]) => q.replace(" ", " + "));
      frames.push({ at: "best", note: `**${a} + ${b}** is the most frequent pair: ${n} time${n === 1 ? "" : "s"}.${tie ? " Others occur as often; the first one found wins." : ""}`, vars: [["a, b", `"${a}", "${b}"`], ["n", n]], s: { words, counts, pair: [a, b], merges: [...merges] }, ask: wrong.length ? ask("Which pair is merged next?", `${a} + ${b}`, wrong, k) : undefined });
      words = words.map((w) => join(w, a, b));
      merges.push([a, b, n]);
      frames.push({ at: "merge", note: `Glue them together everywhere: **${a + b}** is now one token. The text needs ${sum(words.map((w) => w.length))} tokens.`, vars: [["tokens", sum(words.map((w) => w.length))]], s: { words, counts: [], merges: [...merges], last: a + b } });
    }
    let fresh = c.fresh.split("");
    frames.push({ at: "apply", note: `Now a new word, **${c.fresh}**. It was not in the text, so it also starts as characters.`, vars: [["new", fresh.join(" ")]], s: { words, counts: [], merges: [...merges], fresh } });
    for (const [a, b] of merges) fresh = join(fresh, a, b);
    const right = fresh.join(" · ");
    frames.push({ at: "out", note: `Apply the ${merges.length} merge${merges.length === 1 ? "" : "s"} in the order they were learned: **${right}**.`, vars: [["new", fresh.join(" ")]], s: { words, counts: [], merges: [...merges], fresh }, ask: ask(`How is “${c.fresh}” cut?`, right, [c.fresh, c.fresh.split("").join(" · "), `${c.fresh.slice(0, 2)} · ${c.fresh.slice(2)}`, `${c.fresh.slice(0, 1)} · ${c.fresh.slice(1)}`]) });
    return { frames, result: [...merges.map((m) => m[2]), ...[...fresh].map((t) => t.length), ...words.map((w) => w.length)] };
  },
  View: ({ s }) => (
    <svg viewBox="0 0 650 306" className="h-auto w-full">
      <T x={14} y={20} b size={13.5} o={0.8}>
        The training text
      </T>
      {s.words.map((w, i) => (
        <Chips key={i} tokens={w} x={14} y={30 + i * 33} mark={s.last} />
      ))}
      {s.counts.length > 0 && (
        <g>
          <T x={252} y={20} b size={13.5} o={0.8}>
            Pairs, most frequent first
          </T>
          {s.counts.map(([k, n], i) => {
            const on = s.pair && k === s.pair.join(" ");
            return (
              <g key={k} opacity={s.pair && !on ? 0.45 : 1}>
                <T x={252} y={47 + i * 27} b={!!on}>
                  {k.replace(" ", " + ")}
                </T>
                <rect x={330} y={34 + i * 27} width={n * 20} height={17} rx={4} fill={on ? AMBER : CYAN} fillOpacity={on ? 0.8 : 0.45} />
                <T x={336 + n * 20} y={47 + i * 27}>
                  {n}
                </T>
              </g>
            );
          })}
        </g>
      )}
      <T x={470} y={20} b size={13.5} o={0.8}>
        Learned merges
      </T>
      {s.merges.length === 0 && (
        <T x={470} y={47} o={0.6}>
          none yet
        </T>
      )}
      {s.merges.map(([a, b], i) => (
        <g key={i}>
          <T x={470} y={48 + i * 33} o={0.6}>
            {i + 1}.
          </T>
          <Chips tokens={[a, b]} x={490} y={30 + i * 33} />
          <T x={500 + (a.length + b.length) * 9.5 + 28} y={48 + i * 33}>
            → {a + b}
          </T>
        </g>
      ))}
      {s.fresh && (
        <g>
          <rect x={14} y={240} width={622} height={56} rx={10} fill={GREEN} fillOpacity={0.1} stroke={GREEN} strokeOpacity={0.6} />
          <T x={28} y={273} b>
            New word:
          </T>
          <Chips tokens={s.fresh} x={112} y={254} />
          <T x={470} y={273}>
            {s.fresh.length} token{s.fresh.length === 1 ? "" : "s"}
          </T>
        </g>
      )}
    </svg>
  ),
});

// ---------- vector search ----------
const DOCS: { t: string; v: number[] }[] = [
  { t: "Low-cost airfare this week", v: [0.5, 0.45, 0.1] },
  { t: "Two pizzas for the price of one", v: [0.5, 0.05, 0.5] },
  { t: "What to eat on a long flight", v: [0.1, 0.6, 0.6] },
  { t: "A 40-page guide to every airline", v: [0.6, 1.8, 0.9] },
  { t: "A recipe for tomato soup", v: [0.1, 0.0, 0.9] },
];
const QUERIES: Record<string, { t: string; v: number[] }> = {
  cheap: { t: "cheap flights", v: [0.5, 0.5, 0.05] },
  meal: { t: "airline meals", v: [0.05, 0.5, 0.45] },
  dinner: { t: "a cheap dinner", v: [0.5, 0.0, 0.5] },
};
type VsS = { q: number[]; qt: string; rows: { score: number | null }[]; i: number; top: number[]; cos: boolean; done?: boolean };
export const search = define<VsS>({
  id: "vector-search",
  input: "A question and stored texts",
  output: "The k closest texts",
  use: "Search by meaning, and the R of RAG: a chat assistant looks up passages this way and puts them into its context before it answers.",
  remember: ["Texts with similar meaning have vectors that point the same way.", "Cosine similarity divides by both lengths, so a long vector gets no advantage.", "Store the vectors once; for each question only the question is embedded."],
  bug: "Embedding the documents with one model and the question with another. The two sets of vectors have nothing in common.",
  defaults: { q: "cheap", measure: "cosine", k: 2 },
  thumb: 1,
  controls: [
    { kind: "choice", id: "q", label: "Question", options: Object.entries(QUERIES).map(([k, q]) => [k, q.t]) },
    { kind: "choice", id: "measure", label: "Measure", options: [["cosine", "cosine"], ["dot", "dot product"]] },
    { kind: "choice", id: "k", label: "Keep k", options: [[1, "1"], [2, "2"], [3, "3"]] },
  ],
  tries: [
    { label: "No word in common", set: { q: "cheap", measure: "cosine", k: 1 }, look: "“Low-cost airfare” shares no word with “cheap flights”, yet it wins with a similarity of almost 1: the two vectors point the same way." },
    { label: "The long guide wins unfairly", set: { q: "cheap", measure: "dot", k: 1 }, look: "With the plain dot product the 40-page guide comes first, only because its vector is long. Cosine removes that advantage." },
    { label: "Passages for a chatbot", set: { q: "meal", measure: "cosine", k: 2 }, look: "The two best texts would be copied into the prompt, and the model answers from them. That is retrieval-augmented generation." },
  ],
  code: (p) => `import numpy as np

# each text as 3 numbers: low price, air travel, food (example values)
docs = np.array([${DOCS.slice(0, 3).map((d) => `[${d.v.join(", ")}]`).join(", ")},
                 ${DOCS.slice(3).map((d) => `[${d.v.join(", ")}]`).join(", ")}])
query = np.array([${QUERIES[p.q].v.join(", ")}])  # "${QUERIES[p.q].t}"  #@query

scores = []
for d in docs:
    s = d @ query  #@score${p.measure === "cosine" ? "\n    s /= np.linalg.norm(d) * np.linalg.norm(query)" : ""}
    scores.append(s)

order = np.argsort(scores)[::-1]  #@sort
top = order[:${p.k}]  #@top
print(top, np.round(np.array(scores)[top], 2))`,
  check: "np.concatenate([scores, top])",
  run: (p) => {
    const q = QUERIES[p.q];
    const cos = p.measure === "cosine";
    const len = (v: number[]) => Math.hypot(...v);
    const all = DOCS.map((d) => sum(d.v.map((x, i) => x * q.v[i])) / (cos ? len(d.v) * len(q.v) : 1));
    const base = { q: q.v, qt: q.t, cos };
    const rows = DOCS.map(() => ({ score: null as number | null }));
    const frames: Frame<VsS>[] = [{ at: "query", note: `The question **“${q.t}”** becomes a vector: ${q.v.map((x) => short(x)).join(", ")}. The five texts were turned into vectors long before.`, vars: [["query", `[${q.v.join(" ")}]`]], s: { ...base, rows: [...rows], i: -1, top: [] } }];
    DOCS.forEach((d, i) => {
      rows[i] = { score: all[i] };
      const dot = sum(d.v.map((x, j) => x * q.v[j]));
      frames.push({ at: "score", note: cos ? `Dot product ${f3(dot)}, divided by the two lengths ${f2(len(d.v))} and ${f2(len(q.v))}: **${f3(all[i])}**.` : `Multiply number by number and add: **${f3(dot)}**. The length of the vector counts too.`, vars: [["d", `[${d.v.join(" ")}]`], ["s", f3(all[i])]], s: { ...base, rows: [...rows], i, top: [] } });
    });
    const order = all.map((_, i) => i).sort((a, b) => all[b] - all[a]);
    frames.push({ at: "sort", note: `Sort by score. The best is **${DOCS[order[0]].t}** with ${f3(all[order[0]])}.`, vars: [["order", `[${order.join(" ")}]`]], s: { ...base, rows: [...rows], i: -1, top: [order[0]] }, ask: ask("Which text has the highest score?", DOCS[order[0]].t, order.slice(1).map((i) => DOCS[i].t)) });
    const top = order.slice(0, num(p, "k"));
    frames.push({ at: "top", note: `Keep the first **${top.length}**. A search page shows them; a chat assistant copies them into its context and answers from them.`, vars: [["top", `[${top.join(" ")}]`]], s: { ...base, rows: [...rows], i: -1, top, done: true } });
    return { frames, result: [...all, ...top] };
  },
  View: ({ s }) => {
    const heads = ["price", "travel", "food"];
    const bar = (v: number[], x: number, y: number) =>
      v.map((n, j) => (
        <g key={j}>
          <rect x={x + j * 46} y={y + 4} width={42} height={18} rx={4} fill={HUES[j]} fillOpacity={0.1 + Math.min(1, n) * 0.55} />
          <T x={x + j * 46 + 21} y={y + 18} a="middle" size={13}>
            {short(n)}
          </T>
        </g>
      ));
    const max = s.cos ? 1 : 1.3;
    return (
      <svg viewBox="0 0 650 306" className="h-auto w-full">
        <rect x={10} y={8} width={630} height={42} rx={10} fill={AMBER} fillOpacity={0.14} stroke={AMBER} />
        <T x={24} y={34} b>
          “{s.qt}”
        </T>
        {bar(s.q, 290, 16)}
        {heads.map((h, j) => (
          <T key={h} x={311 + j * 46} y={70} a="middle" size={13} o={0.7}>
            {h}
          </T>
        ))}
        <T x={446} y={70} size={13} o={0.7}>
          {s.cos ? "cosine similarity" : "dot product"}
        </T>
        {DOCS.map((d, i) => {
          const y = 78 + i * 44;
          const v = s.rows[i].score;
          const on = s.i === i || s.top.includes(i);
          return (
            <g key={i} opacity={s.done && !s.top.includes(i) ? 0.35 : 1}>
              <rect x={10} y={y} width={630} height={38} rx={8} fill={s.top.includes(i) ? GREEN : "currentColor"} fillOpacity={on ? 0.12 : 0.03} stroke={s.top.includes(i) ? GREEN : s.i === i ? AMBER : "currentColor"} strokeOpacity={on ? 1 : 0.15} strokeWidth={on ? 2.5 : 1} />
              <T x={24} y={y + 24}>
                {d.t}
              </T>
              {bar(d.v, 290, y + 6)}
              {v !== null && (
                <g>
                  <rect x={446} y={y + 11} width={(v / max) * 130} height={16} rx={4} fill={s.top.includes(i) ? GREEN : CYAN} fillOpacity={0.6} />
                  <T x={454 + (v / max) * 130} y={y + 24} b>
                    {f3(v)}
                  </T>
                </g>
              )}
            </g>
          );
        })}
      </svg>
    );
  },
});

// ---------- self-attention ----------
const SENT: Record<string, { words: string[]; x: number[][] }> = {
  river: { words: ["the", "river", "bank"], x: [[0, 0, 1], [1, 0, 0], [0.5, 0.5, 0]] },
  money: { words: ["the", "money", "bank"], x: [[0, 0, 1], [0, 1, 0], [0.5, 0.5, 0]] },
  after: { words: ["the", "bank", "river"], x: [[0, 0, 1], [0.5, 0.5, 0], [1, 0, 0]] },
};
type AtS = { words: string[]; score: (number | null)[][]; w: (number | null)[][]; out: (number | null)[][]; row: number; step: "score" | "mask" | "soft" | "out" | "start"; v: number[][] };
export const attention = define<AtS>({
  id: "self-attention",
  input: "One vector per word",
  output: "One vector per word, with context",
  use: "The core of every transformer: language models, translation, and vision models such as ViT and DETR.",
  remember: ["Scores: query of this word times the keys of all words, divided by √d.", "Softmax makes every row add up to 1; the output is a weighted sum of the values.", "The causal mask sets later words to −∞, so a model that predicts the next word cannot peek."],
  bug: "Applying softmax over the wrong axis. Each row, one per query, must add up to 1, not each column.",
  defaults: { sent: "river", mask: "none" },
  thumb: 1,
  controls: [
    { kind: "choice", id: "sent", label: "Sentence", options: [["river", "the river bank"], ["money", "the money bank"], ["after", "the bank river"]] },
    { kind: "choice", id: "mask", label: "Mask", options: [["none", "none"], ["causal", "causal (GPT)"]] },
  ],
  tries: [
    { label: "A bank at a river", set: { sent: "river", mask: "none" }, look: "Look at the last row: bank was half water, half money. After attention it is 0.67 water and 0.22 money, because it looked at river." },
    { label: "A bank for money", set: { sent: "money", mask: "none" }, look: "The same word and the same weight matrices, another neighbour: now bank becomes 0.22 water and 0.67 money." },
    { label: "Too early to know", set: { sent: "after", mask: "causal" }, look: "With the causal mask bank comes before river and cannot look ahead. It stays exactly half and half: 0.40 and 0.40." },
  ],
  code: (p) => `import numpy as np

X = np.array([${SENT[p.sent].x.map((r) => `[${r.join(", ")}]`).join(", ")}])  # ${SENT[p.sent].words.join(", ")}
W_Q = np.array([[2, 2], [2, 2], [0, 0]])
W_K = W_V = np.array([[1, 0], [0, 1], [0, 0]])

Q, K, V = X @ W_Q, X @ W_K, X @ W_V  #@qkv
weights, out = [], []
for i, q in enumerate(Q):
    s = K @ q / np.sqrt(2)  #@score${p.mask === "causal" ? "\n    s[i + 1:] = -np.inf  #@mask" : ""}
    w = np.exp(s) / np.exp(s).sum()  #@soft
    weights.append(w)
    out.append(w @ V)  #@out
print(np.round(weights, 2))
print(np.round(out, 2))`,
  check: "np.concatenate([np.ravel(weights), np.ravel(out)])",
  run: (p) => {
    const { words, x } = SENT[p.sent];
    const causal = p.mask === "causal";
    const Q = x.map((r) => [2 * (r[0] + r[1]), 2 * (r[0] + r[1])]);
    const K = x.map((r) => [r[0], r[1]]);
    const none = () => words.map(() => [null, null, null] as (number | null)[]);
    const score = none();
    const w = none();
    const out: (number | null)[][] = words.map(() => [null, null]);
    const copy = (g: (number | null)[][]) => g.map((r) => [...r]);
    const st = (row: number, step: AtS["step"]): AtS => ({ words, score: copy(score), w: copy(w), out: copy(out), row, step, v: K });
    const frames: Frame<AtS>[] = [{ at: "qkv", note: "Each word gets a **query** (what am I looking for?), a **key** (what do I offer?) and a **value** (what do I pass on?). Here the value is how much a word is about water and about money.", vars: [["Q", Q.map((q) => `[${q.join(" ")}]`).join(" ")], ["K = V", K.map((k) => `[${k.join(" ")}]`).join(" ")]], s: st(-1, "start") }];
    words.forEach((word, i) => {
      const raw = K.map((k) => (k[0] * Q[i][0] + k[1] * Q[i][1]) / Math.SQRT2);
      score[i] = [...raw];
      frames.push({ at: "score", note: `**${word}** compares its query with every key, and divides by √2: ${raw.map((v) => f2(v)).join(", ")}.`, vars: [["q", `[${Q[i].join(" ")}]`], ["s", `[${raw.map(f2).join(" ")}]`]], s: st(i, "score") });
      const s = raw.map((v, j) => (causal && j > i ? -Infinity : v));
      if (causal) {
        score[i] = s.map((v) => (v === -Infinity ? null : v));
        const n = words.length - 1 - i;
        frames.push({ at: "mask", note: n ? `The mask removes the ${n} later word${n === 1 ? "" : "s"}: the score becomes −∞, so **${word}** cannot look ahead.` : `**${word}** is the last word, so there is nothing to hide.`, vars: [["s", `[${s.map((v) => (v === -Infinity ? "-inf" : f2(v))).join(" ")}]`]], s: st(i, "mask") });
      }
      const e = s.map((v) => Math.exp(v));
      const ww = e.map((v) => v / sum(e));
      w[i] = ww;
      const best = Math.max(...ww);
      const winners = words.filter((_, j) => Math.abs(ww[j] - best) < 1e-9);
      const equal = winners.length === words.length;
      frames.push({ at: "soft", note: causal && i === 0 ? `Softmax: only one word is left, so **${word}** gives all its attention to itself.` : equal ? `Softmax: all scores are equal, so **${word}** looks at every word the same.` : `Softmax turns the scores into shares that add up to 1. **${word}** looks most at ${winners.join(" and ")}.`, vars: [["w", `[${ww.map(f2).join(" ")}]`]], s: st(i, "soft") });
      const o = [0, 1].map((c) => sum(ww.map((v, j) => v * K[j][c])));
      out[i] = o;
      const about = Math.abs(o[0] - o[1]) < 1e-9 ? "both the same" : o[0] > o[1] ? "more water" : "more money";
      frames.push({ at: "out", note: `Mix the values with these shares: **${word}** is now ${f2(o[0])} water and ${f2(o[1])} money.`, vars: [["out[i]", `[${o.map(f2).join(" ")}]`]], s: st(i, "out"), ask: word === "bank" ? ask("What is “bank” about after attention?", about, ["more water", "more money", "both the same"]) : undefined });
    });
    return { frames, result: [...w.flat(), ...out.flat()] as number[] };
  },
  View: ({ s }) => {
    const c = 44;
    const gx = [86, 262, 470];
    const y = 78;
    const lab = (x: number) => s.words.map((t, j) => <T key={j} x={x + j * c + 21} y={y - 8} a="middle" size={13} o={0.75}>{t}</T>);
    return (
      <svg viewBox="0 0 650 306" className="h-auto w-full">
        <T x={gx[0]} y={30} b>
          Scores
        </T>
        <T x={gx[0]} y={48} size={13} o={0.7}>
          q · k / √2
        </T>
        <T x={gx[1]} y={30} b>
          Weights
        </T>
        <T x={gx[1]} y={48} size={13} o={0.7}>
          softmax of each row
        </T>
        <T x={gx[2]} y={30} b>
          Output
        </T>
        <T x={gx[2]} y={48} size={13} o={0.7}>
          weights × values
        </T>
        {lab(gx[0])}
        {lab(gx[1])}
        <T x={gx[2] + 21} y={y - 8} a="middle" size={13} o={0.75}>
          water
        </T>
        <T x={gx[2] + c + 21} y={y - 8} a="middle" size={13} o={0.75}>
          money
        </T>
        {s.words.map((t, i) => (
          <g key={i}>
            {s.row === i && <rect x={8} y={y + i * c - 2} width={632} height={c + 1} rx={8} fill={AMBER} fillOpacity={0.13} />}
            <T x={76} y={y + i * c + 26} a="end" b={s.row === i}>
              {t}
            </T>
          </g>
        ))}
        <Cells g={s.score} x={gx[0]} y={y} c={c} fmt={f2} cell={(r, q) => (s.score[r][q] === null && (s.step === "mask" || s.w[r][0] !== null) ? { text: "−∞", dim: true } : { fill: VIOLET, k: s.score[r][q] === null ? 0.04 : 0.08 + (s.score[r][q]! / 2) * 0.4 })} />
        <Cells g={s.w} x={gx[1]} y={y} c={c} fmt={f2} cell={(r, q) => ({ fill: CYAN, k: s.w[r][q] === null ? 0.04 : 0.05 + s.w[r][q]! * 0.7, ring: s.row === r && s.step === "soft" ? CYAN : undefined })} />
        <Cells g={s.out} x={gx[2]} y={y} c={c} fmt={f2} cell={(r, q) => ({ fill: q ? GREEN : CYAN, k: s.out[r][q] === null ? 0.04 : 0.08 + s.out[r][q]! * 0.7, ring: s.row === r && s.step === "out" ? AMBER : undefined })} />
        <T x={232} y={y + 1.5 * c + 5} a="middle" size={18} o={0.6}>
          →
        </T>
        <T x={430} y={y + 1.5 * c + 5} a="middle" size={18} o={0.6}>
          →
        </T>
        <T x={86} y={246} size={13.5} b o={0.8}>
          Values before
        </T>
        {s.words.map((t, i) => (
          <T key={i} x={86 + i * 178} y={272}>
            {t}: water {short(s.v[i][0])}, money {short(s.v[i][1])}
          </T>
        ))}
        <T x={86} y={295} size={13} o={0.65}>
          One row per word. A row of weights always adds up to 1.
        </T>
      </svg>
    );
  },
});

// ---------- sampling the next token ----------
const NEXT = ["sunny", "cloudy", "rainy", "cold", "purple", "banana"];
const LOGITS = [3.0, 2.4, 2.0, 1.2, -1.0, -2.5];
type SaS = { shown: "logits" | "scaled" | "p" | "cut" | "keep"; val: number[]; keep: boolean[]; u?: number; pick?: number };
export const sampling = define<SaS>({
  id: "sampling",
  input: "One score per word",
  output: "The next word",
  use: "Every word a chat assistant writes is chosen this way. Temperature, top-k and top-p are the settings you see in model APIs.",
  remember: ["Order: divide by T, softmax, cut, rescale, draw.", "A low temperature sharpens, a high one flattens; the order of the words never changes.", "Top-k keeps a fixed number of words, top-p keeps as many as it needs to reach p."],
  bug: "Cutting with top-p after sorting, and forgetting to put the kept probabilities back in vocabulary order. The draw then picks the wrong word.",
  defaults: { T: 0.7, cut: "p90", u: 0.7 },
  thumb: 1,
  live: true,
  controls: [
    { kind: "range", id: "T", label: "Temperature T", min: 0.1, max: 2.5, step: 0.1 },
    { kind: "choice", id: "cut", label: "Cut", options: [["none", "none"], ["k2", "top-k = 2"], ["p90", "top-p = 0.9"]] },
    { kind: "range", id: "u", label: "Random draw u", min: 0, max: 0.99, step: 0.01 },
  ],
  tries: [
    { label: "The lesson's example", set: { T: 0.7, cut: "p90", u: 0.7 }, look: "Three words reach 0.9 together. The draw 0.7 falls into the second part of the bar: cloudy." },
    { label: "Almost no choice", set: { T: 0.1, cut: "none", u: 0.9 }, look: "At T = 0.1 sunny takes 99.7 % of the bar. Nearly every draw gives the same word, as if you always took the best one." },
    { label: "Hot and careless", set: { T: 2.5, cut: "none", u: 0.97 }, look: "At T = 2.5 even banana gets a real share, and this draw picks it: “The weather today is banana.”" },
    { label: "Hot, but cut", set: { T: 2.5, cut: "k2", u: 0.97 }, look: "The same heat and the same draw, but only two words are left to choose from: cloudy. A cut removes the nonsense and keeps some variety." },
  ],
  code: (p) => `import numpy as np

words = ["sunny", "cloudy", "rainy", "cold", "purple", "banana"]
logits = np.array([3.0, 2.4, 2.0, 1.2, -1.0, -2.5])  #@logits

z = logits / ${p.T}  #@temp
p = np.exp(z - z.max())
p = p / p.sum()  #@soft
${p.cut === "none" ? "keep = np.full(6, True)" : p.cut === "k2" ? "keep = np.argsort(np.argsort(-p)) < 2" : "before = np.cumsum(p) - p  # p is already sorted here\nkeep = before < 0.9"}  #@cut
q = np.where(keep, p, 0)
q = q / q.sum()  #@scale
i = int(np.searchsorted(np.cumsum(q), ${p.u}, side="right"))  #@draw
print("The weather today is", words[i])`,
  check: "np.concatenate([p, q, [i]])",
  run: (p) => {
    const Temp = num(p, "T");
    const u = num(p, "u");
    const z = LOGITS.map((v) => v / Temp);
    const e = z.map((v) => Math.exp(v - z[0]));
    const pr = e.map((v) => v / sum(e));
    let acc = 0;
    const keep = pr.map((v, i) => {
      const before = acc;
      acc += v;
      return p.cut === "none" ? true : p.cut === "k2" ? i < 2 : before < 0.9;
    });
    const kept = sum(pr.filter((_, i) => keep[i]));
    const q = pr.map((v, i) => (keep[i] ? v / kept : 0));
    let c = 0;
    let pick = 0;
    for (let i = 0; i < 6; i++) {
      c += q[i];
      if (u < c) {
        pick = i;
        break;
      }
    }
    const n = keep.filter(Boolean).length;
    const all = NEXT.map(() => true);
    const row = (v: number[], f = f2) => `[${v.map(f).join(" ")}]`;
    const frames: Frame<SaS>[] = [
      { at: "logits", note: "“The weather today is …” The model gives every word a score, a **logit**. A real model does this for its whole vocabulary.", vars: [["logits", row(LOGITS, f1x)]], s: { shown: "logits", val: LOGITS, keep: all } },
      { at: "temp", note: `Divide by T = ${short(Temp)}. The gap between sunny and cloudy ${Temp < 1 ? "grows" : Temp > 1 ? "shrinks" : "stays the same"}: 0.60 → **${f2(z[0] - z[1])}**.`, vars: [["z", row(z)]], s: { shown: "scaled", val: z, keep: all }, ask: ask(`What does T = ${short(Temp)} do to the gap between the first two words?`, Temp < 1 ? "makes it larger" : Temp > 1 ? "makes it smaller" : "leaves it as it is", ["makes it larger", "makes it smaller", "leaves it as it is"]) },
      { at: "soft", note: `Softmax gives probabilities. Sunny gets **${f3(pr[0])}**.`, vars: [["p", row(pr, f3)]], s: { shown: "p", val: pr, keep: all } },
      { at: "cut", note: p.cut === "none" ? "No cut: every word stays possible, however unlikely." : p.cut === "k2" ? "Top-k keeps the **2** most likely words, whatever their probabilities are." : `Top-p adds the probabilities from the top until they reach 0.9. That takes **${n} word${n === 1 ? "" : "s"}** (${f3(kept)}).`, vars: [["keep", keep.map((k) => (k ? "1" : "0")).join(" ")], ["sum", f3(kept)]], s: { shown: "cut", val: pr, keep }, ask: p.cut === "p90" ? ask("How many words does top-p = 0.9 keep?", String(n), ["1", "2", "3", "4", "5", "6"].filter((x) => Math.abs(Number(x) - n) <= 2)) : undefined },
      { at: "scale", note: p.cut === "none" ? "Nothing was removed, so the numbers stay the same." : `Divide the kept ones by ${f3(kept)}, so they add up to 1 again.`, vars: [["q", row(q, f3)]], s: { shown: "keep", val: q, keep } },
      { at: "draw", note: `Draw a random number between 0 and 1: ${f2(u)}. It lands in the part of **${NEXT[pick]}**. That word is written, and everything starts again for the next one.`, vars: [["i", pick], ["word", NEXT[pick]]], s: { shown: "keep", val: q, keep, u, pick }, ask: ask(`The draw is ${f2(u)}. Which word is written?`, NEXT[pick], NEXT.filter((_, i) => q[i] > 0.01).length > 1 ? NEXT.filter((_, i) => q[i] > 0.01) : NEXT.slice(0, 3)) },
    ];
    return { frames, result: [...pr, ...q, pick] };
  },
  View: ({ s }) => {
    const isP = s.shown === "p" || s.shown === "cut" || s.shown === "keep";
    const max = Math.max(...s.val.map(Math.abs));
    let at = 0;
    return (
      <svg viewBox="0 0 650 306" className="h-auto w-full">
        <T x={16} y={24} b>
          The weather today is <tspan fill={AMBER}>{s.pick === undefined ? "…" : NEXT[s.pick]}</tspan>
        </T>
        {NEXT.map((t, i) => {
          const y = 40 + i * 30;
          const zero = isP ? 100 : 100 + 150;
          const v = s.val[i];
          const w = isP ? v * 400 : (Math.abs(v) / max) * (v < 0 ? 140 : 260);
          const on = s.pick === i;
          return (
            <g key={t} opacity={s.keep[i] ? 1 : 0.35}>
              <T x={88} y={y + 16} a="end" b={on}>
                {t}
              </T>
              <rect x={v < 0 ? zero - w : zero} y={y + 2} width={Math.max(1, w)} height={20} rx={4} fill={on ? AMBER : HUES[i % 5]} fillOpacity={0.6} />
              <T x={v < 0 ? zero + 6 : zero + w + 7} y={y + 17}>
                {isP ? f3(v) : f2(v)}
              </T>
              {!s.keep[i] && (
                <T x={600} y={y + 17} a="end" size={13}>
                  cut
                </T>
              )}
            </g>
          );
        })}
        <T x={600} y={24} a="end" size={13} o={0.7}>
          {{ logits: "logits", scaled: "logits / T", p: "probabilities", cut: "probabilities, cut", keep: "probabilities, rescaled" }[s.shown]}
        </T>
        {s.shown === "keep" && (
          <g>
            {s.val.map((v, i) => {
              const x = 24 + at * 602;
              at += v;
              return v > 0 ? (
                <g key={i}>
                  <rect x={x} y={244} width={Math.max(0.5, v * 602)} height={32} fill={HUES[i % 5]} fillOpacity={s.pick === i ? 0.75 : 0.35} stroke="currentColor" strokeOpacity={0.35} />
                  {v > 0.1 && (
                    <T x={x + v * 301} y={265} a="middle" b={s.pick === i}>
                      {NEXT[i]}
                    </T>
                  )}
                </g>
              ) : null;
            })}
            <T x={24} y={296} size={13} o={0.7}>
              0
            </T>
            <T x={626} y={296} a="end" size={13} o={0.7}>
              1
            </T>
            {s.u !== undefined && (
              <g>
                <path d={`M${24 + s.u * 602} 242 l-9 -14 h18 z`} fill={AMBER} stroke="currentColor" strokeWidth={1.5} />
                <line x1={24 + s.u * 602} y1={242} x2={24 + s.u * 602} y2={280} stroke="currentColor" strokeWidth={3} />
                <T x={Math.min(560, Math.max(60, 24 + s.u * 602))} y={296} a="middle" b>
                  u = {f2(s.u)}
                </T>
              </g>
            )}
          </g>
        )}
      </svg>
    );
  },
});
function f1x(v: number) {
  return v.toFixed(1);
}

// ---------- beam search ----------
const TREE: Record<string, [string, number][]> = {
  "": [["The", 0.55], ["A", 0.45]],
  The: [["cat", 0.4], ["dog", 0.35], ["end", 0.25]],
  A: [["cat", 0.1], ["dog", 0.8], ["end", 0.1]],
  cat: [["sleeps", 0.6], ["runs", 0.4]],
  dog: [["sleeps", 0.1], ["barks", 0.9]],
  end: [["comes", 0.6], ["nears", 0.4]],
};
type Beam = { w: string[]; p: number };
type BeS = { levels: { all: Beam[]; keep: string[] }[]; best?: string };
const idOf = (b: Beam) => b.w.join(" ");
export const beam = define<BeS>({
  id: "beam-search",
  input: "Next-word probabilities",
  output: "The best sentence found",
  use: "Translation, speech recognition and captions, where one most likely sentence is wanted. Chat assistants sample instead, for variety.",
  remember: ["The best first word does not always start the best sentence.", "Beam search keeps the B best beginnings at every step; B = 1 is greedy search.", "In code, add log-probabilities. Multiplying many small numbers ends at 0."],
  bug: "Comparing sentences of different length by their raw probability. Every word makes it smaller, so short sentences win; divide the log by the length.",
  defaults: { B: 2 },
  thumb: 1,
  controls: [{ kind: "choice", id: "B", label: "Beam width B", options: [[1, "1 (greedy)"], [2, "2"], [3, "3"]] }],
  tries: [
    { label: "Greedy misses it", set: { B: 1 }, look: "Greedy takes “The” because 0.55 beats 0.45, and can never go back. It ends at 0.132." },
    { label: "Two beams find it", set: { B: 2 }, look: "“A” starts lower but stays in the race, and “A dog barks” ends at 0.324, more than twice as likely." },
    { label: "A third beam adds nothing", set: { B: 3 }, look: "The result is the same as with 2, for more work. A wider beam helps less and less." },
  ],
  code: (p) => `import math

next_word = {
    "": {"The": 0.55, "A": 0.45},
    "The": {"cat": 0.4, "dog": 0.35, "end": 0.25},
    "A": {"cat": 0.1, "dog": 0.8, "end": 0.1},
    "cat": {"sleeps": 0.6, "runs": 0.4},
    "dog": {"sleeps": 0.1, "barks": 0.9},
    "end": {"comes": 0.6, "nears": 0.4},
}
B = ${p.B}
beams, kept = [([], 0.0)], []  #@start
for step in range(3):
    options = []
    for words, logp in beams:  #@grow
        last = words[-1] if words else ""
        for w, p in next_word[last].items():
            options.append((words + [w], logp + math.log(p)))
    options.sort(key=lambda o: -o[1])
    beams = options[:B]  #@keep
    kept += [math.exp(lp) for _, lp in beams]
words, logp = beams[0]
print(" ".join(words), round(math.exp(logp), 3))  #@out`,
  check: "kept",
  run: (p) => {
    const B = num(p, "B");
    let beams: Beam[] = [{ w: [], p: 1 }];
    const levels: BeS["levels"] = [];
    const snap = () => levels.map((l) => ({ all: l.all, keep: [...l.keep] }));
    const kept: number[] = [];
    const frames: Frame<BeS>[] = [{ at: "start", note: `Start with an empty sentence. At every step we keep the **${B}** best beginning${B === 1 ? "" : "s"}.`, vars: [["B", B]], s: { levels: [] } }];
    for (let k = 0; k < 3; k++) {
      const all = beams.flatMap((b) => TREE[b.w[b.w.length - 1] ?? ""].map(([w, q]) => ({ w: [...b.w, w], p: b.p * q })));
      levels.push({ all, keep: [] });
      frames.push({ at: "grow", note: k ? `Continue every kept beginning with every possible word: ${all.length} candidates. Multiply the probabilities along the way.` : "The model offers two first words.", vars: [["options", all.length]], s: { levels: snap() } });
      const order = [...all].sort((a, b) => b.p - a.p);
      const next = order.slice(0, B);
      kept.push(...next.map((b) => b.p));
      levels[k].keep = next.map(idOf);
      const cut = order.length - next.length;
      frames.push({ at: "keep", note: `Keep ${next.length === 1 ? `only **${idOf(next[0])}**` : next.map((b) => `**${idOf(b)}**`).join(" and ")}${cut ? `, drop ${cut === 1 ? "the other one" : `the other ${cut}`}` : ""}.`, vars: next.map((b) => [idOf(b), f3(b.p)] as [string, string]), s: { levels: snap() }, ask: k ? ask("Which candidate has the highest probability?", idOf(order[0]), order.slice(1).map(idOf), k) : undefined });
      beams = next;
    }
    frames.push({ at: "out", note: `The best sentence found is **${idOf(beams[0])}** with probability **${f3(beams[0].p)}**.${B === 1 ? " Is it really the best one? Try B = 2." : ""}`, vars: [["p", f3(beams[0].p)]], s: { levels: snap(), best: idOf(beams[0]) } });
    return { frames, result: kept };
  },
  View: ({ s }) => {
    const X = [30, 160, 312, 490];
    const place = (i: number, n: number) => 46 + ((i + 0.5) * 236) / n;
    const pos: Record<string, [number, number]> = { "": [X[0], 164] };
    s.levels.forEach((l, k) => l.all.forEach((b, i) => (pos[idOf(b)] = [X[k + 1], place(i, l.all.length)])));
    return (
      <svg viewBox="0 0 650 306" className="h-auto w-full">
        {["", "1st word", "2nd word", "3rd word"].map((t, i) => (
          <T key={i} x={X[i] + 34} y={24} a="middle" size={13} o={0.7}>
            {t}
          </T>
        ))}
        {s.levels.map((l) =>
          l.all.map((b) => {
            const from = pos[b.w.slice(0, -1).join(" ")];
            const to = pos[idOf(b)];
            const on = l.keep.includes(idOf(b));
            const win = s.best?.startsWith(idOf(b));
            const x1 = from[0] + [10, 88, 134][b.w.length - 1];
            return <path key={idOf(b)} d={`M${x1} ${from[1]} C${x1 + 30} ${from[1]} ${to[0] - 30} ${to[1]} ${to[0]} ${to[1]}`} fill="none" stroke={win ? GREEN : on ? AMBER : "currentColor"} strokeWidth={on || win ? 3.5 : 1.5} strokeOpacity={l.keep.length && !on ? 0.2 : 0.8} />;
          }),
        )}
        <circle cx={X[0]} cy={164} r={9} fill={AMBER} />
        {s.levels.map((l, k) =>
          l.all.map((b) => {
            const [x, y] = pos[idOf(b)];
            const on = l.keep.includes(idOf(b));
            const win = s.best !== undefined && s.best.startsWith(idOf(b));
            return (
              <g key={idOf(b)} opacity={l.keep.length && !on ? 0.4 : 1}>
                <rect x={x} y={y - 13} width={88} height={26} rx={8} fill={win ? GREEN : on ? AMBER : "currentColor"} fillOpacity={win ? 0.3 : on ? 0.25 : 0.06} stroke={win ? GREEN : on ? AMBER : "currentColor"} strokeOpacity={on ? 1 : 0.3} strokeWidth={on ? 2.5 : 1} />
                <T x={x + 44} y={y + 5} a="middle" b={on}>
                  {b.w[k]}
                </T>
                <T x={k ? x + 94 : x + 44} y={k ? y + 5 : y - 20} a={k ? "start" : "middle"} size={13} o={0.85}>
                  {f3(b.p)}
                </T>
              </g>
            );
          }),
        )}
        {s.levels.length === 0 && (
          <T x={60} y={169} o={0.7}>
            start of the sentence
          </T>
        )}
      </svg>
    );
  },
});

// ---------- loss and perplexity ----------
const TEXT = ["the", "cat", "sat", "on", "the", "mat", "."];
const GRADERS: Record<string, { label: string; p: number[] }> = {
  lesson: { label: "a decent model", p: [0.4, 0.6, 0.8, 0.9, 0.6, 0.65] },
  uniform: { label: "a blind guesser", p: [1 / 6, 1 / 6, 1 / 6, 1 / 6, 1 / 6, 1 / 6] },
  wrong: { label: "sure, once wrong", p: [0.9, 0.9, 0.001, 0.9, 0.9, 0.9] },
};
type LmS = { p: number[]; loss: (number | null)[]; i: number; mean?: number; ppl?: number };
export const lmloss = define<LmS>({
  id: "lm-loss",
  input: "A text and a model's guesses",
  output: "Loss and perplexity",
  use: "The number that goes down while a language model is trained, and the usual first comparison between two models on the same text.",
  remember: ["Loss of one word: −log of the probability the model gave to the word that really came.", "Perplexity is e to the average loss: between how many equally likely words does the model hesitate?", "Lower is better for both; 1 is a perfect perplexity."],
  bug: "Comparing the perplexity of models with different tokenizers. They predict different pieces, so the averages are over different things.",
  defaults: { model: "lesson" },
  thumb: 1,
  controls: [{ kind: "choice", id: "model", label: "The model", options: Object.entries(GRADERS).map(([k, g]) => [k, g.label]) }],
  tries: [
    { label: "A decent model", set: { model: "lesson" }, look: "The average loss is 0.450, so the perplexity is 1.57: at each step it hesitates between about one and a half words." },
    { label: "Guessing blindly", set: { model: "uniform" }, look: "Six words, all equally likely: the perplexity is exactly 6. That is the score of knowing nothing." },
    { label: "One confident mistake", set: { model: "wrong" }, look: "Five excellent guesses and one at 0.001. That single word costs 6.9 and triples the perplexity to 3.45." },
  ],
  code: (p) => `import numpy as np

text = ["the", "cat", "sat", "on", "the", "mat", "."]
# probability the model gave to the word that really came next
p = np.array([${p.model === "uniform" ? "1/6, 1/6, 1/6, 1/6, 1/6, 1/6" : GRADERS[p.model].p.join(", ")}])  #@read

losses = []
for i in range(6):
    losses.append(-np.log(p[i]))  #@loss
mean = np.mean(losses)  #@mean
perplexity = np.exp(mean)  #@ppl
print(round(mean, 3), round(perplexity, 2))`,
  check: "losses + [mean, perplexity]",
  run: (p) => {
    const pr = GRADERS[p.model].p;
    const loss = pr.map((v) => -Math.log(v));
    const got: (number | null)[] = pr.map(() => null);
    const frames: Frame<LmS>[] = [{ at: "read", note: "The model reads the text from left to right and guesses each next word. We only look at the probability it gave to the word that **really** came.", vars: [["p", `[${pr.map((v) => short(v, 3)).join(" ")}]`]], s: { p: pr, loss: [...got], i: -1 } }];
    const worst = loss.indexOf(Math.max(...loss));
    pr.forEach((v, i) => {
      got[i] = loss[i];
      const word = v > 0.7 ? "It expected this, so the loss is small." : v < 0.05 ? "A complete surprise: the loss is huge." : v < 0.5 ? "It was unsure, so the loss is larger." : "A fair guess.";
      frames.push({ at: "loss", note: `After “${TEXT.slice(0, i + 1).join(" ")}” comes **${TEXT[i + 1]}**, with probability ${short(v, 3)}. −log(${short(v, 3)}) = **${f3(loss[i])}**. ${word}`, vars: [["i", i], ["loss", f3(loss[i])]], s: { p: pr, loss: [...got], i }, ask: i === worst && v < 0.5 && v !== pr[i ? i - 1 : 1] ? ask(`The model gave “${TEXT[i + 1]}” a probability of ${short(v, 3)}. How large is the loss?`, f3(loss[i]), [f3(1 - v), f3(v), f3(loss[i] / 3)]) : undefined });
    });
    const mean = sum(loss) / 6;
    frames.push({ at: "mean", note: `The average of the six losses is **${f3(mean)}**. This is the number training pushes down.`, vars: [["mean", f3(mean)]], s: { p: pr, loss: [...got], i: -1, mean } });
    const ppl = Math.exp(mean);
    frames.push({ at: "ppl", note: `e^${f3(mean)} = **${f2(ppl)}**. The model is as unsure as if it chose between ${short(ppl, 1)} equally likely words each time.`, vars: [["perplexity", f2(ppl)]], s: { p: pr, loss: [...got], i: -1, mean, ppl }, ask: ask("The perplexity is e to the average loss. Which value fits?", f2(ppl), [f2(mean), f2(6 / ppl + 2.5), f2(ppl * 3)]) });
    return { frames, result: [...loss, mean, ppl] };
  },
  View: ({ s }) => {
    const x = (i: number) => 64 + i * 89;
    const top = Math.max(2, ...s.loss.map((v) => v ?? 0));
    return (
      <svg viewBox="0 0 650 306" className="h-auto w-full">
        {TEXT.map((t, i) => (
          <g key={i}>
            <rect x={x(i) - 40} y={12} width={80} height={32} rx={8} fill={s.i + 1 === i && s.i >= 0 ? AMBER : VIOLET} fillOpacity={s.i + 1 === i && s.i >= 0 ? 0.4 : i <= s.i || s.i === -1 ? 0.2 : 0.06} stroke="currentColor" strokeOpacity={0.2} />
            <T x={x(i)} y={33} a="middle" size={15} b={s.i + 1 === i}>
              {t}
            </T>
          </g>
        ))}
        <T x={36} y={78} a="middle" size={13} o={0.7}>
          given p
        </T>
        <T x={36} y={186} a="middle" size={13} o={0.7}>
          loss
        </T>
        {s.p.map((v, i) => {
          const l = s.loss[i];
          return (
            <g key={i} opacity={l === null ? 0.3 : 1}>
              <rect x={x(i + 1) - 34} y={64} width={68} height={18} rx={4} fill="currentColor" fillOpacity={0.08} />
              <rect x={x(i + 1) - 34} y={64} width={Math.max(1, v * 68)} height={18} rx={4} fill={CYAN} fillOpacity={0.6} />
              <T x={x(i + 1)} y={101} a="middle">
                {short(v, 3)}
              </T>
              {l !== null && (
                <g>
                  <rect x={x(i + 1) - 24} y={226 - (l / top) * 92} width={48} height={(l / top) * 92} rx={4} fill={PINK} fillOpacity={s.i === i ? 0.9 : 0.55} />
                  <T x={x(i + 1)} y={243} a="middle" b={s.i === i}>
                    {f3(l)}
                  </T>
                </g>
              )}
            </g>
          );
        })}
        <line x1={112} y1={226} x2={638} y2={226} stroke="currentColor" strokeOpacity={0.35} />
        {s.mean !== undefined && (
          <g>
            <line x1={112} y1={226 - (s.mean / top) * 92} x2={638} y2={226 - (s.mean / top) * 92} stroke={AMBER} strokeWidth={3} strokeDasharray="8 5" />
            <T x={112} y={288} b size={16}>
              average loss {f3(s.mean)}
            </T>
          </g>
        )}
        {s.ppl !== undefined && (
          <g>
            <rect x={350} y={264} width={288} height={36} rx={10} fill={GREEN} fillOpacity={0.2} stroke={GREEN} />
            <T x={494} y={288} a="middle" b size={16}>
              perplexity {f2(s.ppl)}
            </T>
          </g>
        )}
      </svg>
    );
  },
});
