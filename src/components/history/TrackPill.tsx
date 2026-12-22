import type { Track } from "@/content/history";
import { trackById } from "./data";

export function TrackPill({ track }: { track: Track }) {
  const t = trackById[track];
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium text-foreground/80"
      style={{ background: `${t.color}1a`, borderColor: `${t.color}59` }}
    >
      <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: t.color }} aria-hidden />
      {t.label}
    </span>
  );
}
