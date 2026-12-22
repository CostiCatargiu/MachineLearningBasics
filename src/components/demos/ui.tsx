"use client";

import type { ReactNode } from "react";

export function DemoFrame({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div data-wide className="not-prose my-8 overflow-hidden rounded-2xl border border-border bg-panel/80 shadow-xl shadow-black/30">
      <div className="flex items-center gap-2 border-b border-border bg-gradient-to-r from-accent/20 to-accent-2/10 px-5 py-3">
        <span className="rounded-md bg-accent px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
          Interactive
        </span>
        <h4 className="font-semibold">{title}</h4>
      </div>
      {subtitle && <p className="px-5 pt-3 text-sm text-foreground/70">{subtitle}</p>}
      <div className="p-5">{children}</div>
    </div>
  );
}

export function Slider({
  label,
  value,
  min,
  max,
  step = 0.01,
  onChange,
  format = (v) => v.toFixed(2),
}: {
  label: ReactNode;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
  format?: (v: number) => string;
}) {
  return (
    <label className="block">
      <div className="mb-1 flex items-baseline justify-between text-sm">
        <span className="text-foreground/80">{label}</span>
        <span className="font-mono text-accent-2">{format(value)}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full"
      />
    </label>
  );
}

export function Button({
  children,
  onClick,
  primary,
  disabled,
}: {
  children: ReactNode;
  onClick: () => void;
  primary?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`rounded-lg px-3 py-1.5 text-sm font-medium transition disabled:opacity-40 ${
        primary
          ? "bg-accent text-white hover:brightness-110"
          : "border border-border bg-soft text-foreground/90 hover:bg-soft-strong"
      }`}
    >
      {children}
    </button>
  );
}

/** Small deterministic random generator, so every student sees the same dataset. */
export function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

export function gaussian(rand: () => number) {
  const u = Math.max(rand(), 1e-9);
  const v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}
