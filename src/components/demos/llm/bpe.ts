// A small byte-pair encoding (BPE) tokenizer, trained on a fixed English text.
// Like GPT-2, it starts from the 256 possible byte values and learns merges on top.

export const BPE_CORPUS = `Machine learning is a way to teach computers to learn from data. A machine learning model looks at many examples and learns a pattern. The model learns the pattern by making a guess, measuring the error, and changing its weights a little. After many steps, the model makes better guesses. Learning from data is different from writing every rule by hand. A good model learns from the training data and still works on new data.

The cat sat on the mat. The cat likes the warm sun. The cat watches the birds, and the birds watch the cat. My cat sleeps all day and plays all night. Cats are curious, and a curious cat explores every room of the house. The kitten plays with the other cats, and the cats play with the kitten. When the cat is hungry, the cat waits by the kitchen door.

The city is busy in the morning. People walk to work, trains run under the streets, and the cafes are full. Every city has its own sounds and smells. In the evening the city lights turn on, and the streets of the city are full again. Some cities are old and some cities are new, but every city is a place where people live, work and meet. The people of the city like the parks of the city.

A language model learns which words come next. It reads the text, splits the text into tokens, and learns to predict the next token. The more text the model reads, the better it predicts the next token. Tokens can be words or pieces of words, so the model can read new words that it has never seen. Learning to predict the next word is how a language model learns about language.

Training a model takes many small steps. In each step the model makes a prediction, the error is measured, and the weights change a little. A model that only remembers the training examples does not work well on new examples. A model that learns the general pattern works well on new examples too.

The old city has a river, a market and many small streets. Cats sleep in the sun on the walls of the old city, and people feed the cats in the market. In the summer the streets are warm, and in the winter the streets are quiet. The river runs through the middle of the city, and the cats watch the boats on the river.`;

export type Merge = { a: number; b: number; id: number; count: number };

// GPT-2 style pre-splitting: a word keeps the space in front of it, so " cat" and "cat" are different pieces.
const PRETOKEN = /'(?:s|t|re|ve|m|ll|d)| ?[A-Za-z]+| ?[0-9]+| ?[^\sA-Za-z0-9]+|\s+(?!\S)|\s+/g;

export function pretokenize(text: string): string[] {
  return text.match(PRETOKEN) ?? [];
}

function utf8(s: string): number[] {
  const out: number[] = [];
  for (const ch of s) {
    let c = ch.codePointAt(0)!;
    if (c < 0x80) out.push(c);
    else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
    else if (c < 0x10000) out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    else {
      c = Math.min(c, 0x10ffff);
      out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    }
  }
  return out;
}

const key = (a: number, b: number) => a * 100000 + b;

function mergeAll(syms: number[], a: number, b: number, id: number) {
  const out: number[] = [];
  for (let i = 0; i < syms.length; i++) {
    if (i < syms.length - 1 && syms[i] === a && syms[i + 1] === b) {
      out.push(id);
      i++;
    } else out.push(syms[i]);
  }
  return out;
}

export function trainBpe(corpus: string, maxMerges: number) {
  const freq = new Map<string, number>();
  for (const w of pretokenize(corpus)) freq.set(w, (freq.get(w) ?? 0) + 1);
  let words = [...freq].map(([w, c]) => ({ syms: utf8(w), c }));
  const pieces: number[][] = Array.from({ length: 256 }, (_, i) => [i]);
  const merges: Merge[] = [];
  for (let m = 0; m < maxMerges; m++) {
    const counts = new Map<number, number>();
    for (const w of words) {
      for (let i = 0; i < w.syms.length - 1; i++) {
        const k = key(w.syms[i], w.syms[i + 1]);
        counts.set(k, (counts.get(k) ?? 0) + w.c);
      }
    }
    let best = -1;
    let bestCount = 0;
    for (const [k, c] of counts) {
      if (c > bestCount) {
        best = k;
        bestCount = c;
      }
    }
    if (best < 0) break;
    const a = Math.floor(best / 100000);
    const b = best % 100000;
    const id = 256 + m;
    pieces.push([...pieces[a], ...pieces[b]]);
    merges.push({ a, b, id, count: bestCount });
    words = words.map((w) => ({ syms: mergeAll(w.syms, a, b, id), c: w.c }));
  }
  return { merges, pieces };
}

export const BPE = trainBpe(BPE_CORPUS, 300);

const RANK = new Map<number, number>(BPE.merges.map((m, i) => [key(m.a, m.b), i]));

/** Split text into token ids, using only the first `n` learned merges. */
export function encode(text: string, n: number): number[] {
  const ids: number[] = [];
  for (const w of pretokenize(text)) {
    let syms = utf8(w);
    for (;;) {
      let bestRank = n;
      let bi = -1;
      for (let i = 0; i < syms.length - 1; i++) {
        const r = RANK.get(key(syms[i], syms[i + 1]));
        if (r !== undefined && r < bestRank) {
          bestRank = r;
          bi = i;
        }
      }
      if (bi < 0) break;
      const m = BPE.merges[bestRank];
      syms = mergeAll(syms, m.a, m.b, m.id);
    }
    ids.push(...syms);
  }
  return ids;
}

function byteLabel(b: number) {
  if (b === 32) return "␣";
  if (b === 10) return "↵";
  if (b === 9) return "⇥";
  if (b > 32 && b < 127) return String.fromCharCode(b);
  return `<${b.toString(16).padStart(2, "0")}>`;
}

/** How a token is shown on screen: spaces as ␣, bytes outside plain ASCII as <c3>. */
export function tokenLabel(id: number) {
  return BPE.pieces[id].map(byteLabel).join("");
}
