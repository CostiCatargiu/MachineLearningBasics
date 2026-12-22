export const DEFAULT_SENTENCES = ["the cat sat on the mat", "the dog sat on the log", "the cat chased the dog"];

/** A short stop-word list: very common words that say little about the topic. */
export const STOP_WORDS = new Set(
  "a an and are as at be by can for from i in is it me my of on or our that the this to was we with you your".split(" "),
);

export function tokenize(text: string, dropStop: boolean): string[] {
  const words = text.toLowerCase().match(/[a-z0-9]+/g) ?? [];
  return dropStop ? words.filter((w) => !STOP_WORDS.has(w)) : words;
}

export function vocabulary(docs: string[][]): string[] {
  return [...new Set(docs.flat())].sort();
}

export function countVector(words: string[], vocab: string[]): number[] {
  return vocab.map((v) => words.filter((w) => w === v).length);
}

/** Inverse document frequency ln(N / df), the plain textbook form: a word in every text gets 0. */
export function idf(counts: number[][]): number[] {
  const n = counts.length;
  return (counts[0] ?? []).map((_, j) => {
    const df = counts.filter((row) => row[j] > 0).length;
    return df === 0 ? 0 : Math.log(n / df);
  });
}

export function cosine(a: number[], b: number[]): number | null {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  if (na === 0 || nb === 0) return null;
  return dot / Math.sqrt(na * nb);
}

export const SPAM = [
  "win a free prize now",
  "free money, click this link now",
  "claim your free gift card today",
  "you won cash, click to claim",
  "cheap loans, apply now and win",
  "limited offer: free prize inside",
];

export const HAM = [
  "lunch at noon tomorrow?",
  "can you send the report today",
  "the meeting moved to monday",
  "thanks for the photos from the trip",
  "are we still on for dinner",
  "please review my code before the meeting",
];

/** A nearest-centroid spam filter on bag-of-words vectors. */
export function spamFilter() {
  const docs = [...SPAM, ...HAM].map((t) => tokenize(t, true));
  const vocab = vocabulary(docs);
  const unit = (v: number[]) => {
    const n = Math.sqrt(v.reduce((s, x) => s + x * x, 0));
    return n ? v.map((x) => x / n) : v;
  };
  const centroid = (texts: string[]) => {
    const vs = texts.map((t) => unit(countVector(tokenize(t, true), vocab)));
    return vocab.map((_, j) => vs.reduce((s, v) => s + v[j], 0) / vs.length);
  };
  const spam = centroid(SPAM);
  const ham = centroid(HAM);
  return {
    vocab,
    classify(message: string) {
      const words = tokenize(message, true);
      const known = words.filter((w) => vocab.includes(w));
      const unknown = words.filter((w) => !vocab.includes(w));
      const v = countVector(words, vocab);
      const s = cosine(v, spam);
      const h = cosine(v, ham);
      const label = s === null || h === null ? null : s > h ? "spam" : "ham";
      return { known, unknown, spam: s, ham: h, label };
    },
  };
}
