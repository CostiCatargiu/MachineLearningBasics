import type { ReactNode } from "react";

/**
 * A grid of small cards, for lists of related ideas, steps or comparisons.
 * <Cards cols={3}><Card title="Box blur" icon="🟦">Markdown…</Card>…</Cards>
 */
export function Cards({ cols = 3, children }: { cols?: 2 | 3 | 4; children: ReactNode }) {
  const grid = { 2: "sm:grid-cols-2", 3: "sm:grid-cols-2 xl:grid-cols-3", 4: "sm:grid-cols-2 xl:grid-cols-4" }[cols];
  return (
    <div data-wide className={`not-prose my-8 grid gap-4 ${grid}`}>
      {children}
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
 * Stacks on small screens. <Columns><Column>…</Column><Column>…</Column></Columns>
 */
export function Columns({ children, align = "start" }: { children: ReactNode; align?: "start" | "center" }) {
  return (
    <div data-wide className={`my-8 grid gap-8 lg:grid-flow-col lg:auto-cols-fr ${align === "center" ? "items-center" : "items-start"}`}>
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

/** Frame for a static diagram: rounded panel with a caption. Use inside diagram components. */
export function DiagramFrame({ caption, children }: { caption?: ReactNode; children: ReactNode }) {
  return (
    <figure data-wide className="not-prose my-8">
      <div className="diagram-frame overflow-x-auto rounded-2xl border border-border bg-panel/60 p-4 text-foreground sm:p-6">{children}</div>
      {caption && <figcaption className="mt-2 text-center text-sm text-foreground/60">{caption}</figcaption>}
    </figure>
  );
}
