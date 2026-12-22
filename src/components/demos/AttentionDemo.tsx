"use client";

import { useState } from "react";
import { DemoFrame } from "./ui";
import { HEADS, SENTENCES } from "./nlp/attention";

const W = 720;
const ROW_TOP = 34;
const ROW_BOTTOM = 196;
const BOX_H = 26;
const CELL = 30;
const LEFT = 72;
const TOP = 62;

const pct = (w: number) => `${Math.round(w * 100)}%`;

export function AttentionDemo() {
  const [si, setSi] = useState(0);
  const [head, setHead] = useState(HEADS[0].id);
  const [query, setQuery] = useState(SENTENCES[0].focus);
  const [cell, setCell] = useState<[number, number] | null>(null);

  const s = SENTENCES[si];
  const M = s.heads[head];
  const n = s.tokens.length;
  const step = (W - 20) / n;
  const tx = (i: number) => 10 + (i + 0.5) * step;
  const row = M[query];
  const top3 = row
    .map((w, j) => ({ w, j }))
    .sort((a, b) => b.w - a.w)
    .slice(0, 3);
  const headInfo = HEADS.find((h) => h.id === head)!;

  const pickSentence = (i: number) => {
    setSi(i);
    setQuery(SENTENCES[i].focus);
    setCell(null);
  };

  const hw = LEFT + n * CELL + 8;
  const hh = TOP + n * CELL + 8;

  return (
    <DemoFrame
      title="What does each word look at?"
      subtitle="Attention lets every word gather information from the other words. Hover or tap a word in the top row to see where it looks. Thicker lines mean more attention."
    >
      <div data-demo="attention-demo" className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {SENTENCES.map((x, i) => (
            <button
              key={x.text}
              onClick={() => pickSentence(i)}
              className={`rounded-md px-2.5 py-1 text-left text-xs font-medium ${
                si === i ? "bg-accent text-white" : "bg-soft text-foreground/70 hover:bg-soft-strong"
              }`}
            >
              {x.text}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-foreground/60">Head:</span>
          {HEADS.map((h) => (
            <button
              key={h.id}
              onClick={() => setHead(h.id)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                head === h.id ? "bg-accent-2 text-black" : "bg-soft text-foreground/70 hover:bg-soft-strong"
              }`}
            >
              {h.label}
            </button>
          ))}
          <span className="text-sm text-foreground/70">{headInfo.description}</span>
        </div>

        <div className="overflow-x-auto rounded-lg bg-inset p-2">
          <svg viewBox={`0 0 ${W} ${ROW_BOTTOM + BOX_H + 10}`} className="w-full min-w-[560px] text-foreground" role="group" aria-label="Attention lines between words">
            <text x={4} y={14} fontSize={10} fill="currentColor" fillOpacity={0.5}>
              looking word (query)
            </text>
            <text x={4} y={ROW_BOTTOM - 8} fontSize={10} fill="currentColor" fillOpacity={0.5}>
              words it looks at (keys)
            </text>
            {row.map((w, j) =>
              w < 0.02 ? null : (
                <path
                  key={j}
                  d={`M ${tx(query)} ${ROW_TOP + BOX_H} C ${tx(query)} ${(ROW_TOP + ROW_BOTTOM) / 2 + 10}, ${tx(j)} ${
                    (ROW_TOP + ROW_BOTTOM) / 2 - 10
                  }, ${tx(j)} ${ROW_BOTTOM}`}
                  fill="none"
                  stroke="#7c5cff"
                  strokeWidth={1 + 14 * w}
                  strokeOpacity={Math.min(1, 0.15 + 1.2 * w)}
                  strokeLinecap="round"
                />
              ),
            )}
            {s.tokens.map((t, i) => (
              <g
                key={`q-${t}`}
                onMouseEnter={() => setQuery(i)}
                onClick={() => setQuery(i)}
                className="cursor-pointer outline-none [&:focus-visible_text]:underline"
                role="button"
                tabIndex={0}
                aria-label={`Show attention for ${t}`}
                aria-pressed={i === query}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setQuery(i);
                  }
                }}
                onFocus={() => setQuery(i)}
              >
                <rect
                  x={tx(i) - step / 2 + 3}
                  y={ROW_TOP}
                  width={step - 6}
                  height={BOX_H}
                  rx={6}
                  fill={i === query ? "#7c5cff" : "currentColor"}
                  fillOpacity={i === query ? 1 : 0.07}
                />
                <text
                  x={tx(i)}
                  y={ROW_TOP + 17}
                  textAnchor="middle"
                  fontSize={13}
                  fontWeight={i === query ? 700 : 400}
                  fill={i === query ? "white" : "currentColor"}
                >
                  {t}
                </text>
              </g>
            ))}
            {s.tokens.map((t, j) => (
              <g key={`k-${t}`}>
                <rect
                  x={tx(j) - step / 2 + 3}
                  y={ROW_BOTTOM}
                  width={step - 6}
                  height={BOX_H}
                  rx={6}
                  fill="currentColor"
                  fillOpacity={0.07}
                />
                <rect
                  x={tx(j) - step / 2 + 3}
                  y={ROW_BOTTOM}
                  width={step - 6}
                  height={BOX_H}
                  rx={6}
                  fill="#7c5cff"
                  fillOpacity={Math.min(1, row[j] * 1.3)}
                />
                <text
                  x={tx(j)}
                  y={ROW_BOTTOM + 17}
                  textAnchor="middle"
                  fontSize={13}
                  fill={row[j] > 0.45 ? "white" : "currentColor"}
                  className={row[j] > 0.45 && row[j] * 1.3 < 0.75 ? "light:fill-foreground" : undefined}
                >
                  {t}
                </text>
              </g>
            ))}
          </svg>
        </div>

        <div className="grid items-start gap-5 md:grid-cols-[1fr_240px]">
          <div className="overflow-x-auto rounded-lg bg-inset p-2">
            <svg
              viewBox={`0 0 ${hw} ${hh}`}
              className="mx-auto w-full min-w-[360px] max-w-[460px] text-foreground"
              role="img"
              aria-label="Attention weights as a grid"
              onMouseLeave={() => setCell(null)}
            >
              {s.tokens.map((t, j) => (
                <text
                  key={`col-${t}`}
                  x={LEFT + j * CELL + CELL / 2}
                  y={TOP - 6}
                  fontSize={10}
                  fill="currentColor"
                  fillOpacity={cell?.[1] === j ? 1 : 0.7}
                  transform={`rotate(-45 ${LEFT + j * CELL + CELL / 2} ${TOP - 6})`}
                >
                  {t}
                </text>
              ))}
              {s.tokens.map((t, i) => (
                <text
                  key={`row-${t}`}
                  x={LEFT - 6}
                  y={TOP + i * CELL + CELL / 2 + 4}
                  fontSize={10}
                  textAnchor="end"
                  fill="currentColor"
                  fillOpacity={i === query ? 1 : 0.7}
                  fontWeight={i === query ? 700 : 400}
                >
                  {t}
                </text>
              ))}
              {M.map((r, i) =>
                r.map((w, j) => (
                  <g
                    key={`${i}-${j}`}
                    onMouseEnter={() => {
                      setCell([i, j]);
                      setQuery(i);
                    }}
                    onClick={() => {
                      setCell([i, j]);
                      setQuery(i);
                    }}
                  >
                    <rect
                      x={LEFT + j * CELL}
                      y={TOP + i * CELL}
                      width={CELL - 1}
                      height={CELL - 1}
                      fill="currentColor"
                      fillOpacity={0.05}
                    />
                    <rect
                      x={LEFT + j * CELL}
                      y={TOP + i * CELL}
                      width={CELL - 1}
                      height={CELL - 1}
                      fill="#7c5cff"
                      fillOpacity={Math.min(1, Math.pow(w, 0.7))}
                    />
                    {w >= 0.1 && (
                      <text
                        x={LEFT + j * CELL + CELL / 2 - 0.5}
                        y={TOP + i * CELL + CELL / 2 + 3}
                        fontSize={9}
                        textAnchor="middle"
                        fill={w > 0.35 ? "white" : "currentColor"}
                        className={w > 0.35 && Math.pow(w, 0.7) < 0.75 ? "light:fill-foreground" : undefined}
                        pointerEvents="none"
                      >
                        {Math.round(w * 100)}
                      </text>
                    )}
                  </g>
                )),
              )}
              <rect
                x={LEFT - 1.5}
                y={TOP + query * CELL - 1.5}
                width={n * CELL + 2}
                height={CELL + 2}
                fill="none"
                className="stroke-accent-2"
                strokeWidth={2.5}
                rx={3}
                pointerEvents="none"
              />
              {cell && (
                <rect
                  x={LEFT + cell[1] * CELL - 1}
                  y={TOP + cell[0] * CELL - 1}
                  width={CELL + 1}
                  height={CELL + 1}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  pointerEvents="none"
                />
              )}
            </svg>
          </div>

          <div className="space-y-3 text-sm">
            <div className="rounded-lg bg-inset p-3">
              <div className="mb-2 text-foreground/60">
                <span className="font-semibold text-foreground">{s.tokens[query]}</span> looks most at:
              </div>
              <ol className="space-y-1.5">
                {top3.map(({ w, j }) => (
                  <li key={j} className="flex items-center gap-2">
                    <span className="w-16 truncate">{s.tokens[j]}</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-soft-strong">
                      <div className="h-full rounded-full bg-accent" style={{ width: pct(w) }} />
                    </div>
                    <span className="w-10 text-right font-mono text-accent-2">{pct(w)}</span>
                  </li>
                ))}
              </ol>
            </div>
            <div className="rounded-lg bg-inset p-3 text-foreground/70">
              {cell ? (
                <>
                  <span className="font-semibold text-foreground">{s.tokens[cell[0]]}</span> gives{" "}
                  <span className="font-mono text-accent-2">{pct(M[cell[0]][cell[1]])}</span> of its attention to{" "}
                  <span className="font-semibold text-foreground">{s.tokens[cell[1]]}</span>.
                </>
              ) : (
                <>
                  Each row is a looking word (query). Each column is a word it can look at (key). Every row adds up to
                  100%. Hover a cell to read its value.
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </DemoFrame>
  );
}
