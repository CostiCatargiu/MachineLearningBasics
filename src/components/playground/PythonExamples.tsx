"use client";

import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import CodeCellClient from "@/components/python/CodeCellClient";
import { examples } from "./python/examples";
import { Tip } from "./Tip";
import { lessonOf, runTimeLabels, runTimeOf, topics, type Example, type Topic } from "./python/types";

const HASH_EVENT = "playground-hash";

function subscribeHash(cb: () => void) {
  window.addEventListener("hashchange", cb);
  window.addEventListener(HASH_EVENT, cb);
  return () => {
    window.removeEventListener("hashchange", cb);
    window.removeEventListener(HASH_EVENT, cb);
  };
}

const readHash = () => decodeURIComponent(window.location.hash.slice(1));

/** Puts the example id in the address bar without adding a history entry or scrolling. */
function writeHash(id: string) {
  history.replaceState(history.state, "", `#${id}`);
  window.dispatchEvent(new Event(HASH_EVENT));
}

/** Opens an example by its id, for links and presets elsewhere on the page. */
export function openPythonExample(id: string) {
  if (examples.some((e) => e.id === id)) writeHash(id);
}

const topicLabel = Object.fromEntries(topics.map((t) => [t.id, t.label])) as Record<Topic, string>;

function matches(query: string, e: Example) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const hay = `${e.title} ${e.about} ${topicLabel[e.topic]} ${e.level} ${e.id}`.toLowerCase();
  return words.every((w) => hay.includes(w));
}


export function PythonExamples() {
  const hash = useSyncExternalStore(subscribeHash, readHash, () => "");
  const [topic, setTopic] = useState<Topic | "all">("all");
  const [query, setQuery] = useState("");

  const ex = examples.find((e) => e.id === hash) ?? examples[0];
  const lesson = lessonOf(ex.lesson);

  const shown = useMemo(
    () =>
      examples.filter(
        (e) =>
          (topic === "all" || e.topic === topic) &&
          matches(query, e),
      ),
    [topic, query],
  );
  // Choosing a topic also opens its first example, unless the open one already belongs to it.
  function chooseTopic(next: Topic | "all") {
    setTopic(next);
    if (next !== "all" && ex.topic !== next) {
      const first = examples.find((e) => e.topic === next && matches(query, e));
      if (first) writeHash(first.id);
    }
  }

  const groups = topics
    .map((t) => ({ ...t, items: shown.filter((e) => e.topic === t.id) }))
    .filter((g) => g.items.length > 0);

  return (
    <div className="grid gap-4 lg:grid-cols-[17rem_minmax(0,1fr)]">
      {/* --pg-sticky is the bottom of the site header and the Playground tab strip */}
      <div className="min-w-0 lg:sticky lg:top-[calc(var(--pg-sticky,100px)+0.5rem)] lg:max-h-[calc(100vh-var(--pg-sticky,100px)-1rem)] lg:self-start lg:overflow-y-auto lg:pr-1">
        <label className="block">
          <span className="sr-only">Search the examples</span>
          <Tip text="Type a word, such as numpy or loss, to shorten the list to the examples that mention it.">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search ${examples.length} examples`}
              className="w-full rounded-lg border border-border bg-panel px-2.5 py-1.5 text-sm text-foreground placeholder:text-foreground/60 focus:border-accent focus:outline-none"
            />
          </Tip>
        </label>
        <label className="mt-1.5 flex items-center gap-2 text-xs text-foreground/75">
          Topic
          <Tip text="Show only the examples of one topic, such as images or neural networks.">
            <select
              value={topic}
              onChange={(e) => chooseTopic(e.target.value as Topic | "all")}
              className="min-w-0 flex-1 rounded-md border border-border bg-panel px-2 py-1 text-sm text-foreground"
              data-python-topic
            >
              <option value="all">All topics</option>
              {topics.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </Tip>
        </label>

        {/* Phones: a select keeps the list short. */}
        <label className="mt-2 block lg:hidden">
          <span className="sr-only">Example</span>
          <Tip text="Open another example in the editor. Your changes to the current one are not kept.">
          <select
            value={shown.some((e) => e.id === ex.id) ? ex.id : ""}
            onChange={(e) => e.target.value && writeHash(e.target.value)}
            className="w-full rounded-lg border border-border bg-panel px-3 py-2 text-sm text-foreground"
          >
            {!shown.some((e) => e.id === ex.id) && <option value="">{shown.length ? "Pick an example" : "No examples match"}</option>}
            {groups.map((g) => (
              <optgroup key={g.id} label={g.label}>
                {g.items.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.title}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          </Tip>
        </label>

        {/* Wide screens: the grouped list. */}
        <nav className="mt-2 hidden lg:block" aria-label="Examples">
          {groups.length === 0 && <p className="text-sm text-foreground/70">No examples match. Try another word.</p>}
          {groups.map((g) => (
            <div key={g.id} className="mb-3">
              <p className="mb-1 text-[11px] font-semibold tracking-wider text-foreground/70 uppercase">{g.label}</p>
              <ul className="space-y-0.5">
                {g.items.map((e) => (
                  <li key={e.id}>
                    <Tip text={`Open in the editor: ${e.about}`}>
                      <button
                        type="button"
                        onClick={() => writeHash(e.id)}
                        aria-current={e.id === ex.id ? "true" : undefined}
                        className={`w-full rounded-md border px-2 py-1 text-left transition ${
                          e.id === ex.id ? "border-accent bg-accent/15" : "border-transparent hover:border-border hover:bg-soft"
                        }`}
                      >
                        <span className="block text-sm font-medium">{e.title}</span>
                        <span className="line-clamp-1 text-xs text-foreground/70">{e.about}</span>
                      </button>
                    </Tip>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      <section className="min-w-0" aria-labelledby="example-title" data-example={ex.id}>
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <h2 id="example-title" className="text-lg leading-tight font-bold tracking-tight">
            {ex.title}
          </h2>
          <span className="flex flex-wrap gap-1 text-[11px]">
            <span className="rounded-full bg-soft-strong px-2 py-px font-medium text-foreground/85">{topicLabel[ex.topic]}</span>
            <span className="rounded-full bg-soft-strong px-2 py-px text-foreground/85">{ex.level === "beginner" ? "Beginner" : "Intermediate"}</span>
            <span className="rounded-full bg-soft-strong px-2 py-px text-foreground/85">Runs: {runTimeLabels[runTimeOf(ex)].toLowerCase()}</span>
          </span>
        </div>
        <div className="[&>div]:mt-1.5 [&>div]:mb-0">
          {/* key: switching examples starts a fresh editor with that example's code */}
          <CodeCellClient key={ex.id} code={ex.code} title={`${ex.id}.py`} tips />
        </div>
        <p className="mt-2 text-sm leading-snug text-foreground/80" data-example-about>
          {ex.about}
          {lesson && (
            <>
              {" "}
              <span className="text-foreground/70">From </span>
              <Link href={lesson.href} className="font-medium text-accent-2 underline-offset-2 hover:underline">
                {lesson.label}
              </Link>
              .
            </>
          )}
        </p>
        {ex.tryThis && (
          <p className="mt-2 rounded-lg border border-border bg-panel/60 px-3 py-2 text-sm">
            <span className="font-semibold text-accent-2">Try this: </span>
            {ex.tryThis}
          </p>
        )}
        <p className="mt-2 text-xs text-foreground/70">
          For PyTorch or TensorFlow, or anything that needs a GPU, download a cell as a notebook (.ipynb) and open it in Google Colab.
        </p>
      </section>
    </div>
  );
}
