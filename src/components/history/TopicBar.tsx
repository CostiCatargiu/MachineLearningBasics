import { topicCounts } from "./data";

/** A stacked bar of an era's milestones by topic. A milestone with two topics counts in both. */
export function TopicBar({ eraId, legend = false, dimOthers }: { eraId: string; legend?: boolean; dimOthers?: string }) {
  const counts = topicCounts(eraId);
  const sum = counts.reduce((s, c) => s + c.n, 0);
  const label = counts.map((c) => `${c.label}: ${c.n}`).join(", ");
  return (
    <div className="min-w-0">
      <div className="flex h-2.5 overflow-hidden rounded-full bg-soft-strong" role="img" aria-label={`Milestones by topic. ${label}`}>
        {counts.map((c) => (
          <span
            key={c.id}
            className={`h-full transition-opacity ${dimOthers && dimOthers !== "all" && dimOthers !== c.id ? "opacity-25" : ""}`}
            style={{ width: `${(c.n / sum) * 100}%`, background: c.color }}
            title={`${c.label}: ${c.n}`}
          />
        ))}
      </div>
      {legend && (
        <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-foreground/65" aria-hidden>
          {counts.map((c) => (
            <li key={c.id} className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full" style={{ background: c.color }} />
              {c.label}
              <span className="font-mono text-foreground/45">{c.n}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
