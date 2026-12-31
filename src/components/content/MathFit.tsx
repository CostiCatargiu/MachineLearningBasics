"use client";

import { useEffect } from "react";

/** Equations are never drawn smaller than this share of their normal size; wider ones scroll. */
const MIN_SCALE = 0.68;

function fit(el: HTMLElement) {
  el.style.fontSize = "";
  delete el.dataset.scrolls;
  const room = el.clientWidth;
  const need = el.scrollWidth;
  if (!room || need <= room + 1) return;
  el.style.fontSize = `${Math.max(MIN_SCALE, (room / need) * 0.985)}em`;
  if (el.scrollWidth > el.clientWidth + 1) el.dataset.scrolls = "";
}

/**
 * Makes the display equations of a lesson fit their column: an equation in a narrow column or on a phone
 * shrinks a little instead of being cut off. Runs again when the width changes or a hidden step opens.
 */
export function MathFit({ targetId }: { targetId: string }) {
  useEffect(() => {
    const root = document.getElementById(targetId);
    if (!root) return;
    const all = (r: ParentNode) => r.querySelectorAll<HTMLElement>(".katex-display").forEach(fit);
    let frame = 0;
    let width = 0;
    const resize = new ResizeObserver(([e]) => {
      if (Math.abs(e.contentRect.width - width) < 1) return;
      width = e.contentRect.width;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => all(root));
    });
    resize.observe(root);
    const added = new MutationObserver((records) => {
      for (const r of records) for (const n of r.addedNodes) if (n instanceof HTMLElement) all(n);
    });
    added.observe(root, { childList: true, subtree: true });
    const opened = (e: Event) => all(e.target as HTMLElement);
    root.addEventListener("toggle", opened, true);
    void document.fonts?.ready.then(() => all(root));
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      added.disconnect();
      root.removeEventListener("toggle", opened, true);
    };
  }, [targetId]);
  return null;
}
