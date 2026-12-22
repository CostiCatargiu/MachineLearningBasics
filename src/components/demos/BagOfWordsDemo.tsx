"use client";

import { useMemo, useState } from "react";
import { DemoFrame } from "./ui";
import { DEFAULT_SENTENCES, HAM, SPAM, cosine, countVector, idf, spamFilter, tokenize, vocabulary } from "./classic5/bow";

const VIOLET = "124, 92, 255";
const CYAN = "34, 211, 238";

function Toggle({ on, onChange, children }: { on: boolean; onChange: (v: boolean) => void; children: string }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => onChange(!on)}
      className={`rounded-md px-2.5 py-1 text-xs font-medium ${on ? "bg-accent text-white" : "bg-soft text-foreground/70 hover:bg-soft-strong"}`}
    >
      {on ? "✓ " : ""}
      {children}
    </button>
  );
}

const filter = spamFilter();

export function BagOfWordsDemo() {
  const [sentences, setSentences] = useState<string[]>(DEFAULT_SENTENCES);
  const [dropStop, setDropStop] = useState(false);
  const [useTfidf, setUseTfidf] = useState(false);
  const [message, setMessage] = useState("click now to claim your prize");

  const model = useMemo(() => {
    const docs = sentences.map((s) => tokenize(s, dropStop));
    const vocab = vocabulary(docs);
    const counts = docs.map((d) => countVector(d, vocab));
    const weights = idf(counts);
    const vectors = useTfidf ? counts.map((row) => row.map((c, j) => c * weights[j])) : counts;
    const max = Math.max(1e-9, ...vectors.flat());
    const sims = vectors.map((a) => vectors.map((b) => cosine(a, b)));
    return { vocab, counts, weights, vectors, max, sims };
  }, [sentences, dropStop, useTfidf]);

  const result = useMemo(() => filter.classify(message), [message]);

  const fmt = (v: number) => (useTfidf ? v.toFixed(2) : String(v));
  const cell = "border border-border/60 px-1.5 py-1 text-center font-mono text-xs";

  return (
    <DemoFrame title="Bag of words" subtitle="Edit the sentences. Each one becomes a row of word counts; the cosine similarity compares the rows.">
      <div className="space-y-5">
        <div className="space-y-2" data-testid="bow-sentences">
          {sentences.map((s, i) => (
            <div key={i} className="flex items-center gap-2">
              <span className="w-7 shrink-0 font-mono text-xs text-foreground/60">S{i + 1}</span>
              <input
                value={s}
                onChange={(e) => setSentences(sentences.map((x, j) => (j === i ? e.target.value : x)))}
                className="min-w-0 flex-1 rounded-md border border-border bg-background/60 px-2 py-1 text-sm"
                aria-label={`Sentence ${i + 1}`}
              />
              {sentences.length > 3 && (
                <button type="button" className="rounded-md px-2 text-foreground/60 hover:bg-soft-strong" onClick={() => setSentences(sentences.filter((_, j) => j !== i))} aria-label={`Remove sentence ${i + 1}`}>
                  ×
                </button>
              )}
            </div>
          ))}
          <div className="flex flex-wrap items-center gap-1.5 pl-9">
            {sentences.length < 5 && (
              <button type="button" className="rounded-md bg-soft px-2.5 py-1 text-xs font-medium text-foreground/80 hover:bg-soft-strong" onClick={() => setSentences([...sentences, sentences.length === 3 ? "man bites dog" : "dog bites man"])}>
                + Add a sentence
              </button>
            )}
            <Toggle on={dropStop} onChange={setDropStop}>
              Remove stop words
            </Toggle>
            <Toggle on={useTfidf} onChange={setUseTfidf}>
              TF-IDF weights
            </Toggle>
          </div>
        </div>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <div className="min-w-0">
            <div className="mb-1.5 text-sm text-foreground/80">
              {useTfidf ? "TF-IDF vectors: count × ln(N / df)" : "Count vectors"}, vocabulary of {model.vocab.length} words
            </div>
            <div className="overflow-x-auto rounded-lg bg-inset p-2">
              <table className="border-collapse" data-testid="bow-matrix">
                <thead>
                  <tr>
                    <th className="px-1.5 text-left text-xs font-normal text-foreground/60" />
                    {model.vocab.map((w) => (
                      <th key={w} className="px-1.5 pb-1 text-xs font-medium text-foreground/80">
                        {w}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {model.vectors.map((row, i) => (
                    <tr key={i}>
                      <td className="pr-2 font-mono text-xs text-foreground/60">S{i + 1}</td>
                      {row.map((v, j) => (
                        <td key={j} className={cell} style={{ background: `rgba(${VIOLET}, ${(0.08 + 0.72 * (v / model.max)).toFixed(3)})` }}>
                          {fmt(v)}
                        </td>
                      ))}
                    </tr>
                  ))}
                  {useTfidf && (
                    <tr>
                      <td className="pr-2 pt-1 text-[11px] text-foreground/60">idf</td>
                      {model.weights.map((w, j) => (
                        <td key={j} className="px-1.5 pt-1 text-center font-mono text-[11px] text-foreground/60">
                          {w.toFixed(2)}
                        </td>
                      ))}
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <p className="mt-1.5 text-xs text-foreground/60">
              {useTfidf ? "A word that appears in every sentence gets idf ln(1) = 0 and disappears." : "Word order is lost: only the counts remain."}
            </p>
          </div>

          <div className="min-w-0">
            <div className="mb-1.5 text-sm text-foreground/80">Cosine similarity</div>
            <div className="overflow-x-auto rounded-lg bg-inset p-2">
              <table className="border-collapse" data-testid="bow-sims">
                <thead>
                  <tr>
                    <th />
                    {model.sims.map((_, j) => (
                      <th key={j} className="px-1.5 pb-1 font-mono text-xs font-normal text-foreground/60">
                        S{j + 1}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {model.sims.map((row, i) => (
                    <tr key={i}>
                      <td className="pr-2 font-mono text-xs text-foreground/60">S{i + 1}</td>
                      {row.map((v, j) => (
                        <td key={j} className={`${cell} min-w-11`} style={{ background: v === null ? undefined : `rgba(${CYAN}, ${(0.06 + 0.6 * v).toFixed(3)})` }}>
                          {v === null ? "–" : v.toFixed(2)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-1.5 text-xs text-foreground/60">1 means the same word mix, 0 means no shared word. A dash means an empty sentence.</p>
          </div>
        </div>

        <div className="rounded-xl border border-border p-4">
          <div className="mb-2 text-sm font-semibold">A tiny spam filter: nearest centroid</div>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="min-w-0 space-y-2 text-xs text-foreground/70">
              <p>
                It averages the word vectors of 6 spam and 6 normal (ham) messages into two centroids, then compares your message with both. Stop words are removed.
              </p>
              <details>
                <summary className="cursor-pointer text-foreground/80">Show the 12 training messages</summary>
                <ul className="mt-1 space-y-0.5">
                  {SPAM.map((t) => (
                    <li key={t}>
                      <span className="font-semibold text-pink-400">spam</span> {t}
                    </li>
                  ))}
                  {HAM.map((t) => (
                    <li key={t}>
                      <span className="font-semibold text-emerald-400">ham</span> {t}
                    </li>
                  ))}
                </ul>
              </details>
            </div>
            <div className="min-w-0 space-y-2">
              <input
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full rounded-md border border-border bg-background/60 px-2 py-1.5 text-sm"
                aria-label="Your message"
                placeholder="Type a message"
                data-testid="bow-message"
              />
              <div className="grid grid-cols-2 gap-2 text-center">
                {(["spam", "ham"] as const).map((c) => (
                  <div key={c} className={`rounded-lg p-2 ${result.label === c ? (c === "spam" ? "bg-pink-500/20 ring-1 ring-pink-400" : "bg-emerald-500/20 ring-1 ring-emerald-400") : "bg-inset"}`}>
                    <div className="text-[11px] text-foreground/60">similarity to {c}</div>
                    <div className="font-mono text-lg">{result[c] === null ? "–" : result[c]!.toFixed(2)}</div>
                  </div>
                ))}
              </div>
              <p className="text-sm" data-testid="bow-verdict" aria-live="polite">
                {result.label === null ? (
                  "No word of this message is in the filter's vocabulary, so it cannot decide."
                ) : (
                  <>
                    Verdict: <b>{result.label}</b>. Words it knows: {result.known.join(", ")}.
                  </>
                )}
                {result.unknown.length > 0 && <span className="text-foreground/60"> Ignored (never seen): {result.unknown.join(", ")}.</span>}
              </p>
            </div>
          </div>
        </div>
      </div>
    </DemoFrame>
  );
}
