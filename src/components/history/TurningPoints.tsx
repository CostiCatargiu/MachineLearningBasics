import { eraById, trackById, turningPoints } from "./data";

export function TurningPoints({ onJump }: { onJump: (id: string) => void }) {
  return (
    <section aria-labelledby="turning-points">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-sm font-semibold tracking-wider text-accent-2 uppercase">The short version</p>
          <h2 id="turning-points" className="mt-1 text-2xl font-bold tracking-tight md:text-3xl">
            {turningPoints.length} turning points that changed everything
          </h2>
        </div>
        <p className="text-sm text-foreground/55">Why each one mattered. Select one to read its full story.</p>
      </div>
      <ol className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {turningPoints.map((e, i) => {
          const era = eraById[e.era];
          const track = trackById[e.tracks[0]];
          return (
            <li key={e.id} className="min-w-0">
              <button
                type="button"
                onClick={() => onJump(e.id)}
                className="group relative flex h-full w-full flex-col overflow-hidden rounded-xl border border-border bg-panel/60 p-4 text-left transition hover:-translate-y-0.5 hover:border-accent/60 hover:bg-panel"
              >
                <span className="absolute inset-x-0 top-0 h-1" style={{ background: era.color }} aria-hidden />
                <span className="flex items-baseline justify-between gap-2">
                  <span className="font-mono text-2xl font-bold tracking-tight">{e.year}</span>
                  <span className="flex min-w-0 items-center gap-1.5 text-[11px] text-foreground/50">
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: track.color }} aria-hidden />
                    <span className="truncate">{track.label}</span>
                    <span className="font-mono text-foreground/35">{String(i + 1).padStart(2, "0")}</span>
                  </span>
                </span>
                <span className="mt-1 text-[15px] leading-snug font-semibold group-hover:text-accent-2">{e.title}</span>
                {e.impact && <span className="mt-1.5 text-sm leading-snug text-foreground/70">{e.impact}</span>}
                {e.before && e.after && (
                  <span className="mt-3 grid gap-1 text-xs leading-snug">
                    <span className="flex gap-2 rounded-md bg-soft px-2 py-1.5">
                      <span className="w-10 shrink-0 font-semibold text-foreground/45">Before</span>
                      <span className="text-foreground/65">{e.before}</span>
                    </span>
                    <span className="flex gap-2 rounded-md bg-accent/10 px-2 py-1.5">
                      <span className="w-10 shrink-0 font-semibold text-accent">After</span>
                      <span className="text-foreground/85">{e.after}</span>
                    </span>
                  </span>
                )}
                <span className="mt-auto pt-3 text-xs font-medium text-foreground/50 group-hover:text-accent-2">Read the story →</span>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
