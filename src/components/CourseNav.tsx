"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Lesson, Module } from "@/content/lessons";
import type { OutlineSection } from "@/lib/lessonOutline";
import { isLessonDone, useRecords } from "@/lib/progress";
import { currentLessonArticle, headingOnScreen } from "@/lib/lessonDom";
import { LessonCheck } from "./progress";

type Props = {
  modules: Module[];
  lessons: Lesson[];
  outline: Record<string, OutlineSection[]>;
  current?: string;
};

/**
 * Course outline: modules, their lessons, and the numbered sections of each lesson.
 * Only the module of the current lesson starts open. A search box filters lessons and sections.
 * On wide screens the sections of the current lesson are in the right-hand panel, so here they
 * stay folded unless the reader opens them.
 */
export function CourseNav(props: Props) {
  // The mobile menu has no current lesson passed in: take it from the address.
  const pathname = usePathname();
  const fromPath = /^\/lessons\/([^/]+)\/?$/.exec(pathname ?? "")?.[1];
  const current = props.current ?? (props.lessons.some((l) => l.slug === fromPath) ? fromPath : undefined);
  return <CourseNavTree key={current ?? ""} {...props} current={current} />;
}

function CourseNavTree({ modules, lessons, outline, current }: Props) {
  const records = useRecords();
  const currentModule = lessons.find((l) => l.slug === current)?.module;
  const [openModules, setOpenModules] = useState<Set<string>>(() => new Set(currentModule ? [currentModule] : modules.map((m) => m.id)));
  const [overrides, setOverrides] = useState<Record<string, boolean>>({});
  const wide = useWide();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState("");
  const navRef = useRef<HTMLElement>(null);

  // Highlight the section of the current lesson that is on screen.
  useEffect(() => {
    if (!current) return;
    const article = currentLessonArticle(navRef.current);
    if (!article) return;
    const ids = new Set((outline[current] ?? []).map((s) => s.id));
    const els = Array.from(article.querySelectorAll<HTMLElement>("h2[id]")).filter((e) => ids.has(e.id));
    if (els.length === 0) return;
    const onScroll = () => setActive(headingOnScreen(els, 140));
    const first = requestAnimationFrame(onScroll);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(first);
      window.removeEventListener("scroll", onScroll);
    };
  }, [current, outline]);

  // Bring the current lesson into view inside the sidebar's own scroll area, once.
  useEffect(() => {
    const link = navRef.current?.querySelector<HTMLElement>('[aria-current="page"]');
    const box = navRef.current?.closest<HTMLElement>("[data-sidebar-scroll]");
    if (!link || !box) return;
    const l = link.getBoundingClientRect();
    const b = box.getBoundingClientRect();
    if (l.top < b.top || l.bottom > b.bottom - 80) box.scrollTop += l.top - b.top - 120;
  }, []);

  // Keep the highlighted section visible inside the sidebar's scroll area.
  useEffect(() => {
    if (!active) return;
    const link = navRef.current?.querySelector<HTMLElement>(`[data-section="${active}"]`);
    const box = navRef.current?.closest<HTMLElement>("[data-sidebar-scroll]");
    if (!link || !box || link.offsetParent === null) return;
    const l = link.getBoundingClientRect();
    const b = box.getBoundingClientRect();
    if (l.top < b.top + 40 || l.bottom > b.bottom - 40) box.scrollBy({ top: l.top - b.top - b.height / 3, behavior: "smooth" });
  }, [active]);

  const toggle = (set: Set<string>, key: string) => {
    const next = new Set(set);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    return next;
  };

  const q = query.trim().toLowerCase();
  const matches = (text: string) => text.toLowerCase().includes(q);
  const allOpen = modules.every((m) => openModules.has(m.id));

  return (
    <nav ref={navRef} aria-label="Course" className="space-y-2 text-sm">
      <div className="flex items-center gap-1.5 pb-1">
        <label className="relative min-w-0 flex-1">
          <span className="sr-only">Find a lesson or section</span>
          <svg viewBox="0 0 16 16" className="pointer-events-none absolute top-1/2 left-2 h-3.5 w-3.5 -translate-y-1/2 text-foreground/40" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
            <circle cx="7" cy="7" r="4.5" />
            <path d="M10.5 10.5 14 14" />
          </svg>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && setQuery("")}
            placeholder="Find a lesson or section"
            className="w-full rounded-lg border border-border bg-background/60 py-1.5 pr-2 pl-7 text-[13px] placeholder:text-foreground/40 focus:border-accent focus:outline-none"
          />
        </label>
        {!q && (
          <button
            type="button"
            onClick={() => setOpenModules(allOpen ? new Set(currentModule ? [currentModule] : []) : new Set(modules.map((m) => m.id)))}
            className="shrink-0 rounded-md px-1.5 py-1 text-[11px] text-foreground/55 hover:bg-soft hover:text-foreground"
            title={allOpen ? "Fold every module except the current one" : "Open every module"}
          >
            {allOpen ? "Fold" : "Open all"}
          </button>
        )}
      </div>

      {modules.map((m, mi) => {
        const items = lessons.filter((l) => l.module === m.id);
        const done = items.filter((l) => isLessonDone(records, l.slug)).length;
        const here = m.id === currentModule;
        const shown = q
          ? items
              .map((l) => ({ l, secs: (outline[l.slug] ?? []).map((s, si) => ({ s, si })).filter(({ s }) => matches(s.title)) }))
              .filter(({ l, secs }) => matches(l.title) || secs.length > 0)
          : items.map((l) => ({ l, secs: [] as { s: OutlineSection; si: number }[] }));
        if (q && shown.length === 0) return null;
        const open = q ? true : openModules.has(m.id);
        return (
          <div key={m.id} className={`rounded-xl ${here && !q ? "bg-soft/60 ring-1 ring-border" : ""}`}>
            <button
              type="button"
              onClick={() => !q && setOpenModules((s) => toggle(s, m.id))}
              aria-expanded={open}
              className="flex w-full items-center gap-2 rounded-xl px-2 py-2 text-left transition hover:bg-soft"
            >
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md text-[11px] font-bold" style={{ background: `${m.color}2e`, color: m.color }}>
                {mi + 1}
              </span>
              <span className="min-w-0 flex-1">
                <span className={`block truncate text-[13px] font-semibold ${here ? "text-foreground" : "text-foreground/80"}`}>{m.title}</span>
                <span className="mt-1 flex items-center gap-2">
                  <span className="h-1 flex-1 overflow-hidden rounded-full bg-soft-strong" aria-hidden>
                    <span className="block h-full rounded-full" style={{ width: `${(done / items.length) * 100}%`, background: m.color }} />
                  </span>
                  <span className="shrink-0 text-[10px] text-foreground/50 tabular-nums">
                    {done}/{items.length}
                  </span>
                </span>
              </span>
              {!q && <Chevron open={open} />}
            </button>
            {open && (
              <ul className="space-y-px px-1 pb-1.5">
                {shown.map(({ l, secs }) => {
                  const isCurrent = l.slug === current;
                  const sections = outline[l.slug] ?? [];
                  // The current lesson's sections start open unless the right-hand panel already lists them.
                  const sectionsOpen = overrides[l.slug] ?? (isCurrent && !wide);
                  const listed = q ? secs : sectionsOpen ? sections.map((s, si) => ({ s, si })) : [];
                  return (
                    <li key={l.slug}>
                      <div
                        className={`group flex items-start rounded-lg transition ${
                          isCurrent ? "bg-accent/15 text-foreground ring-1 ring-accent/30" : "text-foreground/75 hover:bg-soft hover:text-foreground"
                        }`}
                      >
                        <Link
                          href={`/lessons/${l.slug}`}
                          aria-current={isCurrent ? "page" : undefined}
                          className={`flex min-w-0 flex-1 items-start gap-2 py-1.5 pl-2 ${isCurrent ? "font-medium" : ""}`}
                        >
                          <span className="mt-0.5 flex shrink-0">
                            <LessonCheck slug={l.slug} />
                          </span>
                          <span className="w-5 shrink-0 pt-px text-right text-[11px] text-foreground/45 tabular-nums">{l.week}</span>
                          <span className="line-clamp-2 min-w-0 flex-1 text-[13px] leading-snug" title={l.title}>
                            {l.title}
                          </span>
                        </Link>
                        {sections.length > 0 && !q && (
                          <button
                            type="button"
                            onClick={() => setOverrides((o) => ({ ...o, [l.slug]: !sectionsOpen }))}
                            aria-expanded={sectionsOpen}
                            aria-label={`${sectionsOpen ? "Hide" : "Show"} the sections of lesson ${l.week}`}
                            title={`${sectionsOpen ? "Hide" : "Show"} the ${sections.length} sections`}
                            className={`mt-1 mr-1 grid h-6 w-6 shrink-0 place-items-center rounded-md text-foreground/45 hover:bg-soft-strong hover:text-foreground`}
                          >
                            <Chevron open={sectionsOpen} />
                          </button>
                        )}
                      </div>
                      {listed.length > 0 && (
                        <ol className="my-1 ml-[1.15rem] space-y-px border-l border-border pl-2">
                          {listed.map(({ s, si }) => {
                            const on = isCurrent && active === s.id;
                            return (
                              <li key={s.id}>
                                <Link
                                  href={`/lessons/${l.slug}#${s.id}`}
                                  data-section={isCurrent ? s.id : undefined}
                                  className={`-ml-[calc(0.5rem+1px)] flex gap-2 border-l-2 py-1 pr-2 pl-2 text-[13px] leading-snug transition ${
                                    on ? "border-accent font-medium text-foreground" : "border-transparent text-foreground/60 hover:border-foreground/25 hover:text-foreground"
                                  }`}
                                >
                                  <span className="w-7 shrink-0 text-[11px] text-foreground/40 tabular-nums">
                                    {l.week}.{si + 1}
                                  </span>
                                  <span className="min-w-0">{s.title}</span>
                                </Link>
                              </li>
                            );
                          })}
                        </ol>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        );
      })}
      {q && modules.every((m) => !lessons.some((l) => l.module === m.id && (matches(l.title) || (outline[l.slug] ?? []).some((s) => matches(s.title))))) && (
        <p className="px-2 py-3 text-[13px] text-foreground/55">No lesson or section matches &quot;{query.trim()}&quot;.</p>
      )}
    </nav>
  );
}

/** True when the window is wide enough for the "On this page" panel (Tailwind xl, 1280 px). */
function useWide() {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia("(min-width: 1280px)");
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia("(min-width: 1280px)").matches,
    () => false,
  );
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg viewBox="0 0 16 16" className={`h-3.5 w-3.5 shrink-0 transition-transform ${open ? "rotate-90" : ""}`} fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M6 4l4 4-4 4" />
    </svg>
  );
}
