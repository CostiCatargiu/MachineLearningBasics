"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Presentation mode for class: shows one section of the lesson at a time (split at each ## heading),
 * full screen, with arrow-key navigation.
 */
export function PresentButton({ targetId }: { targetId: string }) {
  const [on, setOn] = useState(false);
  const [slide, setSlide] = useState(0);
  const [count, setCount] = useState(0);
  const slideRef = useRef(0);

  const target = () => document.getElementById(targetId);

  const show = useCallback(
    (i: number) => {
      const root = document.getElementById(targetId);
      const article = root?.querySelector("article");
      if (!article) return;
      const n = Number(article.dataset.slides ?? 0);
      const next = Math.max(0, Math.min(n - 1, i));
      slideRef.current = next;
      setSlide(next);
      for (const el of Array.from(article.children) as HTMLElement[]) {
        if (Number(el.dataset.slide) === next) el.dataset.active = "";
        else delete el.dataset.active;
      }
      root?.scrollTo({ top: 0 });
    },
    [targetId],
  );

  const start = () => {
    const root = target();
    const article = root?.querySelector("article");
    if (!root || !article) return;
    let idx = 0;
    let first = true;
    for (const el of Array.from(article.children) as HTMLElement[]) {
      if (el.tagName === "H2" && !first) idx++;
      first = false;
      el.dataset.slide = String(idx);
    }
    article.dataset.slides = String(idx + 1);
    setCount(idx + 1);
    root.classList.add("slides-mode");
    setOn(true);
    show(0);
    root.requestFullscreen?.().catch(() => {});
  };

  const stop = useCallback(() => {
    const root = document.getElementById(targetId);
    root?.classList.remove("slides-mode");
    const article = root?.querySelector("article");
    if (article) for (const el of Array.from(article.children) as HTMLElement[]) delete el.dataset.active;
    setOn(false);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }, [targetId]);

  useEffect(() => {
    if (!on) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || (e.target as HTMLElement).isContentEditable) return;
      if (e.key === "ArrowRight" || e.key === "PageDown" || e.key === " ") {
        e.preventDefault();
        show(slideRef.current + 1);
      } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
        e.preventDefault();
        show(slideRef.current - 1);
      } else if (e.key === "Escape") {
        stop();
      }
    };
    const onFs = () => {
      if (!document.fullscreenElement) stop();
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("fullscreenchange", onFs);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("fullscreenchange", onFs);
    };
  }, [on, show, stop]);

  if (!on) {
    return (
      <button
        onClick={start}
        className="inline-flex items-center gap-2 rounded-lg border border-border bg-soft px-3 py-1.5 text-sm text-foreground/80 hover:bg-soft-strong"
        title="Show the lesson as slides, one section at a time"
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
          <rect x="3" y="4" width="18" height="12" rx="2" />
          <path d="M8 20h8M12 16v4" />
        </svg>
        Present
      </button>
    );
  }

  return (
    <div className="fixed inset-x-0 bottom-4 z-50 mx-auto flex w-fit items-center gap-2 rounded-full border border-border bg-panel/95 px-3 py-1.5 text-sm shadow-2xl backdrop-blur">
      <button onClick={() => show(slide - 1)} disabled={slide === 0} className="rounded-full px-3 py-1 hover:bg-soft-strong disabled:opacity-30">
        ←
      </button>
      <span className="font-mono text-foreground/70">
        {slide + 1} / {count}
      </span>
      <button onClick={() => show(slide + 1)} disabled={slide >= count - 1} className="rounded-full px-3 py-1 hover:bg-soft-strong disabled:opacity-30">
        →
      </button>
      <button onClick={stop} className="ml-1 rounded-full px-3 py-1 text-foreground/70 hover:bg-soft-strong">
        Exit
      </button>
    </div>
  );
}
