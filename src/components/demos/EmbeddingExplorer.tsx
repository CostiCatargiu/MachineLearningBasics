"use client";

import { useMemo, useState } from "react";
import { DemoFrame, Slider, Button } from "./ui";
import {
  DIMS,
  GROUPS,
  WORDS,
  POINTS,
  PRESETS,
  analogy,
  indexOf,
  nearest,
  project,
  type GroupId,
} from "./nlp/embeddings";

const W = 640;
const H = 400;
const PAD = 24;

type View = "all" | GroupId;
type Frame = { cx: number; cy: number; scale: number };
type Label = { x: number; y: number; w: number; h: number };

const groupColor = Object.fromEntries(GROUPS.map((g) => [g.id, g.color])) as Record<GroupId, string>;
const groupLabel = Object.fromEntries(GROUPS.map((g) => [g.id, g.label])) as Record<GroupId, string>;

const r1 = (v: number) => Math.round(v * 10) / 10;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const fmt = (v: number) => v.toFixed(2);

// Same scale on both axes, so the map is not stretched. Zoomed views show one group.
function frameFor(view: View): Frame {
  const idx = WORDS.map((_, i) => i).filter((i) => view === "all" || WORDS[i].group === view);
  const xs = idx.map((i) => POINTS[i][0]);
  const ys = idx.map((i) => POINTS[i][1]);
  const x0 = Math.min(...xs);
  const x1 = Math.max(...xs);
  const y0 = Math.min(...ys);
  const y1 = Math.max(...ys);
  const spanX = Math.max(x1 - x0, 0.3) * 1.25;
  const spanY = Math.max(y1 - y0, 0.3) * 1.3;
  const scale = Math.min((W - 2 * PAD) / spanX, (H - 2 * PAD) / spanY);
  return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, scale };
}

const toPx = (f: Frame, x: number, y: number) =>
  [r1(W / 2 + (x - f.cx) * f.scale), r1(H / 2 - (y - f.cy) * f.scale)] as const;

const inside = ([x, y]: readonly [number, number]) => x >= 0 && x <= W && y >= 0 && y <= H;

// Words of one group sit close together, so labels are pushed apart until they stop overlapping.
function placeLabels(px: (readonly [number, number])[]): (Label | null)[] {
  const ids = WORDS.map((_, i) => i).filter((i) => inside(px[i]));
  const L = ids.map((i) => ({ x: px[i][0], y: px[i][1] - 11, w: WORDS[i].word.length * 6.3 + 4, h: 13 }));
  for (let it = 0; it < 300; it++) {
    for (let a = 0; a < L.length; a++) {
      for (let b = a + 1; b < L.length; b++) {
        const A = L[a];
        const B = L[b];
        const ox = (A.w + B.w) / 2 + 2 - Math.abs(A.x - B.x);
        const oy = (A.h + B.h) / 2 + 1 - Math.abs(A.y - B.y);
        if (ox > 0 && oy > 0) {
          if (oy < ox) {
            const d = A.y === B.y ? -1 : Math.sign(A.y - B.y);
            A.y += (d * oy) / 2;
            B.y -= (d * oy) / 2;
          } else {
            const d = A.x === B.x ? -1 : Math.sign(A.x - B.x);
            A.x += (d * ox) / 2;
            B.x -= (d * ox) / 2;
          }
        }
      }
    }
    L.forEach((l, k) => {
      const [x, y] = px[ids[k]];
      l.x += (x - l.x) * 0.03;
      l.y += (y - 11 - l.y) * 0.03;
      // Keep labels off every dot, so no word hides another.
      for (const i of ids) {
        const [dx, dy] = px[i];
        const ox = l.w / 2 + 5 - Math.abs(l.x - dx);
        const oy = l.h / 2 + 5 - Math.abs(l.y - dy);
        if (ox > 0 && oy > 0) {
          if (oy < ox) l.y += (l.y <= dy ? -1 : 1) * oy;
          else l.x += (l.x <= dx ? -1 : 1) * ox;
        }
      }
      l.x = clamp(l.x, l.w / 2 + 2, W - l.w / 2 - 2);
      l.y = clamp(l.y, 10, H - 6);
    });
  }
  const out: (Label | null)[] = WORDS.map(() => null);
  ids.forEach((i, k) => (out[i] = { ...L[k], x: r1(L[k].x), y: r1(L[k].y) }));
  return out;
}

const VIEWS: View[] = ["all", ...GROUPS.map((g) => g.id)];
const LAYOUT = Object.fromEntries(
  VIEWS.map((v) => {
    const frame = frameFor(v);
    const px = POINTS.map(([x, y]) => toPx(frame, x, y));
    return [v, { frame, px, labels: placeLabels(px) }];
  }),
) as Record<View, { frame: Frame; px: (readonly [number, number])[]; labels: (Label | null)[] }>;

function ArrowLine({
  from,
  to,
  color,
  dashed,
}: {
  from: readonly [number, number];
  to: readonly [number, number];
  color: string;
  dashed?: boolean;
}) {
  const len = Math.hypot(to[0] - from[0], to[1] - from[1]);
  if (len < 1) return null;
  const ux = (to[0] - from[0]) / len;
  const uy = (to[1] - from[1]) / len;
  const hl = Math.min(12, len);
  const bx = to[0] - ux * hl;
  const by = to[1] - uy * hl;
  return (
    <g pointerEvents="none">
      <line
        x1={from[0]}
        y1={from[1]}
        x2={bx}
        y2={by}
        stroke={color}
        strokeWidth={3}
        strokeDasharray={dashed ? "7 4" : undefined}
        strokeLinecap="round"
      />
      <polygon
        points={`${to[0]},${to[1]} ${bx - uy * 6},${by + ux * 6} ${bx + uy * 6},${by - ux * 6}`}
        fill={color}
      />
    </g>
  );
}

function WordSelect({ value, onChange, label }: { value: number; onChange: (i: number) => void; label: string }) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="rounded-md border border-border bg-panel px-2 py-1 font-mono text-sm text-foreground"
    >
      {GROUPS.map((g) => (
        <optgroup key={g.id} label={g.label}>
          {WORDS.map((w, i) =>
            w.group === g.id ? (
              <option key={w.word} value={i}>
                {w.word}
              </option>
            ) : null,
          )}
        </optgroup>
      ))}
    </select>
  );
}

/** Zoom to the group when the whole analogy lives inside it, otherwise show everything. */
function viewFor(a: number, b: number, c: number): View {
  const g = WORDS[a].group;
  return WORDS[b].group === g && WORDS[c].group === g ? g : "all";
}

export function EmbeddingExplorer() {
  const [selected, setSelected] = useState<number | null>(null);
  const [k, setK] = useState(5);
  const [a, setA] = useState(indexOf("king"));
  const [b, setB] = useState(indexOf("man"));
  const [c, setC] = useState(indexOf("woman"));
  const [showArrows, setShowArrows] = useState(true);
  const [view, setView] = useState<View>("all");

  const { frame, px, labels } = LAYOUT[view];

  const neighbours = useMemo(
    () => (selected === null ? [] : nearest(WORDS[selected].vec, k, [selected])),
    [selected, k],
  );

  const result = useMemo(() => {
    const vec = analogy(WORDS[a].vec, WORDS[b].vec, WORDS[c].vec);
    return { xy: project(vec), top: nearest(vec, 4, [a, b, c]) };
  }, [a, b, c]);
  const rp = toPx(frame, result.xy[0], result.xy[1]);
  const resultPx = [clamp(rp[0], 6, W - 6), clamp(rp[1], 6, H - 6)] as const;

  const answer = result.top[0];
  const neighbourSet = new Set(neighbours.map((n) => n.i));
  const analogySet = new Set(showArrows ? [a, b, c, answer.i] : []);
  const focus = selected !== null;

  const setAnalogy = (na: number, nb: number, nc: number) => {
    setA(na);
    setB(nb);
    setC(nc);
    setShowArrows(true);
    setView(viewFor(na, nb, nc));
  };

  const sel = selected === null ? null : { ...WORDS[selected], i: selected };
  const bigDims = sel ? DIMS.map((d, j) => ({ d, v: sel.vec[j] })).filter((x) => Math.abs(x.v) >= 0.3) : [];

  return (
    <DemoFrame
      title="Words as vectors"
      subtitle="Each word is a list of numbers. Similar words get similar numbers, so they land close together on the map. Click a word to see its nearest neighbours."
    >
      <div data-demo="embedding-explorer" className="space-y-4">
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="mr-1 text-foreground/60">Zoom:</span>
          {VIEWS.map((v) => {
            const g = GROUPS.find((x) => x.id === v);
            return (
              <button
                key={v}
                onClick={() => setView(v)}
                aria-pressed={view === v}
                className={`flex items-center gap-1.5 rounded-md px-2 py-1 font-medium ${
                  view === v ? "bg-accent text-white" : "bg-soft text-foreground/70 hover:bg-soft-strong"
                }`}
              >
                {g && <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: g.color }} />}
                {g ? g.label : "All words"}
              </button>
            );
          })}
        </div>

        <div className="overflow-x-auto rounded-lg">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="w-full min-w-[540px] rounded-lg bg-inset text-foreground"
            role="group"
            aria-label="2D map of word vectors"
          >
            <rect x={0} y={0} width={W} height={H} fill="transparent" onClick={() => setSelected(null)} />
            <text x={W - 8} y={H - 8} fontSize={10} textAnchor="end" fill="currentColor" fillOpacity={0.45}>
              {view === "all" ? "" : `Zoomed in on ${groupLabel[view].toLowerCase()}. `}
              {`2D view of ${DIMS.length} numbers per word (PCA)`}
            </text>
            {view === "all" && (
              <text x={10} y={18} fontSize={11} fill="currentColor" fillOpacity={0.55}>
                Words crowd together here. Zoom in on a group to read them all.
              </text>
            )}

            {sel &&
              neighbours.map((n) => (
                <line
                  key={n.i}
                  x1={px[sel.i][0]}
                  y1={px[sel.i][1]}
                  x2={px[n.i][0]}
                  y2={px[n.i][1]}
                  stroke="currentColor"
                  strokeOpacity={0.2 + 0.5 * Math.max(0, n.sim)}
                  strokeWidth={1.5}
                  pointerEvents="none"
                />
              ))}

            {/* Analogy: B to A, and C to the result, are the same step */}
            {showArrows && (
              <g pointerEvents="none">
                <ArrowLine from={px[b]} to={px[a]} color="#7c5cff" />
                <ArrowLine from={px[c]} to={resultPx} color="#fbbf24" dashed />
                <line
                  x1={resultPx[0]}
                  y1={resultPx[1]}
                  x2={px[answer.i][0]}
                  y2={px[answer.i][1]}
                  stroke="#fbbf24"
                  strokeOpacity={0.8}
                  strokeDasharray="2 3"
                />
                <rect
                  x={resultPx[0] - 5}
                  y={resultPx[1] - 5}
                  width={10}
                  height={10}
                  transform={`rotate(45 ${resultPx[0]} ${resultPx[1]})`}
                  fill="#fbbf24"
                  stroke="currentColor"
                  strokeWidth={1}
                />
              </g>
            )}

            {WORDS.map((w, i) => {
              const l = labels[i];
              if (!l) return null;
              const far = Math.hypot(l.x - px[i][0], l.y + 4 - px[i][1]) > 14;
              return far ? (
                <line
                  key={`lead-${w.word}`}
                  x1={px[i][0]}
                  y1={px[i][1]}
                  x2={l.x}
                  y2={l.y + 3}
                  stroke="currentColor"
                  strokeOpacity={0.2}
                  pointerEvents="none"
                />
              ) : null;
            })}

            {WORDS.map((w, i) => {
              const isSel = i === selected;
              const isNb = neighbourSet.has(i);
              const isAn = analogySet.has(i);
              const strong = isSel || isNb || isAn;
              const dim = focus && !isSel && !isNb && !isAn;
              const l = labels[i];
              const toggle = () => setSelected(isSel ? null : i);
              return (
                <g
                  key={w.word}
                  onClick={toggle}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      toggle();
                    }
                  }}
                  role="button"
                  tabIndex={l ? 0 : -1}
                  aria-label={w.word}
                  aria-pressed={isSel}
                  className="cursor-pointer outline-none [&:focus-visible_text]:underline"
                  opacity={dim ? 0.35 : 1}
                >
                  <circle cx={px[i][0]} cy={px[i][1]} r={8} fill="transparent" />
                  <circle
                    cx={px[i][0]}
                    cy={px[i][1]}
                    r={isSel ? 7 : 5}
                    fill={groupColor[w.group]}
                    stroke={isSel || isAn ? "currentColor" : "none"}
                    strokeWidth={isSel ? 2.5 : 1.5}
                  />
                  {l && (
                    <>
                      <rect
                        x={l.x - l.w / 2}
                        y={l.y - 6}
                        width={l.w}
                        height={13}
                        fill="transparent"
                      />
                      <text
                        x={l.x}
                        y={l.y + 4}
                        textAnchor="middle"
                        fontSize={11.5}
                        fontWeight={strong ? 700 : 400}
                        fill="currentColor"
                        fillOpacity={strong ? 1 : 0.85}
                        className="stroke-panel"
                        strokeWidth={3}
                        strokeLinejoin="round"
                        style={{ paintOrder: "stroke" }}
                      >
                        {w.word}
                      </text>
                    </>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        <div className="rounded-lg bg-inset p-3 text-sm">
          {sel ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <div className="flex items-center gap-2">
                  <span className="inline-block h-3 w-3 rounded-full" style={{ background: groupColor[sel.group] }} />
                  <span className="text-lg font-semibold">{sel.word}</span>
                  <span className="text-xs text-foreground/60">{groupLabel[sel.group]}</span>
                </div>
                <div className="mt-2 text-xs text-foreground/60">Its largest numbers:</div>
                <div className="mt-1 flex flex-wrap gap-1">
                  {bigDims.map((x) => (
                    <span key={x.d} className="rounded bg-soft-strong px-1.5 py-0.5 font-mono text-xs">
                      {x.d} {fmt(x.v)}
                    </span>
                  ))}
                </div>
                <div className="mt-1 text-xs text-foreground/60">
                  The other {DIMS.length - bigDims.length} numbers are close to 0.
                </div>
                <div className="mt-3">
                  <Slider
                    label="Neighbours shown"
                    value={k}
                    min={1}
                    max={10}
                    step={1}
                    onChange={setK}
                    format={(v) => String(v)}
                  />
                </div>
              </div>
              <div>
                <div className="mb-1 text-xs text-foreground/60">Nearest words (cosine similarity, 1 = same direction)</div>
                <ol className="space-y-1">
                  {neighbours.map((n) => (
                    <li key={n.i} className="flex items-center gap-2">
                      <button onClick={() => setSelected(n.i)} className="w-20 truncate text-left hover:text-accent">
                        {WORDS[n.i].word}
                      </button>
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-soft-strong">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${(Math.max(0, n.sim) * 100).toFixed(1)}%`,
                            background: groupColor[WORDS[n.i].group],
                          }}
                        />
                      </div>
                      <span className="w-10 text-right font-mono text-xs text-accent-2">{fmt(n.sim)}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          ) : (
            <p className="text-foreground/60">Click a word on the map to see its numbers and its nearest words.</p>
          )}
        </div>

        <div className="rounded-lg border border-border bg-soft p-4">
          <div className="mb-3 text-sm font-semibold">Word arithmetic</div>
          <div className="flex flex-wrap items-center gap-2 text-lg">
            <WordSelect label="Word A" value={a} onChange={(v) => setAnalogy(v, b, c)} />
            <span className="font-mono">−</span>
            <WordSelect label="Word B" value={b} onChange={(v) => setAnalogy(a, v, c)} />
            <span className="font-mono">+</span>
            <WordSelect label="Word C" value={c} onChange={(v) => setAnalogy(a, b, v)} />
            <span className="font-mono">≈</span>
            <span
              data-answer
              className="rounded-md bg-accent px-2.5 py-0.5 font-mono text-base font-semibold text-white"
            >
              {WORDS[answer.i].word}
            </span>
            <span className="font-mono text-sm text-accent-2">{fmt(answer.sim)}</span>
          </div>
          <div className="mt-2 text-sm text-foreground/70">
            Next closest:{" "}
            {result.top.slice(1).map((t, j) => (
              <span key={t.i}>
                {j > 0 && ", "}
                {WORDS[t.i].word} <span className="font-mono text-xs text-foreground/60">{fmt(t.sim)}</span>
              </span>
            ))}
            <span className="text-foreground/50"> (A, B and C are left out)</span>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {PRESETS.map((p) => (
              <Button key={p.label} onClick={() => setAnalogy(indexOf(p.a), indexOf(p.b), indexOf(p.c))}>
                {p.label}
              </Button>
            ))}
            <label className="ml-auto flex items-center gap-2 text-sm text-foreground/70">
              <input type="checkbox" checked={showArrows} onChange={(e) => setShowArrows(e.target.checked)} />
              Arrows on the map
            </label>
          </div>
          <p className="mt-3 text-sm text-foreground/70">
            The <span className="font-semibold text-violet-300">purple arrow</span> goes from B to A. The{" "}
            <span className="font-semibold text-amber-300">yellow arrow</span> is the same step, starting from C. It
            ends at the diamond, and the word closest to the diamond is the answer.
          </p>
        </div>

        <p className="text-xs text-foreground/60">
          Real embeddings have hundreds of dimensions and are learned from text; these are small and hand-made so you
          can see the idea.
        </p>
      </div>
    </DemoFrame>
  );
}
