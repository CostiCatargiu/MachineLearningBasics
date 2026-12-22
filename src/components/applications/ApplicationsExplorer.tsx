"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cellCases, industries, industryById, techs, useCases, type IndustryId, type TechId } from "./data";

const FLASH_MS = 2200;

const chip = (on: boolean) =>
  `flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium whitespace-nowrap transition ${
    on ? "border-foreground bg-foreground text-background" : "border-border bg-panel/60 text-foreground/70 hover:bg-soft-strong hover:text-foreground"
  }`;

const fill = (n: number) => (n >= 3 ? "66" : n === 2 ? "45" : "26");

const visionCols = techs.filter((t) => t.family === "Computer vision").length;
const visionStart = techs.findIndex((t) => t.family === "Computer vision");

export function ApplicationsExplorer({ cards }: { cards: Record<string, ReactNode> }) {
  const [tech, setTech] = useState<TechId | "all">("all");
  const [industry, setIndustry] = useState<IndustryId | "all">("all");
  const [live, setLive] = useState(false);
  const [flash, setFlash] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const shown = useCases.filter((u) => (tech === "all" || u.techs.includes(tech)) && (industry === "all" || u.industry === industry));
  const shownLive = shown.filter((u) => u.realtime).length;
  const filtered = tech !== "all" || industry !== "all";

  const reset = () => {
    setTech("all");
    setIndustry("all");
  };

  const jumpTo = (id: string) => {
    const u = useCases.find((x) => x.id === id);
    if (!u) return;
    const scroll = () => {
      document.getElementById(`uc-${id}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      setFlash(id);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setFlash(null), FLASH_MS);
    };
    if (shown.includes(u)) {
      scroll();
    } else {
      // The use case is hidden by a filter: show everything, then scroll once it is rendered.
      reset();
      window.setTimeout(scroll, 60);
    }
  };

  const dimCell = (ind: IndustryId, t: TechId) => (tech !== "all" && tech !== t) || (industry !== "all" && industry !== ind);

  return (
    <div>
      {/* Industry by technology matrix */}
      <section id="matrix" aria-labelledby="matrix-title" className="mx-auto max-w-[1600px] scroll-mt-24 px-5 pt-16 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold tracking-wider text-accent-2 uppercase">The map</p>
            <h2 id="matrix-title" className="mt-2 text-3xl font-bold tracking-tight text-balance md:text-4xl">
              Which technology, in which industry
            </h2>
            <p className="mt-3 text-lg leading-relaxed text-foreground/70">
              Each filled cell names the use cases on this page. Select one to jump to its card. A darker cell means more use cases.
            </p>
          </div>
          <p className="rounded-full border border-border bg-panel/60 px-3.5 py-1.5 text-xs text-foreground/70">As of 2026. Examples are illustrative.</p>
        </div>

        <div className="relative mt-8 overflow-x-auto rounded-2xl border border-border bg-panel/40 p-3 sm:p-4">
          <div role="table" aria-label="Use cases by industry and technology" className="grid min-w-[56rem] grid-cols-[minmax(10rem,1.15fr)_repeat(7,minmax(0,1fr))] gap-1.5">
            <div aria-hidden className="contents">
              <span className="col-start-1" />
              <span
                className="rounded-md bg-soft py-1 text-center text-[11px] font-semibold tracking-wider text-foreground/55 uppercase"
                style={{ gridColumn: `${visionStart + 2} / span ${visionCols}` }}
              >
                Computer vision
              </span>
            </div>
            <div role="row" className="contents">
              <span role="columnheader" className="col-start-1 self-end px-1 pb-1 text-xs font-semibold text-foreground/50">
                Industry
              </span>
              {techs.map((t) => (
                <span key={t.id} role="columnheader" className="flex min-w-0">
                  <button
                    id={`tech-${t.id}`}
                    type="button"
                    onClick={() => setTech(tech === t.id ? "all" : t.id)}
                    aria-pressed={tech === t.id}
                    className={`w-full scroll-mt-40 overflow-hidden rounded-lg border px-2 pt-2 pb-1.5 text-left text-xs leading-tight font-semibold transition ${
                      tech === t.id ? "border-foreground bg-panel" : "border-border bg-panel/60 hover:bg-soft-strong"
                    } ${tech !== "all" && tech !== t.id ? "opacity-45" : ""}`}
                    title={`Show only ${t.label}`}
                  >
                    <span className="mb-1.5 block h-1 rounded-full" style={{ background: t.color }} aria-hidden />
                    {t.short}
                  </button>
                </span>
              ))}
            </div>

            {industries.map((ind) => (
              <div role="row" key={ind.id} className="contents">
                <span role="rowheader" className="flex min-w-0">
                  <button
                    type="button"
                    onClick={() => setIndustry(industry === ind.id ? "all" : ind.id)}
                    aria-pressed={industry === ind.id}
                    className={`flex w-full items-center gap-2 rounded-lg border px-2 py-1.5 text-left text-xs leading-tight font-semibold transition ${
                      industry === ind.id ? "border-foreground bg-panel" : "border-transparent hover:bg-soft-strong"
                    } ${industry !== "all" && industry !== ind.id ? "opacity-45" : ""}`}
                    title={`Show only ${ind.label}`}
                  >
                    <span className="text-base" aria-hidden>
                      {ind.icon}
                    </span>
                    {ind.label}
                  </button>
                </span>
                {techs.map((t) => {
                  const list = cellCases(ind.id, t.id);
                  const dim = dimCell(ind.id, t.id);
                  if (list.length === 0) {
                    return (
                      <span role="cell" key={t.id} className={`grid min-h-12 place-items-center rounded-lg bg-soft/50 text-foreground/25 ${dim ? "opacity-40" : ""}`}>
                        <span aria-hidden>·</span>
                        <span className="sr-only">Not covered</span>
                      </span>
                    );
                  }
                  return (
                    <span
                      role="cell"
                      key={t.id}
                      className={`flex min-h-12 min-w-0 flex-col justify-center gap-0.5 rounded-lg border px-1.5 py-1 transition-opacity ${dim ? "opacity-30" : ""}`}
                      style={{ background: `${t.color}${fill(list.length)}`, borderColor: `${t.color}66` }}
                    >
                      {list.map((u) => (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => jumpTo(u.id)}
                          className={`flex min-w-0 items-center gap-1 rounded px-1 text-left text-[11px] leading-snug font-medium text-foreground/90 hover:bg-background/50 hover:underline ${
                            live && !u.realtime ? "opacity-35" : ""
                          }`}
                          title={`${u.title} (${u.realtime ? "real time" : "offline"})`}
                        >
                          {u.realtime && (
                            <svg viewBox="0 0 16 16" className="h-2.5 w-2.5 shrink-0" fill="currentColor" aria-label="real time">
                              <path d="M9.5 1 3 9h4l-1 6 6.5-8h-4z" />
                            </svg>
                          )}
                          <span className="truncate">{u.short}</span>
                        </button>
                      ))}
                    </span>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
        <p className="mt-2 text-xs text-foreground/55 md:hidden">Swipe the table sideways to see every technology.</p>
      </section>

      {/* Filters and use cases */}
      <section id="use-cases" aria-labelledby="cases-title" className="mx-auto max-w-[1600px] scroll-mt-16 px-5 pt-16 sm:px-8">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold tracking-wider text-accent-2 uppercase">Use cases</p>
          <h2 id="cases-title" className="mt-2 text-3xl font-bold tracking-tight text-balance md:text-4xl">
            {useCases.length} systems at work
          </h2>
          <p className="mt-3 text-lg leading-relaxed text-foreground/70">
            What each one does, what goes in and what comes out, the hardest part, and the lessons that explain it.
          </p>
        </div>

        <div className="sticky top-14 z-20 -mx-5 mt-6 border-b border-border bg-background/90 px-5 py-3 backdrop-blur sm:-mx-8 sm:px-8">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5">
            <div className="-mx-1 flex min-w-0 basis-full gap-1.5 overflow-x-auto px-1 [scrollbar-width:none] xl:basis-auto xl:flex-1 xl:flex-wrap" role="group" aria-label="Technology">
              <button type="button" onClick={() => setTech("all")} className={chip(tech === "all")} aria-pressed={tech === "all"}>
                All technologies
              </button>
              {techs.map((t) => (
                <button key={t.id} type="button" onClick={() => setTech(t.id)} className={chip(tech === t.id)} aria-pressed={tech === t.id}>
                  <span className="h-2 w-2 rounded-full" style={{ background: t.color }} aria-hidden />
                  {t.short}
                </button>
              ))}
            </div>
            <label className="flex items-center gap-2 text-xs font-medium text-foreground/70">
              <span>Industry</span>
              <select
                value={industry}
                onChange={(e) => setIndustry(e.target.value as IndustryId | "all")}
                className="max-w-[12rem] rounded-lg border border-border bg-panel px-2 py-1 text-xs text-foreground"
              >
                <option value="all">All industries</option>
                {industries.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.label}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              role="switch"
              aria-checked={live}
              onClick={() => setLive(!live)}
              className="flex items-center gap-2 text-xs font-medium text-foreground/75"
            >
              <span className={`relative h-5 w-9 shrink-0 rounded-full border transition ${live ? "border-cyan-400 bg-cyan-400/40" : "border-border bg-soft-strong"}`} aria-hidden>
                <span className={`absolute top-0.5 h-3.5 w-3.5 rounded-full bg-foreground transition-all ${live ? "left-[1.15rem]" : "left-0.5"}`} />
              </span>
              Highlight real time
            </button>
            <p className="ml-auto text-xs text-foreground/60" aria-live="polite">
              <span className="font-semibold text-foreground">{shown.length}</span> of {useCases.length}
              <span className="hidden sm:inline">, {shownLive} in real time</span>
              {filtered && (
                <button type="button" onClick={reset} className="ml-2 font-semibold text-accent-2 hover:underline">
                  Reset
                </button>
              )}
            </p>
          </div>
        </div>

        <div className="mt-8 space-y-10">
          {industries.map((ind) => {
            const list = shown.filter((u) => u.industry === ind.id);
            if (list.length === 0) return null;
            return (
              <section
                key={ind.id}
                id={`ind-${ind.id}`}
                aria-labelledby={`ind-${ind.id}-title`}
                className="grid scroll-mt-44 gap-4 lg:grid-cols-[13rem_minmax(0,1fr)] xl:gap-6"
              >
                <header className="flex items-center gap-3 lg:sticky lg:top-48 lg:flex-col lg:items-start lg:self-start">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-accent/25 to-accent-2/15 text-xl" aria-hidden>
                    {ind.icon}
                  </span>
                  <div>
                    <h3 id={`ind-${ind.id}-title`} className="text-lg leading-tight font-semibold">
                      {industryById[ind.id].label}
                    </h3>
                    <p className="mt-0.5 text-xs text-foreground/55">
                      {list.length} use {list.length === 1 ? "case" : "cases"}, {list.filter((u) => u.realtime).length} in real time
                    </p>
                  </div>
                </header>
                <ul className={`grid gap-3 sm:grid-cols-2 ${list.length === 4 ? "2xl:grid-cols-4" : "xl:grid-cols-3"}`}>
                  {list.map((u) => (
                    <li
                      key={u.id}
                      id={`uc-${u.id}`}
                      className={`scroll-mt-48 rounded-2xl transition-[opacity,box-shadow] duration-500 ${flash === u.id ? "ring-4 ring-accent/40" : ""} ${
                        live && !u.realtime ? "opacity-40" : ""
                      }`}
                    >
                      {cards[u.id]}
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
          {shown.length === 0 && (
            <p className="rounded-2xl border border-border bg-panel/60 p-8 text-center text-foreground/60">
              No use case on this page combines these filters.{" "}
              <button type="button" onClick={reset} className="font-semibold text-accent-2 hover:underline">
                Show all
              </button>
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
