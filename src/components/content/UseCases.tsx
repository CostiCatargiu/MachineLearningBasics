import { Children, isValidElement, type ReactNode } from "react";
import { balancedGrid } from "./grid";

const SECTOR_COLORS: Record<string, string> = {
  automotive: "#60a5fa",
  transport: "#60a5fa",
  healthcare: "#f472b6",
  medicine: "#f472b6",
  manufacturing: "#fbbf24",
  industry: "#fbbf24",
  retail: "#fb923c",
  agriculture: "#34d399",
  environment: "#34d399",
  security: "#f87171",
  finance: "#a78bfa",
  media: "#22d3ee",
  phones: "#22d3ee",
  science: "#34d399",
  robotics: "#fbbf24",
  sports: "#fb923c",
  language: "#34d399",
  software: "#7c5cff",
  energy: "#fbbf24",
};

function sectorColor(sector: string) {
  const key = sector.toLowerCase().split(/[\s,/]+/)[0];
  return SECTOR_COLORS[key] ?? "#7c5cff";
}

/**
 * "Where this is used": a wide band of real applications of the lesson's idea.
 * <UseCases title="Where you meet this">
 *   <UseCase sector="Automotive" icon="🚗" title="Emergency braking" realtime impact="Decides within a fraction of a second">Text</UseCase>
 * </UseCases>
 */
export function UseCases({ title = "Where this is used", intro, children }: { title?: string; intro?: ReactNode; children: ReactNode }) {
  const n = Children.toArray(children).filter(isValidElement).length;
  return (
    <section data-wide className="not-prose my-10 overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-accent/10 via-panel/70 to-accent-2/10">
      <div className="flex flex-wrap items-end justify-between gap-2 border-b border-border px-5 py-4 sm:px-6">
        <div>
          <p className="text-[11px] font-bold tracking-wider text-accent-2 uppercase">In the real world</p>
          <p className="text-lg font-semibold">{title}</p>
        </div>
        {intro && <p className="max-w-xl text-sm text-foreground/70">{intro}</p>}
      </div>
      <div className="@container p-4 sm:p-5">
        <div className={`grid gap-3 ${balancedGrid(n, 3)}`}>{children}</div>
      </div>
    </section>
  );
}

export function UseCase({
  sector,
  icon,
  title,
  impact,
  realtime,
  children,
}: {
  sector: string;
  icon?: string;
  title: string;
  /** One short line on why it matters. Qualitative unless the number is certain. */
  impact?: ReactNode;
  /** Shows a "real time" badge: the decision must be made while the event happens. */
  realtime?: boolean;
  children?: ReactNode;
}) {
  const color = sectorColor(sector);
  return (
    <article className="flex flex-col rounded-xl border border-border bg-background/50 p-4 transition hover:border-accent/50">
      <div className="mb-2 flex items-center gap-2">
        {icon && (
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-lg" style={{ background: `${color}22` }} aria-hidden>
            {icon}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-semibold tracking-wide uppercase" style={{ color }}>
            {sector}
            {realtime && (
              <span
                className="rounded-full border border-amber-400/50 bg-amber-400/10 px-1.5 text-[10px] leading-4 font-bold tracking-normal whitespace-nowrap text-amber-300 normal-case"
                title="The answer is needed while it happens, in milliseconds"
              >
                ⚡ real time
              </span>
            )}
          </p>
          <h4 className="leading-tight font-semibold">{title}</h4>
        </div>
      </div>
      <div className="prose prose-sm max-w-none flex-1 text-foreground/75 dark:prose-invert prose-p:my-1 prose-code:before:content-none prose-code:after:content-none">{children}</div>
      {impact && <p className="mt-2 border-t border-border pt-2 text-xs font-medium text-foreground/85">{impact}</p>}
    </article>
  );
}
