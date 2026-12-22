"use client";

import { useEffect, useRef, useState } from "react";

type Props = { sections: { id: string; label: string }[]; minutes: number };

/** Sticky chapter bar for the overview page. Highlights the section on screen. */
export function SectionNav({ sections, minutes }: Props) {
  const [active, setActive] = useState<string | null>(null);
  const strip = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const targets = sections.map((s) => document.getElementById(s.id)).filter((el): el is HTMLElement => el !== null);
    if (targets.length === 0) return;
    const visible = new Set<string>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) visible.add(e.target.id);
          else visible.delete(e.target.id);
        }
        // The section that crosses a reading line 30% down the window; none above the first section.
        const hit = targets.findLast((t) => visible.has(t.id));
        if (hit) setActive(hit.id);
        else if (targets[0].getBoundingClientRect().top > 0) setActive(null);
      },
      { rootMargin: "-30% 0px -69% 0px" },
    );
    targets.forEach((t) => io.observe(t));
    return () => io.disconnect();
  }, [sections]);

  // Keep the current chapter visible when the bar scrolls sideways on narrow screens.
  useEffect(() => {
    const box = strip.current;
    const link = box?.querySelector<HTMLElement>(`[data-sec-link="${active}"]`);
    if (!box || !link || box.scrollWidth <= box.clientWidth) return;
    box.scrollTo({ left: link.offsetLeft - (box.clientWidth - link.offsetWidth) / 2, behavior: "smooth" });
  }, [active]);

  // Chapters whose section is not on the page are hidden, so the bar never links to nothing.
  const hideMissing = sections.map((s) => `html:not(:has(#${s.id})) [data-sec-link="${s.id}"]{display:none}`).join("");

  return (
    <nav data-section-nav aria-label="On this page" className="sticky top-14 z-30 border-y border-border/60 bg-background/85 backdrop-blur">
      <style>{hideMissing}</style>
      <div className="mx-auto flex max-w-[1600px] items-center gap-4 px-5 sm:px-8">
        <ol ref={strip} className="-mx-1 flex min-w-0 flex-1 gap-1 overflow-x-auto px-1 py-2 [counter-reset:sec] [scrollbar-width:none]">
          {sections.map((s) => {
            const on = active === s.id;
            return (
              <li key={s.id} data-sec-link={s.id} className="shrink-0 [counter-increment:sec]">
                <a
                  href={`#${s.id}`}
                  aria-current={on ? "location" : undefined}
                  className={`flex items-baseline gap-1.5 rounded-full px-3 py-1.5 text-sm whitespace-nowrap transition ${
                    on ? "bg-foreground font-semibold text-background" : "text-foreground/65 hover:bg-soft-strong hover:text-foreground"
                  }`}
                >
                  <span
                    className={`font-mono text-[11px] font-bold before:content-[counter(sec,decimal-leading-zero)] ${on ? "text-background/70" : "text-accent-2"}`}
                    aria-hidden
                  />
                  {s.label}
                </a>
              </li>
            );
          })}
        </ol>
        <p className="hidden shrink-0 items-center gap-1.5 text-xs text-foreground/55 lg:flex">
          <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={1.6} aria-hidden>
            <circle cx="8" cy="8" r="6.5" />
            <path d="M8 4.5V8l2.5 1.5" strokeLinecap="round" />
          </svg>
          About {minutes} minutes to read
        </p>
      </div>
    </nav>
  );
}
