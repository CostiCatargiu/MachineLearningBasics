import { Children, isValidElement, type ReactNode } from "react";
import { Enlargeable } from "./Enlarge";
import { balancedGrid } from "./grid";

/**
 * A grid of small cards, for lists of related ideas, steps or comparisons.
 * <Cards cols={3}><Card title="Box blur" icon="🟦">Markdown…</Card>…</Cards>
 */
export function Cards({ cols = 3, children }: { cols?: 2 | 3 | 4; children: ReactNode }) {
  const n = Children.toArray(children).filter(isValidElement).length;
  return (
    <div data-wide className="not-prose @container my-8">
      <div className={`grid gap-4 ${balancedGrid(n, cols)}`}>{children}</div>
    </div>
  );
}

export function Card({ title, icon, children }: { title: string; icon?: string; children?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-border bg-panel/70 p-5 transition hover:border-accent/50">
      <div className="mb-2 flex items-center gap-2.5">
        {icon && (
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-accent/15 text-lg" aria-hidden>
            {icon}
          </span>
        )}
        <h4 className="leading-tight font-semibold">{title}</h4>
      </div>
      <div className="prose prose-sm max-w-none text-foreground/75 dark:prose-invert prose-p:my-1.5 prose-ul:my-1.5 prose-code:before:content-none prose-code:after:content-none">
        {children}
      </div>
    </div>
  );
}

/**
 * Side-by-side columns, for example text next to a diagram, or two approaches compared.
 * Stacks on small screens. The room is measured on the lesson body, not the screen, because side panels take part of it. <Columns><Column>…</Column><Column>…</Column></Columns>
 */
export function Columns({ children, align = "start" }: { children: ReactNode; align?: "start" | "center" }) {
  return (
    <div data-wide className={`my-8 grid gap-8 @2xl:grid-flow-col @2xl:auto-cols-fr ${align === "center" ? "items-center" : "items-start"}`}>
      {children}
    </div>
  );
}

export function Column({ children }: { children: ReactNode }) {
  return <div className="min-w-0 [&>*:first-child]:mt-0 [&>*:last-child]:mb-0">{children}</div>;
}

/** The lesson summary: a wide box whose bullet list flows into two columns on large screens. */
export function KeyIdeas({ children }: { children: ReactNode }) {
  return (
    <div data-wide className="my-10 rounded-2xl border border-emerald-400/30 bg-gradient-to-br from-emerald-400/10 to-accent-2/5 p-6">
      <p className="not-prose mb-3 flex items-center gap-2 text-sm font-semibold tracking-wider text-emerald-300 uppercase">
        <span aria-hidden>💡</span> Key ideas
      </p>
      <div className="key-ideas [&>*:last-child]:mb-0">{children}</div>
    </div>
  );
}

/**
 * A fold-out for reference material: long tables and lists that readers look up rather than read.
 * The lesson stays short, and the details are one click away.
 * <Reference title="Licenses of 13 well-known datasets" note="13 rows">Markdown…</Reference>
 */
export function Reference({ title, note, icon = "📚", children }: { title: string; note?: string; icon?: string; children: ReactNode }) {
  return (
    <details data-wide className="reference group my-8 rounded-2xl border border-border bg-panel/60 open:bg-panel/40">
      <summary className="not-prose flex cursor-pointer list-none items-center gap-3 rounded-2xl px-4 py-3 transition hover:bg-soft sm:px-5">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-accent/15 text-lg" aria-hidden>
          {icon}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[11px] font-bold tracking-wider text-accent uppercase">Reference</span>
          <span className="block leading-snug font-semibold">{title}</span>
        </span>
        {note && <span className="hidden shrink-0 rounded-full bg-soft-strong px-2.5 py-0.5 text-xs text-foreground/65 sm:block">{note}</span>}
        <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0 text-foreground/60 transition group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
          <path d="M3 6l5 5 5-5" />
        </svg>
      </summary>
      <div className="border-t border-border px-4 py-4 sm:px-5 [&>*:first-child]:mt-0 [&>*:last-child]:mb-0">{children}</div>
    </details>
  );
}

/** Markdown tables: a rounded frame that scrolls sideways when the table is wider than the screen. */
export function TableFrame(props: React.ComponentProps<"table">) {
  return (
    <div data-wide className="table-frame">
      <table {...props} />
    </div>
  );
}

/** Frame for a static diagram: rounded panel with a caption. Use inside diagram components. */
export function DiagramFrame({ caption, children }: { caption?: ReactNode; children: ReactNode }) {
  return (
    <figure data-wide className="not-prose my-8">
      <Enlargeable>
        <div className="diagram-frame overflow-x-auto rounded-2xl border border-border bg-panel/60 p-4 text-foreground">{children}</div>
      </Enlargeable>
      {caption && <figcaption className="mt-2 text-center text-sm text-foreground/60">{caption}</figcaption>}
    </figure>
  );
}
