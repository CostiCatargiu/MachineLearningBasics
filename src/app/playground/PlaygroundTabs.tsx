"use client";

import { pageHref } from "@/lib/site";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { KeyboardEvent, ReactNode } from "react";
import { ImageLab } from "@/components/playground/ImageLab";
import type { ImagePreset } from "@/components/playground/ImageLab";
import { DetectionLab } from "@/components/playground/DetectionLab";
import type { DetPreset } from "@/components/playground/DetectionLab";
import { LiveDetector } from "@/components/playground/LiveDetector";
import type { LivePreset } from "@/components/playground/LiveDetector";
import { PythonExamples, openPythonExample } from "@/components/playground/PythonExamples";
import { OpsLab } from "@/components/playground/OpsLab";
import type { OpsPreset } from "@/components/playground/OpsLab";
import { DemoGalleryTab } from "@/components/playground/DemoGalleryTab";
import { Hub } from "@/components/playground/Hub";
import type { Target } from "@/components/playground/hub/finder";
import { writeDemo } from "@/components/playground/gallery/url";
import { FixLab } from "@/components/playground/fix/FixLab";
import { openCase } from "@/components/playground/fix/store";
import { TeachLab } from "@/components/playground/teach/TeachLab";
import type { TeachPreset } from "@/components/playground/teach/TeachLab";
import { ProceduresLab } from "@/components/playground/proc/ProceduresLab";
import { openProc } from "@/components/playground/proc/store";
import { LAB_GUIDES } from "@/components/playground/labGuides";
import type { LabExample } from "@/components/playground/labGuides";
import { LABS, LAB_BY_ID } from "@/components/playground/labs";
import { MISSION_BY_ID, missionsOf } from "@/components/playground/missions";
import type { Mission, TabId } from "@/components/playground/missions";
import { MissionsPanel } from "@/components/playground/missions/MissionsPanel";
import { MissionBar } from "@/components/playground/missions/MissionBar";
import { Popover } from "@/components/playground/missions/Popover";
import { Tip } from "@/components/playground/Tip";
import { subscribeUrl, useDoneMissions, useOpenMission, writeHubUrl, writePlaygroundUrl } from "@/components/playground/missions/store";

const IDS = LABS.map((l) => l.id);
type View = TabId | "hub";

// The view lives in the address bar: ?tab=<lab> opens a lab, a link with only ?mission= opens the lab of
// that mission, and a plain /playground shows the hub. The server renders the hub.
function readView(): View {
  const q = new URLSearchParams(window.location.search);
  const t = q.get("tab");
  if (IDS.includes(t as TabId)) return t as TabId;
  return MISSION_BY_ID[q.get("mission") ?? ""]?.tab ?? "hub";
}

type Loaded = { id: string | null; n: number; image: ImagePreset | null; det: DetPreset | null; ops?: OpsPreset | null; live?: LivePreset | null; teach?: TeachPreset | null };
type Pop = { tab: TabId; which: "howto" | "missions" } | null;

/**
 * The Playground: a hub with one card per lab, or one lab at a time under a compact tab strip and a lab
 * header (breadcrumb, one line on the lab, How to use, Missions). The open mission sits on the right of
 * the tool on wide screens and above it on smaller ones. All labs stay mounted, so work is kept when switching.
 */
export function PlaygroundTabs() {
  const view = useSyncExternalStore(subscribeUrl, readView, () => "hub" as View);
  const open = useOpenMission();
  const done = useDoneMissions();
  const [loaded, setLoaded] = useState<Loaded>({ id: null, n: 0, image: null, det: null });
  const [pop, setPop] = useState<Pop>(null);
  /** The lab example that was loaded last, for its "Look" line. */
  const [example, setExample] = useState<{ tab: TabId; i: number } | null>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const rootRef = useRef<HTMLDivElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const isHub = view === "hub";
  const active: TabId | null = isHub ? null : view;

  // the presets of a mission, as new lab state; n changes on every load so the same mission can be loaded again
  const presetsFor = (m: Mission, n: number, compare = false): Loaded => {
    if (m.tab === "images") return { ...loaded, id: m.id, n, image: { ...(compare && m.compare ? m.compare.preset : m.preset), n } };
    if (m.tab === "detection") return { ...loaded, id: m.id, n, det: { ...(compare && m.compare ? m.compare.preset : m.preset), n } };
    if (m.tab === "ops") return { ...loaded, id: m.id, n, ops: { ...(compare && m.compare ? m.compare.preset : m.preset), n } };
    if (m.tab === "live") return { ...loaded, id: m.id, n, live: { ...(compare && m.compare ? m.compare.preset : m.preset), n } };
    return { ...loaded, id: m.id, n };
  };

  // a mission named in the address bar (a deep link, or back and forward) loads its preset once
  if (open && open.id !== loaded.id) setLoaded(presetsFor(open, loaded.n + 1));
  if (!open && loaded.id !== null) setLoaded({ ...loaded, id: null });

  // the Python tab shows the example in the hash; a deep link has no hash yet
  useEffect(() => {
    if (open?.tab === "python" && !window.location.hash) openPythonExample(open.example);
  }, [open]);

  // keep the strip right under the site header, and tell the mission side panel where the strip ends
  useEffect(() => {
    const header = document.querySelector("body > header, header");
    const strip = stripRef.current;
    const root = rootRef.current;
    if (!header || !strip || !root) return;
    const fit = () => {
      const h = Math.round(header.getBoundingClientRect().height);
      strip.style.top = `${h}px`;
      root.style.setProperty("--pg-sticky", `${h + Math.round(strip.getBoundingClientRect().height)}px`);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(header);
    ro.observe(strip);
    return () => ro.disconnect();
  }, [isHub]);

  // phones: the strip scrolls sideways, so bring the selected lab into view
  useEffect(() => {
    const el = active ? tabRefs.current[active] : null;
    const row = el?.parentElement;
    if (!el || !row) return;
    const left = el.offsetLeft - row.offsetLeft;
    if (left < row.scrollLeft || left + el.offsetWidth > row.scrollLeft + row.clientWidth) row.scrollTo({ left: Math.max(0, left - 8) });
  }, [active]);

  const select = (id: TabId) => {
    setPop(null);
    if (id !== active) writePlaygroundUrl(id, open?.tab === id ? open.id : null, view === "hub");
  };

  const toHub = () => {
    setPop(null);
    writeHubUrl();
    window.scrollTo({ top: 0 });
  };

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const i = active ? IDS.indexOf(active) : 0;
    const next =
      e.key === "ArrowRight" ? IDS[(i + 1) % IDS.length] : e.key === "ArrowLeft" ? IDS[(i + IDS.length - 1) % IDS.length] : e.key === "Home" ? IDS[0] : e.key === "End" ? IDS[IDS.length - 1] : null;
    if (!next) return;
    e.preventDefault();
    select(next);
    tabRefs.current[next]?.focus();
  };

  /** Brings the top of the mission bar under the strip if it is out of view. */
  const showBar = () => {
    requestAnimationFrame(() => {
      const bar = barRef.current;
      const strip = stripRef.current;
      if (!bar || !strip) return;
      const top = bar.getBoundingClientRect().top - strip.getBoundingClientRect().bottom;
      if (top < 0 || top > window.innerHeight * 0.6) window.scrollBy({ top: top - 8, behavior: "smooth" });
    });
  };

  const start = (m: Mission, compare = false) => {
    setPop(null);
    setExample(null);
    setLoaded(presetsFor(m, loaded.n + 1, compare));
    if (m.tab === "python") openPythonExample(m.example);
    writePlaygroundUrl(m.tab, m.id, view === "hub");
    if (!compare) showBar();
  };

  /** Opens one item of the start page: its search results and its "I want to" links. */
  const goTo = (t: Target) => {
    if (t.tab === "mission") return start(t.mission);
    if (t.tab === "proc") return openProc(t.proc);
    setExample(null);
    const n = loaded.n + 1;
    if (t.tab === "ops") setLoaded({ ...loaded, id: null, n, ops: { op: t.op, n } });
    if (t.tab === "images") setLoaded({ ...loaded, id: null, n, image: { ...t.preset, n } });
    writePlaygroundUrl(t.tab, null, true);
    if (t.tab === "python") openPythonExample(t.example);
    if (t.tab === "gallery") writeDemo(t.demo);
    if (t.tab === "fix" && t.case) openCase(t.case);
    window.scrollTo({ top: 0 });
  };

  /** Loads one of the lab's own examples and shows what to look at. */
  const loadExample = (e: LabExample, i: number) => {
    const n = loaded.n + 1;
    const t = e.to;
    if (t.tab === "ops") setLoaded({ ...loaded, id: null, n, ops: { ...t.preset, n } });
    if (t.tab === "images") setLoaded({ ...loaded, id: null, n, image: { ...t.preset, n } });
    if (t.tab === "detection") setLoaded({ ...loaded, id: null, n, det: { ...t.preset, n } });
    if (t.tab === "live") setLoaded({ ...loaded, id: null, n, live: { ...t.preset, n } });
    if (t.tab === "teach") setLoaded({ ...loaded, id: null, n, teach: { ...t.preset, n } });
    writePlaygroundUrl(t.tab, null);
    if (t.tab === "fix") openCase(t.case);
    if (t.tab === "python") openPythonExample(t.example);
    if (t.tab === "gallery") writeDemo(t.demo);
    setExample({ tab: t.tab, i });
  };

  const close = () => {
    setLoaded({ ...loaded, id: null });
    if (active) writePlaygroundUrl(active, null);
  };

  const popOpen = (which: "howto" | "missions") => !!active && pop?.tab === active && pop.which === which;
  const setPopOpen = (which: "howto" | "missions") => (v: boolean) => setPop(v && active ? { tab: active, which } : null);

  return (
    <div ref={rootRef}>
      {view === "hub" && <Hub done={done} onOpen={(lab) => select(lab.id)} onMission={(m) => start(m)} onGo={goTo} />}

      <div hidden={view === "hub"}>
        <div ref={stripRef} className="sticky top-[55px] z-30 -mx-4 border-b border-border bg-background/90 px-4 py-1.5 backdrop-blur sm:-mx-7 sm:px-7" data-tab-strip>
          <div className="flex min-w-0 items-center gap-1.5">
            <Tip text="Back to the Playground start page, with a card for each lab.">
              <button
                type="button"
                onClick={toHub}
                className="flex shrink-0 items-center gap-1 rounded-md border border-border bg-panel/70 px-2 py-1 text-xs font-medium text-foreground/85 hover:border-accent/50 hover:bg-soft-strong"
                data-all-labs
              >
                <svg viewBox="0 0 12 12" aria-hidden className="h-3 w-3">
                  <path d="M7.5 2.5 4 6l3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                All labs
              </button>
            </Tip>
            <span aria-hidden className="h-5 w-px shrink-0 bg-border" />
            <div role="tablist" aria-label="Labs" aria-orientation="horizontal" onKeyDown={onKey} className="flex min-w-0 gap-1 overflow-x-auto">
              {LABS.map((t) => {
                const on = t.id === active;
                return (
                  <Tip key={t.id} text={`${t.name}: ${t.line}`}>
                  <button
                    ref={(el) => {
                      tabRefs.current[t.id] = el;
                    }}
                    type="button"
                    role="tab"
                    id={`tab-${t.id}`}
                    aria-selected={on}
                    aria-controls={`panel-${t.id}`}
                    tabIndex={on || (!active && t.id === IDS[0]) ? 0 : -1}
                    data-playground-tab={t.id}
                    onClick={() => select(t.id)}
                    className={`flex shrink-0 items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-semibold whitespace-nowrap transition sm:text-sm ${
                      on ? "border-accent bg-accent text-white shadow shadow-accent/30" : "border-transparent text-foreground/80 hover:border-border hover:bg-soft-strong hover:text-foreground"
                    }`}
                  >
                    <span aria-hidden className="text-sm leading-none">
                      {t.icon}
                    </span>
                    <span>{t.short}</span>
                  </button>
                  </Tip>
                );
              })}
            </div>
          </div>
          {open && open.tab === active && (
            // the open mission stays in sight while you scroll the tool; wide screens have the side panel instead
            <div className="mt-1 flex min-w-0 items-center gap-2 text-xs xl:hidden" data-mission-strip>
              <span className="shrink-0 rounded-full bg-accent/15 px-1.5 py-px font-semibold text-accent-2">Mission</span>
              <span className="min-w-0 flex-1 truncate font-medium">{open.title}</span>
              <Tip text="Scroll to the mission's steps and open them.">
                <button type="button" onClick={showBar} className="shrink-0 rounded-md border border-border px-1.5 py-px hover:bg-soft-strong">
                  Steps
                </button>
              </Tip>
              <Tip text="Leave the mission. The lab keeps its current settings.">
                <button type="button" onClick={close} className="shrink-0 rounded-md border border-border px-1.5 py-px hover:bg-soft-strong" aria-label="Close the mission">
                  ×
                </button>
              </Tip>
            </div>
          )}
        </div>

        {active && (
          <LabHeader
            tab={active}
            onHub={toHub}
            example={example?.tab === active ? example.i : null}
            onExample={loadExample}
            howto={popOpen("howto")}
            onHowto={setPopOpen("howto")}
            missions={popOpen("missions")}
            onMissions={setPopOpen("missions")}
            panel={<MissionsPanel missions={missionsOf(active)} done={done} openId={open?.id ?? null} onPick={(m) => start(m)} />}
            doneCount={missionsOf(active).filter((m) => done.has(m.id)).length}
          />
        )}

        {LABS.map((t) => {
          const withMission = !!open && open.tab === t.id;
          return (
            <div
              key={t.id}
              role="tabpanel"
              id={`panel-${t.id}`}
              aria-labelledby={`tab-${t.id}`}
              hidden={t.id !== active}
              tabIndex={0}
              className={`mt-2 focus-visible:outline-none ${withMission ? "xl:grid xl:grid-cols-[minmax(0,1fr)_20rem] xl:items-start xl:gap-3" : ""}`}
              data-panel={t.id}
            >
              {withMission && open && (
                <aside ref={barRef} aria-label="Mission" className="pg-side mb-2 min-w-0 scroll-mt-28 xl:order-2 xl:mb-0">
                  <MissionBar key={open.id} mission={open} done={done} onLoad={() => start(open)} onCompare={() => start(open, true)} onNext={(m) => start(m)} onClose={close} />
                </aside>
              )}
              <div className="min-w-0">
                {/* mounted only while shown: its state is in the address bar, and a hidden player should not run */}
                {t.id === "proc" && active === "proc" && <ProceduresLab />}
                {t.id === "teach" && <TeachLab preset={loaded.teach} />}
                {t.id === "fix" && active === "fix" && <FixLab />}
                {t.id === "ops" && <OpsLab preset={loaded.ops} />}
                {t.id === "gallery" && <DemoGalleryTab />}
                {t.id === "images" && <ImageLab preset={loaded.image} />}
                {t.id === "detection" && <DetectionLab preset={loaded.det} />}
                {t.id === "live" && <LiveDetector preset={loaded.live} />}
                {t.id === "python" && <PythonExamples />}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Breadcrumb, the lab's name and one line on it, with How to use and Missions as panels that open on demand. */
function LabHeader({
  tab,
  onHub,
  example,
  onExample,
  howto,
  onHowto,
  missions,
  onMissions,
  panel,
  doneCount,
}: {
  tab: TabId;
  onHub: () => void;
  /** The lab example that is loaded, by its position in LAB_GUIDES. */
  example: number | null;
  onExample: (e: LabExample, i: number) => void;
  howto: boolean;
  onHowto: (v: boolean) => void;
  missions: boolean;
  onMissions: (v: boolean) => void;
  panel: ReactNode;
  doneCount: number;
}) {
  const lab = LAB_BY_ID[tab];
  const guide = LAB_GUIDES[tab];
  const n = missionsOf(tab).length;
  return (
    <div className="relative mt-2" data-lab-header={tab}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        {/* the breadcrumb ends in the lab's name, which is also the page heading */}
        <nav aria-label="Breadcrumb" className="flex shrink-0 items-center">
          <ol className="flex items-center gap-1.5">
            <li className="text-sm text-foreground/70">
              <a
                href={pageHref("/playground")}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
                  e.preventDefault();
                  onHub();
                }}
                className="hover:text-foreground hover:underline"
                data-breadcrumb-hub
              >
                Playground
              </a>
            </li>
            <li aria-hidden className="text-sm text-foreground/60">
              ›
            </li>
            <li aria-current="page">
              <h1 className="text-xl leading-tight font-bold tracking-tight">{lab.name}</h1>
            </li>
          </ol>
        </nav>
        <p className="min-w-0 flex-1 basis-72 text-sm leading-snug text-foreground/80" data-lab-line>
          {lab.line}
        </p>
        <div className="flex shrink-0 items-center gap-1.5">
          <Popover label="How to use" name={`How to use the ${lab.name}`} open={howto} onOpenChange={onHowto} data="howto" tip="What this lab is for, how to start and what to look for.">
            <p className="mb-2.5 text-sm leading-snug">
              <b>What it is for.</b> {guide.use}
            </p>
            <ol className="flex flex-col gap-1.5" data-howto-steps>
              {lab.steps.map((s, i) => (
                <li key={i} className="flex gap-2 text-sm leading-snug">
                  <span aria-hidden className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-accent text-[11px] font-bold text-white">
                    {i + 1}
                  </span>
                  <span className="min-w-0 text-foreground/90">{s}</span>
                </li>
              ))}
            </ol>
            <p className="mt-2.5 border-l-4 border-amber-400 pl-2 text-sm leading-snug">
              <b>Look for.</b> {guide.look}
            </p>
          </Popover>
          {n > 0 && (
            <Popover
              label={
                <>
                  Missions <span className="rounded-full bg-soft-strong px-1.5 text-[11px] tabular-nums">{doneCount > 0 ? `${doneCount}/${n}` : n}</span>
                </>
              }
              name={`Missions of the ${lab.name}`}
              open={missions}
              onOpenChange={onMissions}
              wide
              data="missions"
              tip={`Guided tasks built on the lessons' examples: ${doneCount} of ${n} done in this lab.`}
            >
              {panel}
            </Popover>
          )}
        </div>
      </div>
      {guide.examples.length > 0 && (
        <div className="mt-2" data-lab-examples={tab}>
          <div className="flex items-center gap-1.5 max-sm:overflow-x-auto max-sm:pb-1 sm:flex-wrap">
            <span className="shrink-0 text-sm font-semibold">Start with an example:</span>
            {guide.examples.map((e, i) => (
              <button
                key={e.label}
                type="button"
                aria-pressed={example === i}
                onClick={() => onExample(e, i)}
                className={`shrink-0 rounded-full border px-2.5 py-0.5 text-sm font-medium whitespace-nowrap transition ${example === i ? "border-accent bg-accent text-white" : "border-accent/40 bg-panel hover:border-accent hover:bg-accent/10"}`}
              >
                {e.label}
              </button>
            ))}
          </div>
          <div aria-live="polite">
            {example !== null && (
              <p className="mt-1.5 border-l-4 border-amber-400 pl-2.5 text-sm leading-snug" data-lab-look>
                <b>Look: </b>
                {guide.examples[example].look}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
