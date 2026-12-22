import Link from "next/link";
import { industries, techs, useCases } from "./data";

export function ApplicationsTeaser() {
  return (
    <section aria-labelledby="apps-teaser" className="mx-auto max-w-[1600px] px-5 pt-20 sm:px-8">
      <Link
        href="/applications"
        className="group grid gap-5 rounded-2xl border border-border bg-panel/60 p-5 transition hover:border-accent/60 hover:bg-panel sm:p-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-center"
      >
        <div className="min-w-0">
          <p className="text-sm font-semibold tracking-wider text-accent-2 uppercase">Applications</p>
          <h2 id="apps-teaser" className="mt-1 text-2xl font-bold tracking-tight md:text-3xl">
            Where it is used: <span className="gradient-text">AI in the real world</span>
          </h2>
          <p className="mt-2 max-w-xl text-foreground/70">
            {useCases.length} use cases in {industries.length} industries, such as lane detection, fraud scoring and code assistants. For each one: what goes in, what comes
            out, the main challenge and the lesson behind it.
          </p>
          <p className="mt-3 text-sm font-semibold text-accent-2 group-hover:underline">See the applications →</p>
        </div>
        <ul className="flex min-w-0 flex-wrap gap-2" aria-label="Industries">
          {industries.map((i) => (
            <li key={i.id} className="flex items-center gap-1.5 rounded-full border border-border bg-inset px-3 py-1 text-sm text-foreground/80">
              <span aria-hidden>{i.icon}</span>
              {i.label}
            </li>
          ))}
          {techs.map((t) => (
            <li key={t.id} className="flex items-center gap-1.5 rounded-full px-2 py-1 text-xs text-foreground/60">
              <span className="h-2 w-2 rounded-full" style={{ background: t.color }} aria-hidden />
              {t.short}
            </li>
          ))}
        </ul>
      </Link>
    </section>
  );
}
