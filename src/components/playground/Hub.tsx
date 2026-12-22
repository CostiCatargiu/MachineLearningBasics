"use client";

import type { MouseEvent } from "react";
import { LABS } from "./labs";
import type { Lab } from "./labs";
import { MISSIONS, MISSION_BY_ID, missionsOf } from "./missions";
import type { Mission } from "./missions";
import { MissionCard } from "./missions/MissionsPanel";
import { Tip } from "./Tip";

/** Four starter missions from four labs, for a first visit. */
const STARTERS = ["ops-blur-speck", "median-vs-blur", "iou-score", "live-score-threshold"].map((id) => MISSION_BY_ID[id]).filter((m): m is Mission => !!m);

/**
 * The way into the Playground: one card per lab with what you can do there and one example, and a row of
 * starter missions. Shown at /playground with no ?tab= or ?mission=.
 */
export function Hub({ done, onOpen, onMission }: { done: Set<string>; onOpen: (lab: Lab) => void; onMission: (m: Mission) => void }) {
  const doneAll = MISSIONS.filter((m) => done.has(m.id)).length;
  const open = (e: MouseEvent<HTMLAnchorElement>, lab: Lab) => {
    // a plain click stays on the page; Ctrl or middle click opens the lab in a new browser tab
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    onOpen(lab);
  };

  return (
    <div data-hub>
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
        <h1 className="text-2xl font-bold tracking-tight">Playground</h1>
        <p className="text-sm text-foreground/75">Six labs to try what the lessons explain. Everything runs in your browser; nothing is uploaded.</p>
      </div>

      <h2 className="mt-3 text-xs font-semibold tracking-wider text-foreground/70 uppercase">Choose a lab</h2>
      <ul className="mt-1.5 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {LABS.map((lab) => {
          const n = missionsOf(lab.id).length;
          return (
            <li key={lab.id} className="min-w-0">
              <Tip text={`Open the ${lab.name} lab${n > 0 ? `, with ${n} guided missions` : ""}. Ctrl and click opens it in a new browser tab.`}>
              <a
                href={`/playground?tab=${lab.id}`}
                onClick={(e) => open(e, lab)}
                className="group flex h-full min-w-0 gap-2.5 rounded-xl border border-border bg-panel/70 p-3 transition hover:border-accent/60 hover:bg-soft-strong focus-visible:border-accent"
                data-hub-card={lab.id}
              >
                <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-soft-strong text-lg">
                  {lab.icon}
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="text-base leading-tight font-semibold">{lab.name}</span>
                  <span className="text-sm leading-snug text-foreground/80">{lab.line}</span>
                  <span className="text-xs leading-snug text-foreground/70">
                    <span className="font-semibold text-accent-2">Try: </span>
                    {lab.example}
                  </span>
                  <span className="mt-auto flex items-center gap-2 pt-1">
                    <span className="rounded-md bg-accent px-2.5 py-0.5 text-xs font-semibold text-white group-hover:brightness-110">Open</span>
                    {n > 0 && <span className="text-xs text-foreground/65">{n} missions</span>}
                  </span>
                </span>
              </a>
              </Tip>
            </li>
          );
        })}
      </ul>

      <div className="mt-4 flex flex-wrap items-baseline gap-x-3">
        <h2 className="text-xs font-semibold tracking-wider text-foreground/70 uppercase">Or start with a mission</h2>
        <p className="text-xs text-foreground/70">
          A mission loads a lesson&apos;s example and lists what to do. {doneAll} of {MISSIONS.length} done.
        </p>
      </div>
      <ul className="mt-1.5 grid gap-2 sm:grid-cols-2 lg:grid-cols-4" data-hub-missions>
        {STARTERS.map((m) => (
          <li key={m.id} className="min-w-0">
            <MissionCard mission={m} done={done.has(m.id)} on={false} onPick={() => onMission(m)} lab={LABS.find((l) => l.id === m.tab)?.name} />
          </li>
        ))}
      </ul>
    </div>
  );
}
