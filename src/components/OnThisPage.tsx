"use client";

import { useEffect, useRef, useState } from "react";
import { currentLessonArticle, headingOnScreen } from "@/lib/lessonDom";

type Heading = { id: string; text: string; level: 2 | 3; parent: string };

/**
 * The sections of the lesson on screen, as a reading timeline: sections already passed get a
 * filled dot, the current one is highlighted, and only the current section shows its subsections.
 */
export function OnThisPage({ lessonNo }: { lessonNo?: number }) {
  const navRef = useRef<HTMLElement>(null);
  const [headings, setHeadings] = useState<Heading[]>([]);
  const [active, setActive] = useState("");
  const [progress, setProgress] = useState(0);
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    const article = currentLessonArticle(navRef.current);
    if (!article) return;
    const els = Array.from(article.querySelectorAll<HTMLElement>("h2[id], h3[id]"));
    let parent = "";
    const found: Heading[] = els.map((el) => {
      const level = el.tagName === "H2" ? 2 : 3;
      if (level === 2) parent = el.id;
      return { id: el.id, text: el.textContent ?? "", level, parent: level === 2 ? el.id : parent };
    });
    const onScroll = () => {
      setActive(headingOnScreen(els));
      const r = article.getBoundingClientRect();
      const span = Math.max(1, r.height - window.innerHeight * 0.6);
      setProgress(Math.min(1, Math.max(0, -r.top / span)));
    };
    // Reading the DOM is the only way to get headings that MDX rendered on the server.
    setHeadings(found);
    const first = requestAnimationFrame(onScroll);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(first);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  // Keep the current item visible when the list is taller than the window.
  useEffect(() => {
    const link = navRef.current?.querySelector<HTMLElement>(`[data-toc="${active}"]`);
    const box = navRef.current?.closest<HTMLElement>("[data-toc-scroll]");
    if (!link || !box) return;
    const l = link.getBoundingClientRect();
    const b = box.getBoundingClientRect();
    if (l.top < b.top + 60 || l.bottom > b.bottom - 60) box.scrollBy({ top: l.top - b.top - b.height / 3, behavior: "smooth" });
  }, [active]);

  const sections = headings.filter((h) => h.level === 2);
  const activeHeading = headings.find((h) => h.id === active);
  const activeSection = activeHeading?.parent ?? "";
  const activeIndex = sections.findIndex((s) => s.id === activeSection);
  const hasSubs = headings.some((h) => h.level === 3);

  return (
    <nav ref={navRef} aria-label="On this page" className="text-sm">
      {headings.length > 0 && (
        <>
          <div className="mb-3 flex items-center justify-between gap-2">
            <p className="text-[11px] font-semibold tracking-wider text-foreground/55 uppercase">On this page</p>
            <span className="text-[11px] text-foreground/45 tabular-nums">{Math.round(progress * 100)}% read</span>
          </div>
          <div className="mb-3 h-1 overflow-hidden rounded-full bg-soft-strong" aria-hidden>
            <div className="h-full rounded-full bg-gradient-to-r from-accent to-accent-2 transition-[width] duration-200" style={{ width: `${progress * 100}%` }} />
          </div>
          <ol className="relative">
            {sections.map((s, i) => {
              const state = i < activeIndex ? "passed" : i === activeIndex ? "current" : "ahead";
              const subs = headings.filter((h) => h.level === 3 && h.parent === s.id);
              const open = subs.length > 0 && (showAll || state === "current");
              return (
                <li key={s.id} className="relative pb-0.5 pl-5">
                  {i < sections.length - 1 && <span aria-hidden className={`absolute top-3 bottom-0 left-[5px] w-px ${i < activeIndex ? "bg-accent/60" : "bg-border"}`} />}
                  <span
                    aria-hidden
                    className={`absolute top-[7px] left-0 h-[11px] w-[11px] rounded-full border-2 ${
                      state === "current" ? "border-accent bg-accent" : state === "passed" ? "border-accent/70 bg-accent/30" : "border-foreground/25 bg-background"
                    }`}
                  />
                  <a
                    href={`#${s.id}`}
                    data-toc={s.id}
                    aria-current={state === "current" ? "location" : undefined}
                    className={`flex gap-2 rounded-md px-1.5 py-1 leading-snug transition ${
                      state === "current" ? "bg-accent/10 font-medium text-foreground" : state === "passed" ? "text-foreground/60 hover:text-foreground" : "text-foreground/75 hover:bg-soft hover:text-foreground"
                    }`}
                  >
                    {lessonNo && <span className="w-7 shrink-0 pt-px text-[11px] text-foreground/40 tabular-nums">{lessonNo}.{i + 1}</span>}
                    <span className="min-w-0">{s.text}</span>
                  </a>
                  {open && (
                    <ol className="mt-0.5 mb-1 ml-1.5 space-y-px border-l border-border/80 pl-2">
                      {subs.map((h) => (
                        <li key={h.id}>
                          <a
                            href={`#${h.id}`}
                            data-toc={h.id}
                            className={`-ml-[9px] block border-l-2 py-0.5 pl-2 text-[13px] leading-snug transition ${
                              active === h.id ? "border-accent text-foreground" : "border-transparent text-foreground/55 hover:text-foreground"
                            }`}
                          >
                            {h.text}
                          </a>
                        </li>
                      ))}
                    </ol>
                  )}
                </li>
              );
            })}
          </ol>
          <div className="mt-4 flex flex-wrap gap-x-3 gap-y-1 border-t border-border pt-3 text-xs">
            {hasSubs && (
              <button type="button" onClick={() => setShowAll((v) => !v)} className="text-foreground/55 hover:text-foreground" aria-pressed={showAll}>
                {showAll ? "Hide subsections" : "Show all subsections"}
              </button>
            )}
            <a href="#lesson-root" className="text-foreground/55 hover:text-foreground">
              ↑ Back to top
            </a>
          </div>
        </>
      )}
    </nav>
  );
}
