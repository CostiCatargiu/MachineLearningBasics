import type { ReactNode } from "react";

/**
 * An everyday comparison that makes an idea concrete, with an optional line on where it stops being true.
 * <Analogy title="Like tuning a radio" icon="📻" limits="A radio has one knob; a network has millions.">Markdown…</Analogy>
 */
export function Analogy({ title, icon = "🔁", limits, children }: { title: string; icon?: string; limits?: ReactNode; children: ReactNode }) {
  return (
    <aside className="not-prose my-6 overflow-hidden rounded-2xl border border-accent-2/30 bg-accent-2/5">
      <div className="flex gap-3 p-4 sm:p-5">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent-2/15 text-xl" aria-hidden>
          {icon}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-bold tracking-wider text-accent-2 uppercase">Everyday comparison</p>
          <p className="font-semibold">{title}</p>
          <div className="prose prose-sm mt-1.5 max-w-none text-foreground/80 dark:prose-invert prose-p:my-1.5 prose-code:before:content-none prose-code:after:content-none">
            {children}
          </div>
        </div>
      </div>
      {limits && (
        <p className="border-t border-accent-2/20 bg-accent-2/5 px-4 py-2.5 text-sm text-foreground/75 sm:px-5">
          <span className="font-semibold text-foreground/90">Where the comparison stops: </span>
          {limits}
        </p>
      )}
    </aside>
  );
}

/**
 * A side-by-side comparison: a table on wide screens, one card per option on phones.
 * <Compare title="Batch or stochastic?" options={["Batch", "Stochastic"]} rows={[["Speed per step", "slow", "fast"], …]}
 *   best={[0, 1]} verdict="Mini-batches take the best of both." />
 * `best` gives, per row, the index of the option that wins that row (or -1 for none).
 */
export function Compare({
  title,
  options,
  rows,
  best,
  verdict,
}: {
  title?: string;
  options: string[];
  rows: string[][];
  best?: number[];
  verdict?: ReactNode;
}) {
  const colors = ["#7c5cff", "#22d3ee", "#f472b6", "#fbbf24"];
  return (
    <figure data-wide className="not-prose my-8 overflow-hidden rounded-2xl border border-border bg-panel/70">
      {title && (
        <figcaption className="border-b border-border px-5 py-3">
          <span className="text-[11px] font-bold tracking-wider text-accent uppercase">Side by side</span>
          <span className="block font-semibold">{title}</span>
        </figcaption>
      )}
      <div className="hidden md:block">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-soft">
              <th className="w-1/4 px-5 py-2.5 text-left font-medium text-foreground/60" />
              {options.map((o, i) => (
                <th key={o} className="px-4 py-2.5 text-left font-semibold">
                  <span className="mr-2 inline-block h-2.5 w-2.5 rounded-full" style={{ background: colors[i % colors.length] }} aria-hidden />
                  {o}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, ri) => (
              <tr key={r[0]} className="border-b border-border last:border-0">
                <th scope="row" className="px-5 py-2.5 text-left align-top font-medium text-foreground/75">
                  {r[0]}
                </th>
                {r.slice(1).map((cell, ci) => (
                  <td key={ci} className={`px-4 py-2.5 align-top ${best?.[ri] === ci ? "bg-emerald-400/10 font-medium" : "text-foreground/80"}`}>
                    {best?.[ri] === ci && <span className="mr-1 text-emerald-300" aria-label="better">✓</span>}
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="grid gap-3 p-4 md:hidden">
        {options.map((o, oi) => (
          <div key={o} className="rounded-xl border border-border bg-background/50 p-3">
            <p className="mb-1.5 font-semibold">
              <span className="mr-2 inline-block h-2.5 w-2.5 rounded-full" style={{ background: colors[oi % colors.length] }} aria-hidden />
              {o}
            </p>
            <dl className="grid gap-1 text-sm">
              {rows.map((r, ri) => (
                <div key={r[0]} className="flex gap-2">
                  <dt className="w-2/5 shrink-0 text-foreground/60">{r[0]}</dt>
                  <dd className={best?.[ri] === oi ? "font-medium" : "text-foreground/80"}>
                    {best?.[ri] === oi && <span className="mr-1 text-emerald-300" aria-label="better">✓</span>}
                    {r[oi + 1]}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>
      {verdict && (
        <p className="border-t border-border bg-accent/5 px-5 py-3 text-sm">
          <span className="font-semibold">Bottom line: </span>
          {verdict}
        </p>
      )}
    </figure>
  );
}

/** A one-line summary under a section or a hard paragraph. <InShort>Slopes along a chain multiply.</InShort> */
export function InShort({ children }: { children: ReactNode }) {
  return (
    <p className="not-prose my-5 flex gap-3 rounded-xl border-l-4 border-accent bg-accent/5 px-4 py-2.5 text-[0.95rem]">
      <span className="shrink-0 text-[11px] leading-6 font-bold tracking-wider text-accent uppercase">In short</span>
      <span className="min-w-0">{children}</span>
    </p>
  );
}
