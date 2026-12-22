"use client";

import type { ReactNode } from "react";

/** A small toggle button for a row of choices. */
export function Choice({
  active,
  onClick,
  children,
  title,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
  title?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      title={title}
      className={`rounded-md px-2.5 py-1 text-sm transition ${
        active ? "bg-accent text-white" : "border border-border bg-soft text-foreground/80 hover:bg-soft-strong"
      }`}
    >
      {children}
    </button>
  );
}

/** A labelled row of choices that wraps on small screens. */
export function ChoiceRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="mr-1 text-xs font-semibold tracking-wider text-foreground/55 uppercase">{label}</span>
      {children}
    </div>
  );
}

export const fmtInt = (n: number) => n.toLocaleString("en-US");

/** Bytes as a readable size, with 1 KB = 1,000 bytes and 1 MB = 1,000,000 bytes. */
export function fmtBytes(n: number) {
  if (n < 1000) return `${n} bytes`;
  if (n < 1e6) return `${(n / 1e3).toFixed(1)} KB`;
  if (n < 1e9) return `${(n / 1e6).toFixed(1)} MB`;
  return `${(n / 1e9).toFixed(2)} GB`;
}

export const shapeText = (s: number[]) => (s.length === 1 ? `(${s[0]},)` : `(${s.join(", ")})`);
