"use client";

import { useEffect, useId, useRef } from "react";
import type { ReactNode } from "react";
import { Tip } from "../Tip";

/**
 * A button that opens a panel under the lab header. The parent owns `open`, so only one panel is open
 * at a time. Escape closes it and puts the focus back on the button; a click outside closes it too.
 */
export function Popover({
  label,
  name,
  open,
  onOpenChange,
  children,
  wide = false,
  data,
  tip,
}: {
  label: ReactNode;
  /** The hint shown on hover and focus. */
  tip: string;
  /** The accessible name of the panel. */
  name: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
  /** The missions panel uses the full width of the header; How to use is a narrow card. */
  wide?: boolean;
  data: string;
}) {
  const id = useId();
  const btnRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      onOpenChange(false);
      btnRef.current?.focus();
    };
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (panelRef.current?.contains(t) || btnRef.current?.contains(t)) return;
      onOpenChange(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open, onOpenChange]);

  return (
    <>
      <Tip text={tip}>
        <button
          ref={btnRef}
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => onOpenChange(!open)}
          className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition ${
            open ? "border-accent bg-accent/15 text-foreground" : "border-border bg-panel/70 text-foreground/85 hover:border-accent/50 hover:bg-soft-strong"
          }`}
          data-popover-button={data}
        >
          {label}
          <svg viewBox="0 0 10 10" aria-hidden className={`h-2.5 w-2.5 transition ${open ? "rotate-180" : ""}`}>
            <path d="M2 3.5 5 6.5 8 3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </Tip>
      <div
        ref={panelRef}
        id={id}
        hidden={!open}
        role="region"
        aria-label={name}
        className={`absolute top-full z-40 mt-1.5 max-h-[min(70vh,34rem)] overflow-y-auto rounded-xl border border-border bg-panel p-3 shadow-2xl shadow-black/30 ${
          wide ? "inset-x-0" : "inset-x-0 sm:right-0 sm:left-auto sm:w-[26rem]"
        }`}
        data-popover={data}
      >
        {children}
      </div>
    </>
  );
}
