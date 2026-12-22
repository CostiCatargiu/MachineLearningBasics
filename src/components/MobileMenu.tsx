"use client";

import { useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

/** Hamburger button for small screens that opens a drawer with the navigation and course outline. */
export function MobileMenu({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="grid h-8 w-8 place-items-center rounded-lg text-foreground/70 hover:bg-soft-strong lg:hidden"
        aria-label="Open menu"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
          <path d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>
      {open &&
        // Rendered into <body>: the header's backdrop-blur would otherwise clip a fixed overlay to the header.
        createPortal(
        <div className="fixed inset-0 z-[60] lg:hidden" onClick={() => setOpen(false)}>
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
          <div
            className="pop-in absolute inset-y-0 left-0 w-[min(20rem,85vw)] overflow-y-auto border-r border-border bg-panel p-4"
            onClick={(e) => {
              // Close after following a link, stay open for other clicks inside the drawer.
              if ((e.target as HTMLElement).closest("a")) setOpen(false);
              e.stopPropagation();
            }}
          >
            <div className="mb-4 flex items-center justify-between">
              <span className="font-semibold">Menu</span>
              <button onClick={() => setOpen(false)} className="rounded-md px-2 text-xl text-foreground/60 hover:bg-soft-strong" aria-label="Close menu">
                ×
              </button>
            </div>
            {children}
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
