"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { eras, events, type Track } from "@/content/history";
import { matches, type Importance } from "./history/data";
import { EraNavigator } from "./history/EraNavigator";
import { EraSection } from "./history/EraSection";
import { TurningPoints } from "./history/TurningPoints";

const FLASH_MS = 2200;

/** `overview` is rendered between the turning points and the era navigator. */
export function HistoryTimeline({ overview }: { overview?: ReactNode }) {
  const [track, setTrack] = useState<Track | "all">("all");
  const [importance, setImportance] = useState<Importance>("all");
  const [activeEra, setActiveEra] = useState<string | null>(eras[0].id);
  const [flash, setFlash] = useState<string | null>(null);
  const flashTimer = useRef<number | undefined>(undefined);
  const list = useRef<HTMLDivElement>(null);

  const visible = events.filter((e) => matches(e, track, importance));
  const counts = Object.fromEntries(eras.map((era) => [era.id, visible.filter((e) => e.era === era.id).length]));

  // Mark the era that crosses the upper part of the screen as the current one.
  useEffect(() => {
    const sections = list.current?.querySelectorAll<HTMLElement>("[data-era]");
    if (!sections?.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const hit = entries.filter((x) => x.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (hit) setActiveEra((hit.target as HTMLElement).dataset.era ?? null);
      },
      { rootMargin: "-35% 0px -60% 0px" },
    );
    sections.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, [track, importance]);

  useEffect(() => () => window.clearTimeout(flashTimer.current), []);

  const goToEra = (id: string) => {
    setActiveEra(id);
    document.getElementById(`era-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const jumpTo = (id: string) => {
    const event = events.find((e) => e.id === id);
    if (!event) return;
    const scroll = () => {
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "center" });
      setActiveEra(event.era);
      setFlash(id);
      window.clearTimeout(flashTimer.current);
      flashTimer.current = window.setTimeout(() => setFlash(null), FLASH_MS);
    };
    if (matches(event, track, importance)) {
      scroll();
    } else {
      // The milestone is hidden by a filter: show everything, then scroll once it is rendered.
      setTrack("all");
      setImportance("all");
      window.setTimeout(scroll, 60);
    }
  };

  return (
    <div>
      <TurningPoints onJump={jumpTo} />

      {overview}

      <div className="mt-14">
        <EraNavigator
          activeEra={activeEra}
          counts={counts}
          track={track}
          importance={importance}
          shown={visible.length}
          total={events.length}
          onEra={goToEra}
          onTrack={setTrack}
          onImportance={setImportance}
        />

        <div ref={list} className="mt-10 space-y-16 lg:space-y-20">
          {eras.map((era, i) => {
            const es = visible.filter((e) => e.era === era.id);
            if (es.length === 0) return null;
            return <EraSection key={era.id} era={era} index={i} total={eras.length} visible={es} active={track} flash={flash} />;
          })}
          {visible.length === 0 && (
            <p className="rounded-2xl border border-border bg-panel/60 p-8 text-center text-foreground/60">
              No milestones match these filters.{" "}
              <button
                type="button"
                onClick={() => {
                  setTrack("all");
                  setImportance("all");
                }}
                className="font-semibold text-accent-2 hover:underline"
              >
                Show all
              </button>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
