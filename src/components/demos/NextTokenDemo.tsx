"use client";

import { useRef, useState } from "react";
import { DemoFrame, Slider, Button, seeded } from "./ui";
import { VOCAB, distribution, isKnown, predict, sample, words } from "./llm/ngram";

const PROMPTS = ["the cat", "once upon a time", "the dog likes", "in the morning", "the girl reads"];
const MAX_NEW = 120;
const K_OFF = 21;

const pct = (p: number) => (p >= 0.9995 ? "100" : p < 0.001 ? "<0.1" : (p * 100).toFixed(1));
const isPunct = (w: string) => /^[.,!?]$/.test(w);

function newRng(seed: number) {
  const g = seeded(seed);
  g(); // the first number barely changes between nearby seeds, so skip it
  return g;
}

type Step = { ctxLen: number; chosen: number; r: number | null };

export function NextTokenDemo({
  initialPrompt = PROMPTS[0],
  initialSeed = 1,
}: {
  initialPrompt?: string;
  initialSeed?: number;
}) {
  const [prompt, setPrompt] = useState(initialPrompt);
  const [generated, setGenerated] = useState<string[]>([]);
  const [fresh, setFresh] = useState(0);
  const [last, setLast] = useState<Step | null>(null);
  const [T, setT] = useState(1);
  const [k, setK] = useState(K_OFF);
  const [p, setP] = useState(1);
  const [seed, setSeed] = useState(Math.max(1, Math.min(50, Math.round(initialSeed))));
  const rng = useRef<{ seed: number; next: () => number } | null>(null);

  const promptTokens = words(prompt);
  const all = [...promptTokens, ...generated];
  const settings = { temperature: T, topK: k === K_OFF ? null : k, topP: p >= 1 ? null : p };
  const ctx = last ? all.slice(0, last.ctxLen) : all;
  const pred = predict(ctx);
  const d = distribution(pred.probs, settings);
  const top = d.order.slice(0, 10);
  const rest = d.order.slice(10).reduce((s, i) => s + d.final[i], 0);
  const a = ctx.length >= 2 ? ctx[ctx.length - 2] : null;
  const b = ctx.length >= 1 ? ctx[ctx.length - 1] : null;
  const full = generated.length >= MAX_NEW;

  const restart = () => {
    setGenerated([]);
    setFresh(0);
    setLast(null);
    rng.current = null;
  };

  const run = (n: number, greedy: boolean) => {
    if (!rng.current || rng.current.seed !== seed) rng.current = { seed, next: newRng(seed) };
    const next = rng.current.next;
    const out = [...promptTokens, ...generated];
    let step: Step | null = null;
    let added = 0;
    for (let i = 0; i < n && generated.length + added < MAX_NEW; i++) {
      const dist = distribution(predict(out).probs, settings);
      const r = greedy ? null : next();
      const chosen = r === null ? dist.order[0] : sample(dist, r);
      step = { ctxLen: out.length, chosen, r };
      out.push(VOCAB[chosen]);
      added++;
    }
    setGenerated(out.slice(promptTokens.length));
    setFresh(added);
    setLast(step);
  };

  const change = <V,>(set: (v: V) => void) => (v: V) => {
    set(v);
    setLast(null);
  };

  const shown: string[] = [];
  for (let i = 0; i < all.length; i++) {
    const w = all[i];
    const cap = i === 0 || /^[.!?]$/.test(all[i - 1]);
    shown.push((i > 0 && !isPunct(w) ? " " : "") + (cap ? w.charAt(0).toUpperCase() + w.slice(1) : w));
  }
  const firstFresh = all.length - fresh;
  const lookStart = all.length - 2;

  return (
    <DemoFrame
      title="A tiny language model writes, one word at a time"
      subtitle="This model counted which words follow which in about 400 words of simple sentences. It predicts the next word from the last two words. Pick a prompt, then add words one at a time."
    >
      <div data-demo="next-token" className="space-y-4">
        <div className="flex flex-wrap items-end gap-2">
          <label className="block min-w-[12rem] flex-1">
            <span className="mb-1 block text-sm text-foreground/80">Prompt</span>
            <input
              value={prompt}
              onChange={(e) => {
                setPrompt(e.target.value.slice(0, 80));
                restart();
              }}
              spellCheck={false}
              className="w-full rounded-lg border border-border bg-inset px-3 py-1.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-accent"
            />
          </label>
          {PROMPTS.map((x) => (
            <Button
              key={x}
              onClick={() => {
                setPrompt(x);
                restart();
              }}
            >
              {x}
            </Button>
          ))}
        </div>

        <div className="min-h-[4.5rem] rounded-lg bg-inset px-4 py-3 text-lg leading-relaxed" data-testid="generated">
          {all.length === 0 && <span className="text-sm text-foreground/50">Type a prompt or start from nothing.</span>}
          {shown.map((t, i) => {
            const isNew = i >= firstFresh && fresh > 0;
            const unknown = i < promptTokens.length && !isKnown(all[i]);
            return (
              <span
                key={i}
                className={`${i >= promptTokens.length ? "text-accent-2" : ""} ${unknown ? "underline decoration-dotted decoration-red-400" : ""}`}
                title={unknown ? "not in the training text" : undefined}
              >
                {t.startsWith(" ") ? " " : ""}
                <span
                  className={`${isNew ? "rounded bg-accent/25 px-0.5" : ""} ${!last && i >= lookStart ? "border-b-2 border-accent" : ""}`}
                >
                  {t.trimStart()}
                </span>
              </span>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button primary onClick={() => run(1, false)} disabled={full}>
            Next token
          </Button>
          <Button onClick={() => run(20, false)} disabled={full}>
            Generate 20
          </Button>
          <Button onClick={() => run(20, true)} disabled={full}>
            Greedy
          </Button>
          <Button onClick={restart}>Reset</Button>
          <span className="text-xs text-foreground/60">
            Greedy adds 20 words, always the most likely one. Added words are colored, and the newest are highlighted.
          </span>
        </div>

        <div className="grid gap-6 md:grid-cols-[1fr_260px]">
          <div className="min-w-0">
            <div className="mb-2 text-sm text-foreground/70">
              {last ? (
                <>
                  Step just taken. The model saw{" "}
                  <span className="font-semibold text-foreground">{ctx.slice(-2).join(" ") || "nothing"}</span>
                  {last.r === null ? (
                    <> and greedy took the most likely word, </>
                  ) : (
                    <>
                      , drew the random number <span className="font-mono text-accent-2">{last.r.toFixed(2)}</span> and picked{" "}
                    </>
                  )}
                  <span className="font-semibold text-accent-2">{VOCAB[last.chosen]}</span>.
                </>
              ) : (
                <>
                  Next word after <span className="font-semibold text-foreground">{ctx.slice(-2).join(" ") || "nothing"}</span>{" "}
                  (top 10 of {VOCAB.length} words)
                </>
              )}
            </div>
            <div className="space-y-1">
              {top.map((i) => {
                const cut = d.final[i] === 0;
                const chosen = last?.chosen === i;
                return (
                  <div
                    key={i}
                    className={`flex items-center gap-2 rounded-md px-1.5 py-0.5 ${chosen ? "bg-soft-strong ring-2 ring-accent-2" : ""}`}
                  >
                    <span className={`w-14 shrink-0 truncate text-sm ${cut ? "text-foreground/40" : ""}`}>{VOCAB[i]}</span>
                    <span className="relative h-5 flex-1 overflow-hidden rounded bg-soft">
                      <span
                        className="absolute inset-y-0 left-0 rounded bg-accent transition-[width] duration-300 ease-out"
                        style={{ width: `${(d.final[i] * 100).toFixed(2)}%` }}
                      />
                    </span>
                    <span
                      className={`w-12 shrink-0 text-right font-mono text-xs ${cut ? "text-foreground/40 line-through" : ""}`}
                      title={cut ? "probability before top-k and top-p" : undefined}
                    >
                      {pct(cut ? d.tempered[i] : d.final[i])}%
                    </span>
                    <span className={`w-11 shrink-0 text-[10px] font-semibold uppercase ${chosen ? "text-accent-2" : "text-foreground/40"}`}>
                      {chosen ? "picked" : cut ? "cut" : ""}
                    </span>
                  </div>
                );
              })}
            </div>
            <p className="mt-2 text-xs text-foreground/60">
              The other {VOCAB.length - 10} words share {pct(rest)}%. Top-k and top-p keep {d.kept} words, and the
              crossed-out values were cut.{" "}
              {a !== null && pred.triSeen > 0
                ? `The training text contains "${a} ${b}" ${pred.triSeen} times.`
                : b !== null && pred.biSeen > 0
                  ? `The model never saw "${a ?? ""} ${b}" together, so it leans on the last word alone.`
                  : "With no known last word, the model falls back on how often each word appears."}
            </p>
          </div>

          <div className="space-y-3">
            <Slider label="Temperature" value={T} min={0.1} max={2} step={0.05} onChange={change(setT)} format={(v) => v.toFixed(2)} />
            <Slider
              label="Top-k"
              value={k}
              min={1}
              max={K_OFF}
              step={1}
              onChange={change((v: number) => setK(Math.round(v)))}
              format={(v) => (v >= K_OFF ? "off" : `${Math.round(v)}`)}
            />
            <Slider
              label="Top-p"
              value={p}
              min={0.1}
              max={1}
              step={0.05}
              onChange={change(setP)}
              format={(v) => (v >= 1 ? "off" : v.toFixed(2))}
            />
            <Slider
              label="Seed"
              value={seed}
              min={1}
              max={50}
              step={1}
              onChange={(v) => {
                setSeed(Math.round(v));
                rng.current = null;
              }}
              format={(v) => `${Math.round(v)}`}
            />
            <p className="text-xs text-foreground/60">
              The same seed, prompt and settings always give the same text after Reset. Top-k keeps the k most likely words.
              Top-p keeps the most likely words until their probabilities add up to p.
            </p>
          </div>
        </div>
        <p className="rounded-lg bg-soft px-3 py-2 text-sm text-foreground/70">
          Real LLMs use a transformer that looks at thousands of tokens, not just the last one or two words.
        </p>
      </div>
    </DemoFrame>
  );
}
