"use client";

import Link from "next/link";
import { useState, type CSSProperties } from "react";
import { ModuleProgress } from "@/components/progress";

export type RoadmapLesson = { slug: string; title: string; summary: string; week: number; minutes: number; emoji: string; demos: number; exercises: number };
export type RoadmapModule = {
  id: string;
  title: string;
  summary: string;
  color: string;
  icon: string;
  outcome: string;
  phase: string;
  minutes: number;
  lessons: RoadmapLesson[];
};

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export function RoadmapStops({ modules }: { modules: RoadmapModule[] }) {
  const [open, setOpen] = useState(0);
  const m = modules[open];
  const next = modules[open + 1];
  const phases = modules.reduce<{ label: string; span: number; color: string }[]>((acc, mod) => {
    const last = acc[acc.length - 1];
    if (last && last.label === mod.phase) last.span += 1;
    else acc.push({ label: mod.phase, span: 1, color: mod.color });
    return acc;
  }, []);
  const cols = { gridTemplateColumns: `repeat(${modules.length}, minmax(0, 1fr))` };

  return (
    <div className="mt-10">
      <div className="mb-3 hidden gap-4 xl:grid" style={cols}>
        {phases.map((p) => (
          <div key={p.label} style={{ gridColumn: `span ${p.span}` }} className="border-t-2 border-border pt-2 text-xs font-semibold tracking-wider text-foreground/55 uppercase">
            {p.label}
          </div>
        ))}
      </div>

      <div className="roadmap-grid grid grid-cols-1 gap-2 xl:gap-4" style={{ "--cols": modules.length } as CSSProperties}>
        {modules.map((mod, i) => {
          const selected = i === open;
          const nextColor = modules[i + 1]?.color;
          const firstOfPhase = i === 0 || modules[i - 1].phase !== mod.phase;
          return (
            <div key={mod.id} className="relative" style={{ order: i * 2 }}>
              {firstOfPhase && <p className="mt-4 mb-2 pl-1 text-xs font-semibold tracking-wider text-foreground/55 uppercase xl:hidden">{mod.phase}</p>}
              {nextColor && (
                <>
                  <span
                    className="absolute top-14 -bottom-2 left-[2.2rem] w-0.5 xl:hidden"
                    style={{ background: `linear-gradient(${mod.color}, ${nextColor})`, opacity: 0.5 }}
                    aria-hidden
                  />
                  <span
                    className="absolute top-[2.45rem] right-[-2rem] left-[4rem] hidden h-0.5 xl:block"
                    style={{ background: `linear-gradient(90deg, ${mod.color}, ${nextColor})`, opacity: 0.55 }}
                    aria-hidden
                  >
                    <span className="home-flow absolute inset-0 opacity-60" />
                  </span>
                </>
              )}
              <button
                type="button"
                onClick={() => setOpen(i)}
                aria-expanded={selected}
                aria-controls="roadmap-panel"
                className={`relative flex w-full gap-4 rounded-2xl border p-3 text-left transition xl:h-full xl:flex-col xl:gap-3 xl:p-4 ${
                  selected ? "bg-panel shadow-lg" : "border-transparent hover:bg-soft"
                }`}
                style={selected ? { borderColor: mod.color, boxShadow: `0 10px 30px -12px ${mod.color}66` } : undefined}
              >
                <span
                  className="relative z-10 grid h-12 w-12 shrink-0 place-items-center rounded-2xl border-2 bg-panel text-2xl"
                  style={{ borderColor: mod.color, background: selected ? `${mod.color}2e` : undefined }}
                  aria-hidden
                >
                  {mod.icon}
                </span>
                <span className="block min-w-0">
                  <span className="block text-xs font-bold tracking-wider uppercase" style={{ color: mod.color }}>
                    Module {i + 1}
                  </span>
                  <span className="mt-0.5 block font-semibold leading-snug">{mod.title}</span>
                  <span className="mt-0.5 block text-xs text-foreground/55">
                    {plural(mod.lessons.length, "lesson")} · {mod.minutes} min
                  </span>
                  <span className="mt-2 block text-sm leading-snug text-foreground/70">
                    <span className="text-foreground/50">You will be able to </span>
                    {mod.outcome}
                  </span>
                </span>
              </button>
            </div>
          );
        })}

        <div
          id="roadmap-panel"
          role="region"
          aria-label={`Lessons in module ${open + 1}: ${m.title}`}
          className="roadmap-panel mb-4 xl:mt-4 xl:mb-0"
          style={{ "--panel-order": open * 2 + 1 } as CSSProperties}
        >
          <div key={m.id} className="home-rise overflow-hidden rounded-2xl border bg-panel/80" style={{ borderColor: `${m.color}88` }}>
            <div className="h-1" style={{ background: `linear-gradient(90deg, ${m.color}, ${next?.color ?? m.color})` }} />
            <div className="p-5 sm:p-6">
              <div className="flex flex-wrap items-start gap-4">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold tracking-wider uppercase" style={{ color: m.color }}>
                    Module {open + 1} of {modules.length} · {m.phase}
                  </p>
                  <h3 className="mt-1 text-2xl font-bold tracking-tight">{m.title}</h3>
                  <p className="mt-1 max-w-3xl text-foreground/70">{m.summary}</p>
                </div>
                <div className="flex items-center gap-3">
                  <ModuleProgress slugs={m.lessons.map((l) => l.slug)} color={m.color} />
                  <Link
                    href={`/lessons/${m.lessons[0].slug}`}
                    className="rounded-xl px-4 py-2.5 text-sm font-semibold text-[#0b1020] transition hover:brightness-110"
                    style={{ background: m.color }}
                  >
                    Start with lesson {m.lessons[0].week} →
                  </Link>
                </div>
              </div>

              <ol className="mt-5 grid gap-3 sm:grid-cols-[repeat(auto-fit,minmax(15rem,1fr))]">
                {m.lessons.map((l) => (
                  <li key={l.slug} className="min-w-0">
                    <Link href={`/lessons/${l.slug}`} className="group flex h-full flex-col rounded-xl border border-border bg-background/40 p-4 transition hover:-translate-y-0.5 hover:bg-soft">
                      <span className="flex items-center gap-2">
                        <span className="grid h-7 min-w-7 place-items-center rounded-lg px-1.5 font-mono text-xs font-bold" style={{ background: `${m.color}26`, color: m.color }}>
                          {l.week}
                        </span>
                        <span aria-hidden>{l.emoji}</span>
                        <span className="ml-auto text-xs text-foreground/50">{l.minutes} min</span>
                      </span>
                      <span className="mt-2 font-semibold leading-snug group-hover:text-accent-2">{l.title}</span>
                      <span className="mt-1 line-clamp-2 text-sm text-foreground/60 max-sm:hidden">{l.summary}</span>
                      <span className="mt-auto flex gap-3 pt-3 text-xs text-foreground/50">
                        {l.demos > 0 && <span>{plural(l.demos, "demo")}</span>}
                        {l.exercises > 0 && <span>{plural(l.exercises, "exercise")}</span>}
                        <span>Colab notebook</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>

              {next && (
                <div className="mt-5 flex justify-end">
                  <button type="button" onClick={() => setOpen(open + 1)} className="text-sm font-semibold text-accent-2 hover:underline">
                    Next stop: module {open + 2}, {next.title} →
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
