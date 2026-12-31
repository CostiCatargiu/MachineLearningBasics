import type { ReactNode } from "react";

export function ChartFrame({
  title,
  id,
  caption,
  source,
  takeaway,
  minWidth = 560,
  children,
  legend,
  footnote,
  className = "",
}: {
  title: string;
  id: string;
  caption: ReactNode;
  source: ReactNode;
  /** One short sentence with the main point of the chart. */
  takeaway?: ReactNode;
  minWidth?: number;
  children: ReactNode;
  legend?: ReactNode;
  footnote?: ReactNode;
  className?: string;
}) {
  return (
    <figure aria-labelledby={id} className={`flex min-w-0 flex-col rounded-2xl border border-border bg-panel/50 p-4 sm:p-6 ${className}`}>
      <h3 id={id} className="scroll-mt-32 text-lg leading-snug font-semibold text-balance">
        {title}
      </h3>
      {takeaway && (
        <p className="mt-2 flex items-start gap-2 text-sm leading-snug text-foreground/80">
          <span className="mt-0.5 shrink-0 rounded-md bg-accent/15 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-accent-2 uppercase">Key point</span>
          <span>{takeaway}</span>
        </p>
      )}
      {legend && <div className="mt-3">{legend}</div>}
      <div className="-mx-1 mt-3 overflow-x-auto px-1 pb-1">
        <div style={{ minWidth }}>{children}</div>
      </div>
      <figcaption className="mt-auto pt-3">
        <p className="text-sm text-foreground/70">
          <span className="font-semibold text-foreground">What this shows: </span>
          {caption}
        </p>
        {footnote && <p className="mt-1.5 text-xs text-foreground/60">{footnote}</p>}
        <p className="mt-1.5 text-xs text-foreground/50">Source: {source}</p>
      </figcaption>
    </figure>
  );
}

export function LegendDot({ color, label, dashed = false, square = false }: { color: string; label: string; dashed?: boolean; square?: boolean }) {
  return (
    <span className="flex items-center gap-1.5 text-xs text-foreground/65">
      {dashed ? (
        <svg width="18" height="6" aria-hidden>
          <line x1="0" y1="3" x2="18" y2="3" stroke={color} strokeWidth="2" strokeDasharray="4 3" />
        </svg>
      ) : (
        <span className={`h-2.5 w-2.5 ${square ? "rounded-sm" : "rounded-full"}`} style={{ background: color }} aria-hidden />
      )}
      {label}
    </span>
  );
}

export function Legend({ children }: { children: ReactNode }) {
  return <span className="flex flex-wrap gap-x-4 gap-y-1.5">{children}</span>;
}
