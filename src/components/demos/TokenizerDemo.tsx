"use client";

import { useState } from "react";
import { DemoFrame, Slider, Button } from "./ui";
import { BPE, encode, tokenLabel } from "./llm/bpe";

// Semi-transparent saturated colors: readable with the normal text color in both themes.
const CHIP_COLORS = [
  "rgba(56, 189, 248, 0.28)",
  "rgba(244, 114, 182, 0.28)",
  "rgba(250, 204, 21, 0.30)",
  "rgba(52, 211, 153, 0.28)",
  "rgba(167, 139, 250, 0.32)",
  "rgba(251, 146, 60, 0.30)",
];

const MAX_MERGES = BPE.merges.length;

const PRESETS = [
  "The cat learns about machine learning in the city.",
  "Tokenization is unbelievably useful.",
  "My kitten explores Paris in 2026!",
  "Grüße aus Köln 🐈",
];

export function TokenizerDemo({
  initialText = PRESETS[0],
  initialMerges = Math.min(120, MAX_MERGES),
}: {
  initialText?: string;
  initialMerges?: number;
}) {
  const [text, setText] = useState(initialText);
  const [n, setN] = useState(Math.max(0, Math.min(MAX_MERGES, Math.round(initialMerges))));

  const ids = encode(text, n);
  const chars = Array.from(text).length;
  const recent = BPE.merges.slice(0, n).reverse();

  return (
    <DemoFrame
      title="Byte-pair encoding, step by step"
      subtitle="This tokenizer learned its merges from a few paragraphs about machine learning, cats and cities. Move the slider to use more merges, and type your own text."
    >
      <div data-demo="tokenizer" className="grid gap-6 md:grid-cols-[1fr_260px]">
        <div className="min-w-0 space-y-4">
          <Slider
            label="Number of merges"
            value={n}
            min={0}
            max={MAX_MERGES}
            step={1}
            onChange={(v) => setN(Math.round(v))}
            format={(v) => `${Math.round(v)}`}
          />
          <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-foreground/70">
            <span>
              Vocabulary: 256 bytes + {n} merges = <span className="font-mono text-accent-2">{256 + n}</span> tokens
            </span>
          </div>

          <label className="block">
            <span className="mb-1 block text-sm text-foreground/80">Your text</span>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value.slice(0, 400))}
              rows={2}
              spellCheck={false}
              className="w-full resize-y rounded-lg border border-border bg-inset px-3 py-2 font-mono text-sm text-foreground outline-none focus:ring-2 focus:ring-accent"
            />
          </label>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <Button key={p} onClick={() => setText(p)}>
                {p.length > 26 ? `${p.slice(0, 24)}…` : p}
              </Button>
            ))}
          </div>

          <div className="rounded-lg bg-inset p-3">
            <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2 text-sm">
              <span className="text-foreground/70">Tokens (id below each piece, ␣ is a space)</span>
              <span>
                <span className="font-mono text-accent-2">{chars}</span> characters →{" "}
                <span className="font-mono text-accent-2">{ids.length}</span> tokens
                {ids.length > 0 && (
                  <span className="text-foreground/60"> ({(chars / ids.length).toFixed(1)} characters per token)</span>
                )}
              </span>
            </div>
            <div className="flex flex-wrap gap-1" data-testid="tokens">
              {ids.length === 0 && <span className="text-sm text-foreground/50">Type something above.</span>}
              {ids.map((id, i) => (
                <span
                  key={i}
                  className="flex flex-col items-center rounded-md px-1.5 py-0.5"
                  style={{ background: CHIP_COLORS[i % CHIP_COLORS.length] }}
                  title={`token id ${id}`}
                >
                  <span className="whitespace-pre font-mono text-sm text-foreground">{tokenLabel(id)}</span>
                  <span className="font-mono text-[10px] text-foreground/60">{id}</span>
                </span>
              ))}
            </div>
          </div>
          <p className="text-xs text-foreground/60">
            Ids 0 to 255 are single bytes. Every merge adds one new id, starting at 256. Words from the training text become
            one token after enough merges. Other words split into smaller pieces. Letters outside plain English, such as ü or
            an emoji, fall back to raw bytes, shown like &lt;c3&gt;. Real tokenizers work the same way on bytes, but learn
            tens of thousands of merges from far more text.
          </p>
        </div>

        <div className="min-w-0">
          <div className="mb-2 text-sm text-foreground/70">Learned merges, newest first</div>
          <ol className="max-h-80 space-y-0.5 overflow-y-auto rounded-lg bg-inset p-2 font-mono text-xs md:max-h-[26rem]">
            {recent.length === 0 && (
              <li className="font-sans text-sm text-foreground/50">No merges yet: every character is its own token.</li>
            )}
            {recent.map((m, i) => (
              <li
                key={m.id}
                className={`flex items-center gap-1.5 rounded px-1.5 py-0.5 ${i === 0 ? "bg-soft-strong" : ""}`}
              >
                <span className="w-8 shrink-0 text-right text-foreground/50">{m.id - 255}.</span>
                <span className="whitespace-pre">
                  {tokenLabel(m.a)} + {tokenLabel(m.b)}
                </span>
                <span className="text-foreground/50">→</span>
                <span className="whitespace-pre text-accent-2">{tokenLabel(m.id)}</span>
                <span className="ml-auto shrink-0 text-foreground/50" title="how often this pair appeared">
                  ×{m.count}
                </span>
              </li>
            ))}
          </ol>
          <p className="mt-2 text-xs text-foreground/60">
            Each step merges the most frequent pair of neighbouring tokens. ×50 means the pair appeared 50 times.
          </p>
        </div>
      </div>
    </DemoFrame>
  );
}
