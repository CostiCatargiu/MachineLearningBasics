"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

const ExpandIcon = () => (
  <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M9.5 2.5h4v4M13.5 2.5l-4.5 4.5M6.5 13.5h-4v-4M2.5 13.5L7 9" />
  </svg>
);

export function EnlargeButton({ onClick, className = "" }: { onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg border border-border bg-background/70 text-foreground/70 transition hover:bg-soft-strong hover:text-foreground ${className}`}
      aria-label="Enlarge"
      title="Enlarge"
    >
      <ExpandIcon />
    </button>
  );
}

/** A large window over the page for one picture. Esc, the Close button or a click outside closes it. */
export function EnlargeDialog({ onClose, label, children }: { onClose: () => void; label: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={label}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && ref.current?.close()}
      className="enlarge-dialog m-auto w-[min(96vw,100rem)] max-w-none rounded-2xl border border-border bg-panel p-0 text-foreground shadow-2xl backdrop:bg-black/70"
    >
      <div className="flex justify-end px-3 pt-3">
        <button type="button" onClick={() => ref.current?.close()} className="rounded-lg border border-border bg-soft px-3 py-1 text-sm font-medium hover:bg-soft-strong">
          Close
        </button>
      </div>
      <div className="enlarge-body overflow-auto p-4 pt-2 sm:p-6 sm:pt-2">{children}</div>
    </dialog>
  );
}

/** A static picture with an Enlarge button in its corner. */
export function Enlargeable({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="group/enlarge relative">
      <EnlargeButton
        onClick={() => setOpen(true)}
        className="absolute top-2 right-2 z-10 max-sm:opacity-90 sm:opacity-0 sm:group-hover/enlarge:opacity-100 sm:focus-visible:opacity-100"
      />
      {children}
      {open && (
        <EnlargeDialog label="Enlarged diagram" onClose={() => setOpen(false)}>
          {children}
        </EnlargeDialog>
      )}
    </div>
  );
}
