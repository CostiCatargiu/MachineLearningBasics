"use client";

import { pageHref } from "@/lib/site";
import type { MouseEvent } from "react";
import { LABS } from "./labs";
import type { Lab } from "./labs";
import { MISSIONS, MISSION_BY_ID, missionsOf } from "./missions";
import type { Mission } from "./missions";
import { MissionCard } from "./missions/MissionsPanel";
import { FindAnything } from "./hub/FindAnything";
import { LabArt } from "./hub/LabArt";
import { INTENTS } from "./hub/finder";
import type { Target } from "./hub/finder";
import { PROC_META } from "./proc/meta";
import { COMPARE, useMastered } from "./proc/store";
import { Thumb } from "./proc/Thumb";

/** Four starter missions from four labs, for a first visit. */
const STARTERS = ["ops-blur-speck", "median-vs-blur", "iou-score", "live-score-threshold"].map((id) => MISSION_BY_ID[id]).filter((m): m is Mission => !!m);
/** The procedures shown with their picture on the start page. */
const FEATURED = ["convolution", "region-proposals", "nms", "knn"];
const COUNT = Object.keys(PROC_META).length;

/** A plain click stays on the page; Ctrl or middle click opens the link in a new browser tab. */
const plain = (e: MouseEvent) => {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return false;
  e.preventDefault();
  return true;
};

/**
 * The way into the Playground: a search over everything in it, links for common goals, the procedures with
 * their pictures, one card per lab and a row of starter missions. Shown at /playground with no ?tab= or ?mission=.
 */
export function Hub({ done, onOpen, onMission, onGo }: { done: Set<string>; onOpen: (lab: Lab) => void; onMission: (m: Mission) => void; onGo: (t: Target) => void }) {
  const doneAll = MISSIONS.filter((m) => done.has(m.id)).length;
  const mastered = useMastered();
  const heading = "text-xs font-semibold tracking-wider text-foreground/70 uppercase";
  return (
    <div data-hub>
      <div className="grid items-end gap-x-6 gap-y-2 lg:grid-cols-[1fr_1.1fr]">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Playground</h1>
          <p className="text-base text-foreground/80">Try what the lessons explain. Everything runs in your browser; nothing is uploaded.</p>
        </div>
        <FindAnything onGo={onGo} />
      </div>

      <h2 className={`mt-4 ${heading}`}>I want to…</h2>
      <ul className="mt-1.5 flex gap-1.5 max-sm:-mx-4 max-sm:overflow-x-auto max-sm:px-4 max-sm:pb-1 sm:flex-wrap" data-hub-intents>
        {INTENTS.map((i) => (
          <li key={i.text}>
            <button type="button" onClick={() => onGo(i.to)} className="flex items-center gap-1.5 rounded-full border border-border bg-panel px-3 py-1 text-left text-sm font-medium whitespace-nowrap transition hover:border-accent hover:bg-soft-strong">
              <span aria-hidden>{i.icon}</span>
              {i.text}
            </button>
          </li>
        ))}
      </ul>

      <section className="mt-4 rounded-2xl border border-accent/40 bg-gradient-to-br from-accent/15 via-accent/5 to-accent-2/10 p-4" aria-labelledby="hub-proc" data-hub-card="proc">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <div className="min-w-0 flex-1 basis-96">
            <h2 id="hub-proc" className="text-2xl leading-tight font-bold tracking-tight">
              Procedures every ML engineer should know
            </h2>
            <p className="text-base text-foreground/85">{COUNT} algorithms, step by step: the picture, the line of Python and the variables, side by side. Then predict what comes next.</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-foreground/75 tabular-nums">
              {mastered.size} of {COUNT} mastered
            </span>
            <a href={pageHref("/playground?tab=proc")} onClick={(e) => plain(e) && onOpen(LABS[0])} className="rounded-lg bg-accent px-4 py-1.5 text-sm font-semibold text-white hover:brightness-110">
              See all {COUNT}
            </a>
          </div>
        </div>
        <ul className="mt-3 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
          {FEATURED.map((id) => (
            <li key={id} className="min-w-0">
              <a href={pageHref(`/playground?tab=proc&proc=${id}`)} onClick={(e) => plain(e) && onGo({ tab: "proc", proc: id })} className="flex h-full flex-col overflow-hidden rounded-xl border border-border bg-panel transition hover:-translate-y-0.5 hover:border-accent/60 hover:shadow-lg">
                <Thumb id={id} className="border-b border-border p-2" />
                <span className="p-2.5">
                  <span className="block text-base leading-tight font-semibold">{PROC_META[id].name}</span>
                  <span className="mt-0.5 block text-sm leading-snug text-foreground/75 max-sm:hidden">{PROC_META[id].line}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-2.5 text-sm text-foreground/80">
          Also: IoU, RoI pooling, max pooling, anchors, softmax, SVM, decision trees, backpropagation, attention, tokenization, vector search, GANs, diffusion, the losses of YOLO, and{" "}
          <button type="button" onClick={() => onGo({ tab: "proc", proc: COMPARE })} className="font-medium text-accent-2 underline-offset-2 hover:underline">
            six classifiers on one dataset
          </button>
          .
        </p>
      </section>

      <h2 className={`mt-5 ${heading}`}>Labs</h2>
      <ul className="mt-1.5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-6">
        {LABS.filter((l) => l.id !== "proc").map((lab, i) => {
          const n = missionsOf(lab.id).length;
          return (
            <li key={lab.id} className={`min-w-0 ${i < 2 ? "lg:col-span-3" : "lg:col-span-2"}`}>
              <a
                href={pageHref(`/playground?tab=${lab.id}`)}
                onClick={(e) => plain(e) && onOpen(lab)}
                className="group flex h-full min-w-0 items-stretch overflow-hidden rounded-xl border border-border bg-panel/80 transition hover:-translate-y-0.5 hover:border-accent/60 hover:shadow-lg focus-visible:border-accent"
                data-hub-card={lab.id}
              >
                <span className="grid w-2/5 shrink-0 place-items-center border-r border-border bg-background/50 p-1.5">
                  <LabArt id={lab.id} />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-1 p-3">
                  <span className="text-base leading-tight font-semibold">{lab.name}</span>
                  <span className="text-sm leading-snug text-foreground/80">{lab.line}</span>
                  <span className="mt-auto flex items-center gap-2 pt-1 text-xs text-foreground/65">
                    <span className="font-semibold text-accent-2">Open →</span>
                    {n > 0 && <span>{n} missions</span>}
                  </span>
                </span>
              </a>
            </li>
          );
        })}
      </ul>

      <div className="mt-5 flex flex-wrap items-baseline gap-x-3">
        <h2 className={heading}>Or start with a mission</h2>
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
