import Link from "next/link";
import { lessonLink } from "@/components/overview/data";
import { challenges, techById, type UseCase } from "./data";

export function ModeBadge({ realtime }: { realtime: boolean }) {
  return realtime ? (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-cyan-400/50 bg-cyan-400/10 px-2 py-px text-[11px] font-semibold text-cyan-700 dark:text-cyan-300">
      <svg viewBox="0 0 16 16" className="h-3 w-3" fill="currentColor" aria-hidden>
        <path d="M9.5 1 3 9h4l-1 6 6.5-8h-4z" />
      </svg>
      Real time
    </span>
  ) : (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border bg-soft px-2 py-px text-[11px] font-semibold text-foreground/65">
      <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
        <circle cx="8" cy="8" r="6" />
        <path d="M8 4.5V8l2.5 1.5" />
      </svg>
      Offline
    </span>
  );
}

export function UseCaseCard({ u }: { u: UseCase }) {
  const c = challenges[u.challenge];
  const ls = u.lessons.map(lessonLink).filter((l) => l !== undefined);
  return (
    <article className="flex h-full min-w-0 flex-col rounded-2xl border border-border bg-panel/70 p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <h4 className="text-base leading-snug font-semibold">{u.title}</h4>
        <ModeBadge realtime={u.realtime} />
      </div>
      <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="Techniques">
        {u.techs.map((id) => {
          const t = techById[id];
          return (
            <li
              key={id}
              className="inline-flex items-center gap-1.5 rounded-full border px-2 py-px text-[11px] font-medium text-foreground/80"
              style={{ background: `${t.color}1a`, borderColor: `${t.color}59` }}
            >
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: t.color }} aria-hidden />
              {t.label}
            </li>
          );
        })}
      </ul>
      <p className="mt-2.5 text-sm leading-relaxed text-foreground/75">{u.text}</p>

      <dl className="mt-3 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-stretch gap-1.5 text-xs">
        <div className="rounded-lg bg-inset px-2.5 py-2">
          <dt className="font-semibold text-foreground/50">In</dt>
          <dd className="mt-0.5 leading-snug text-foreground/85">{u.input}</dd>
        </div>
        <span className="grid place-items-center text-foreground/35" aria-hidden>
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </span>
        <div className="rounded-lg bg-inset px-2.5 py-2">
          <dt className="font-semibold text-foreground/50">Out</dt>
          <dd className="mt-0.5 leading-snug text-foreground/85">{u.output}</dd>
        </div>
      </dl>

      <div className="mt-3 rounded-lg border-l-[3px] bg-soft px-3 py-2 text-xs" style={{ borderColor: c.color }}>
        <p className="font-semibold">
          <span className="text-foreground/50">Main challenge: </span>
          {c.label}
        </p>
        <p className="mt-0.5 leading-snug text-foreground/70">{u.challengeText}</p>
      </div>

      {ls.length > 0 && (
        <div className="mt-auto flex flex-wrap gap-x-3 gap-y-1 pt-3 text-xs">
          {ls.map((l) => (
            <Link key={l.href} href={l.href} className="font-medium text-accent-2 hover:underline">
              Lesson {l.week}: {l.title}
            </Link>
          ))}
        </div>
      )}
    </article>
  );
}
