"use client";

import { useState } from "react";
import { DemoFrame } from "./ui";
import { Choice, ChoiceRow } from "./toolbox/Choice";
import { LIBS, STAGES, TASKS } from "./toolbox/cvLibraries";
import type { Lib, Stage, Task } from "./toolbox/cvLibraries";

function LibCard({ lib, open, onToggle }: { lib: Lib; open: boolean; onToggle: () => void }) {
  return (
    <div className="flex min-w-0 flex-col rounded-xl border border-border bg-panel p-4">
      <div className="flex items-start justify-between gap-2 flex-wrap">
        <h5 className="leading-tight font-semibold">{lib.name}</h5>
        <span
          className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
            lib.browser ? "bg-emerald-400/15 text-emerald-300" : "bg-soft text-foreground/55"
          }`}
          title={lib.browser ? "Works in the code cells of this site" : "Install it on your computer or in Colab"}
        >
          {lib.browser ? "runs in this browser" : "Colab or local"}
        </span>
      </div>
      <p className="mt-2 text-sm text-foreground/80">{lib.what}</p>
      <dl className="mt-2 space-y-0.5 text-xs text-foreground/65">
        <div>
          <dt className="inline font-semibold text-foreground/75">Who: </dt>
          <dd className="inline">{lib.who}</dd>
        </div>
        {lib.license && (
          <div>
            <dt className="inline font-semibold text-foreground/75">License: </dt>
            <dd className="inline">{lib.license}</dd>
          </div>
        )}
        <div className="flex flex-wrap gap-1 pt-1">
          {lib.stages.map((s) => (
            <span key={s} className="rounded bg-soft px-1.5 py-0.5 text-[10px]">
              {STAGES.find((x) => x.id === s)?.label}
            </span>
          ))}
        </div>
      </dl>
      <code className="mt-3 block overflow-x-auto rounded-md bg-inset px-2 py-1.5 font-mono text-xs whitespace-pre text-accent-2">{lib.install}</code>
      <button type="button" onClick={onToggle} aria-expanded={open} className="mt-2 self-start text-xs font-medium text-accent hover:underline">
        {open ? "Hide the example" : "Show a typical example"}
      </button>
      {open && <pre className="mt-2 overflow-x-auto rounded-md bg-inset p-2 font-mono text-[11.5px] leading-relaxed text-foreground/85">{lib.snippet}</pre>}
    </div>
  );
}

export function CvStackExplorer() {
  const [task, setTask] = useState<Task | "all">("detection");
  const [stage, setStage] = useState<Stage | "all">("all");
  const [browserOnly, setBrowserOnly] = useState(false);
  const [open, setOpen] = useState<Record<string, boolean>>({});

  const shown = LIBS.filter(
    (l) => (task === "all" || l.tasks.includes(task)) && (stage === "all" || l.stages.includes(stage)) && (!browserOnly || l.browser),
  );
  const counts = STAGES.map((s) => LIBS.filter((l) => (task === "all" || l.tasks.includes(task)) && l.stages.includes(s.id)).length);
  const taskName = TASKS.find((t) => t.id === task)?.label ?? "";
  const taskLabel = task === "all" ? "any task" : taskName.charAt(0).toLowerCase() + taskName.slice(1);
  const stageLabel = stage === "all" ? "every stage" : `the stage "${STAGES.find((s) => s.id === stage)?.label.toLowerCase()}"`;

  return (
    <DemoFrame
      title="The computer vision toolkit"
      subtitle="Pick what you want to build, then a stage of the project. The cards show the libraries people usually reach for, who makes them, how to install them and a few typical lines of code."
    >
      <div data-demo="cv-stack" className="space-y-4">
        <ChoiceRow label="Task">
          <Choice active={task === "all"} onClick={() => setTask("all")}>
            All
          </Choice>
          {TASKS.map((t) => (
            <Choice key={t.id} active={task === t.id} onClick={() => setTask(t.id)}>
              <span aria-hidden>{t.icon}</span> {t.label}
            </Choice>
          ))}
        </ChoiceRow>

        <div>
          <span className="mb-1.5 block text-xs font-semibold tracking-wider text-foreground/55 uppercase">Stage</span>
          <div className="flex flex-wrap items-stretch gap-1" role="group" aria-label="Project stage">
            <Choice active={stage === "all"} onClick={() => setStage("all")}>
              All stages
            </Choice>
            {STAGES.map((s, i) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setStage(s.id)}
                aria-pressed={stage === s.id}
                disabled={counts[i] === 0}
                className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-sm transition disabled:opacity-35 ${
                  stage === s.id ? "bg-accent text-white" : "border border-border bg-soft text-foreground/80 hover:bg-soft-strong"
                }`}
              >
                <span className="font-mono text-xs opacity-70">{i + 1}</span> {s.label}
                <span className={`rounded-full px-1.5 text-[10px] ${stage === s.id ? "bg-white/25" : "bg-soft-strong"}`}>{counts[i]}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-foreground/70" aria-live="polite">
            {shown.length} {shown.length === 1 ? "library" : "libraries"} for {taskLabel}, {stageLabel}.
          </p>
          <label className="flex items-center gap-2 text-sm text-foreground/80">
            <input type="checkbox" checked={browserOnly} onChange={(e) => setBrowserOnly(e.target.checked)} />
            Only what runs in this browser
          </label>
        </div>

        {shown.length === 0 ? (
          <p className="rounded-lg border border-border bg-soft p-4 text-sm text-foreground/70">
            Nothing matches. Most deep learning libraries need a real Python install or Colab; switch off the browser filter or pick another stage.
          </p>
        ) : (
          <div className="@container">
            <div className="grid gap-3 @xl:grid-cols-2 @4xl:grid-cols-3">
            {shown.map((l) => (
              <LibCard key={l.id} lib={l} open={!!open[l.id]} onToggle={() => setOpen((o) => ({ ...o, [l.id]: !o[l.id] }))} />
            ))}
            </div>
          </div>
        )}
        <p className="text-xs text-foreground/50">
          Licenses are listed only where they are clear; check each project&apos;s page before you ship a product. &quot;Runs in this browser&quot; means it works in this
          site&apos;s code cells.
        </p>
      </div>
    </DemoFrame>
  );
}
