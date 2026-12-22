"use client";

import { useMemo, useState } from "react";
import { DemoFrame, Slider, Button } from "./ui";
import { IMAGES, FEATURES, encodeText, cosine, softmax } from "./ovd23/clipToy";
import { ToyIcon } from "./ovd23/icons";

const DEFAULT_PROMPTS = ["cat", "dog", "car", "bicycle", "apple", "cup"];
const QUICK = ["truck", "pet", "big vehicle", "fruit", "red car", "forklift"];
const MAX_PROMPTS = 8;

const fmt = (x: number) => x.toFixed(2);
const pct = (x: number) => (x >= 0.995 ? "100%" : x < 0.001 ? "0%" : `${(x * 100).toFixed(1)}%`);

/** CLIP-style zero-shot classification with hand-made embeddings and a toy text encoder. */
export function ClipMatchDemo() {
  const [prompts, setPrompts] = useState<string[]>(DEFAULT_PROMPTS);
  const [tau, setTau] = useState(0.1);
  const [sel, setSel] = useState(4);
  const [draft, setDraft] = useState("");

  const encoded = useMemo(() => prompts.map((p) => encodeText(p)), [prompts]);
  const sims = useMemo(() => IMAGES.map((im) => encoded.map((e) => cosine(im.emb, e.emb))), [encoded]);
  const probs = useMemo(() => sims.map((row) => softmax(row.map((s) => s / tau))), [sims, tau]);
  const best = probs.map((row) => (row.length ? row.indexOf(Math.max(...row)) : -1));

  const add = (raw: string) => {
    const p = raw.trim().toLowerCase().replace(/\s+/g, " ");
    if (!p || prompts.includes(p) || prompts.length >= MAX_PROMPTS) return;
    setPrompts([...prompts, p]);
    setDraft("");
  };
  const remove = (i: number) => setPrompts(prompts.filter((_, j) => j !== i));

  const unknown = encoded.flatMap((e, i) => (e.unknown.length ? [`"${prompts[i]}": ${e.unknown.join(", ")}`] : []));
  const empty = encoded.flatMap((e, i) => (e.known.length === 0 ? [prompts[i]] : []));
  const im = IMAGES[sel];
  const k = prompts.length;

  return (
    <DemoFrame
      title="Match images and words, CLIP style"
      subtitle="Each drawing has an example image embedding with 8 named features, chosen by hand. A toy text encoder turns each prompt into a vector by looking its words up in a small table. Similarity, softmax and temperature work as in CLIP."
    >
      <div className="space-y-4">
        <div>
          <p className="mb-2 text-sm font-medium text-foreground/80">Class prompts ({k} of at most {MAX_PROMPTS})</p>
          <div className="flex flex-wrap gap-2">
            {prompts.map((p, i) => (
              <span key={p} className="inline-flex items-center gap-1 rounded-full border border-accent/50 bg-accent/10 py-0.5 pr-1 pl-3 text-sm">
                {p}
                <button
                  type="button"
                  onClick={() => remove(i)}
                  className="grid h-5 w-5 place-items-center rounded-full text-foreground/60 hover:bg-soft-strong hover:text-foreground"
                  aria-label={`Remove ${p}`}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") add(draft);
              }}
              placeholder="type a class name"
              aria-label="New class prompt"
              className="w-44 min-w-0 rounded-lg border border-border bg-background/60 px-3 py-1.5 text-sm"
            />
            <Button primary onClick={() => add(draft)} disabled={!draft.trim() || k >= MAX_PROMPTS}>
              Add
            </Button>
            <Button onClick={() => setPrompts(DEFAULT_PROMPTS)}>Reset</Button>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-foreground/60">Try:</span>
            {QUICK.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => add(q)}
                disabled={prompts.includes(q) || k >= MAX_PROMPTS}
                className="rounded-md border border-border bg-soft px-2 py-0.5 text-foreground/85 hover:bg-soft-strong disabled:opacity-40"
              >
                + {q}
              </button>
            ))}
          </div>
          {(unknown.length > 0 || empty.length > 0) && (
            <p className="mt-2 text-xs text-foreground/70">
              {unknown.length > 0 && <>The toy encoder does not know these words and skips them: {unknown.join("; ")}. </>}
              {empty.length > 0 && <>No known word in {empty.map((p) => `"${p}"`).join(", ")}, so its vector is all zeros and its similarity is 0. Real CLIP knows almost any word.</>}
            </p>
          )}
        </div>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_17rem]">
          <div className="min-w-0">
            <p className="mb-2 text-sm text-foreground/80">Cosine similarity of each image (row) with each prompt (column). The ring marks the top match.</p>
            {k === 0 ? (
              <p className="rounded-lg border border-border p-4 text-sm text-foreground/70">Add at least one prompt.</p>
            ) : (
              <div className="grid gap-1" style={{ gridTemplateColumns: `3.2rem repeat(${k}, minmax(0, 1fr))` }} data-testid="clip-heatmap">
                <span />
                {prompts.map((p) => (
                  <span key={p} className="truncate pb-1 text-center text-[11px] font-medium text-foreground/80" title={p}>
                    {p}
                  </span>
                ))}
                {IMAGES.map((img, r) => (
                  <Row key={img.id} r={r} selected={r === sel} onSelect={setSel} sims={sims[r]} best={best[r]} id={img.id} name={img.name} />
                ))}
              </div>
            )}
            <div className="mt-4">
              <Slider label="Temperature τ" value={tau} min={0.02} max={1} step={0.01} onChange={setTau} />
              <p className="mt-1 text-xs text-foreground/60">Probabilities are softmax(similarity / τ) over the prompts. Small τ: the best match takes almost everything.</p>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-background/40 p-3" data-testid="clip-selected">
            <div className="flex items-center gap-3">
              <ToyIcon id={im.id} size={56} className="shrink-0 text-foreground" />
              <div className="min-w-0">
                <p className="text-sm font-semibold">Image: {im.name}</p>
                <p className="text-xs text-foreground/70">
                  Top match:{" "}
                  <b className="text-foreground" data-testid="clip-top">
                    {best[sel] >= 0 ? prompts[best[sel]] : "none"}
                  </b>
                  {best[sel] >= 0 && <> ({pct(probs[sel][best[sel]])})</>}
                </p>
              </div>
            </div>
            <ul className="mt-3 space-y-1.5">
              {prompts.map((p, j) => (
                <li key={p} className="text-xs">
                  <div className="flex justify-between gap-2">
                    <span className={`truncate ${j === best[sel] ? "font-semibold text-foreground" : "text-foreground/75"}`}>{p}</span>
                    <span className="font-mono text-foreground/80">{pct(probs[sel][j])}</span>
                  </div>
                  <div className="mt-0.5 h-2 overflow-hidden rounded-full bg-foreground/10">
                    <div className="h-full rounded-full" style={{ width: `${(probs[sel][j] * 100).toFixed(1)}%`, background: j === best[sel] ? "#22d3ee" : "#7c5cff" }} />
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[11px] leading-snug text-foreground/60">
              Example embedding:{" "}
              {FEATURES.flatMap((f, i) => (im.emb[i] ? [`${f} ${im.emb[i]}`] : [])).join(", ")}
            </p>
          </div>
        </div>
      </div>
    </DemoFrame>
  );
}

function Row({ r, selected, onSelect, sims, best, id, name }: { r: number; selected: boolean; onSelect: (r: number) => void; sims: number[]; best: number; id: string; name: string }) {
  return (
    <>
      <button
        type="button"
        onClick={() => onSelect(r)}
        aria-pressed={selected}
        aria-label={`Select the ${name} image`}
        className={`flex items-center justify-center rounded-md border ${selected ? "border-accent-2 bg-accent-2/15" : "border-transparent hover:bg-soft-strong"}`}
      >
        <ToyIcon id={id} size={34} className="text-foreground" />
      </button>
      {sims.map((s, j) => (
        <div
          key={j}
          onClick={() => onSelect(r)}
          className={`grid min-h-9 cursor-pointer place-items-center rounded-md font-mono text-[11px] text-foreground sm:text-xs ${j === best ? "ring-2 ring-accent-2 ring-inset" : ""}`}
          style={{ background: `rgba(124, 92, 255, ${(0.06 + 0.7 * Math.max(0, s)).toFixed(3)})` }}
        >
          {fmt(s)}
        </div>
      ))}
    </>
  );
}
