"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { isLoading, openLoaderDetails, preloadPython, restartPython, runPython, useLoader } from "@/lib/python";
import { record, useRecords } from "@/lib/progress";
import { lessonSlugFromPath } from "../content/Quiz";

const Editor = dynamic(() => import("../python/CodeEditor"), {
  ssr: false,
  loading: () => <div className="h-32 animate-pulse bg-[#282c34]" />,
});

type TestResult = { ok: boolean; msg: string };

function Confetti() {
  const colors = ["#7c5cff", "#22d3ee", "#f472b6", "#fbbf24", "#34d399"];
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 h-0 overflow-visible" aria-hidden>
      {Array.from({ length: 28 }, (_, i) => (
        <span
          key={i}
          className="absolute h-2 w-1.5 rounded-sm"
          style={{
            left: `${(i * 37) % 100}%`,
            background: colors[i % colors.length],
            animation: `confetti-fall ${0.9 + ((i * 13) % 7) / 10}s ease-out ${((i * 7) % 5) / 20}s forwards`,
          }}
        />
      ))}
    </div>
  );
}

export default function ExerciseClient({
  id,
  title,
  starter,
  tests,
  solution,
  hints,
  children,
}: {
  id: string;
  title: string;
  starter: string;
  tests: string;
  solution: string;
  hints: ReactNode[];
  children: ReactNode;
}) {
  const [code, setCode] = useState(starter);
  const [running, setRunning] = useState(false);
  const [output, setOutput] = useState("");
  const [error, setError] = useState<string>();
  const [images, setImages] = useState<string[]>([]);
  const [results, setResults] = useState<TestResult[] | null>(null);
  const [hintsShown, setHintsShown] = useState(0);
  const [showSolution, setShowSolution] = useState(false);
  const [celebrate, setCelebrate] = useState(0);
  const [itemKey, setItemKey] = useState<string | null>(null);
  const [runs, setRuns] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const loader = useLoader();
  const records = useRecords();

  useEffect(() => {
    // The lesson slug is only known in the browser (the same component renders in every lesson).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setItemKey(`${lessonSlugFromPath()}/${id}`);
  }, [id]);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          preloadPython(starter + "\n" + tests);
          io.disconnect();
        }
      },
      { rootMargin: "400px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [starter, tests]);

  const best = itemKey ? records[`exercise:${itemKey}`] : undefined;
  const passedBefore = best && best.score >= best.total;
  const passed = results !== null && results.length > 0 && results.every((r) => r.ok);

  async function check() {
    if (running) return;
    setRunning(true);
    setOutput("");
    setError(undefined);
    setImages([]);
    setResults(null);
    const run = await runPython(code, {
      onStdout: (t) => setOutput((o) => o + t),
      onStderr: (t) => setOutput((o) => o + t),
    });
    let res: TestResult[];
    if (!run.ok) {
      setError(run.error);
      res = [{ ok: false, msg: "Your code stopped with an error before the tests could run. Read the message above." }];
    } else {
      setImages(run.images);
      const graded = await runPython(`__grade(${JSON.stringify(tests)})`);
      try {
        res = graded.ok && graded.result ? JSON.parse(graded.result) : [{ ok: false, msg: graded.error ?? "The tests could not run." }];
      } catch {
        res = [{ ok: false, msg: "The tests returned an unexpected result." }];
      }
    }
    setResults(res);
    setRunning(false);
    setRuns((n) => n + 1);
    const score = res.filter((r) => r.ok).length;
    if (itemKey) record("exercise", itemKey, score, Math.max(1, res.length));
    if (res.length > 0 && score === res.length) setCelebrate((c) => c + 1);
  }

  const btn = "rounded-lg px-3 py-1.5 text-sm font-medium transition disabled:opacity-40";

  return (
    <div ref={rootRef} data-exercise={id} data-wide data-runs={runs} className="relative my-10 overflow-hidden rounded-2xl border-2 border-pink-400/40 bg-panel shadow-xl shadow-black/20">
      {celebrate > 0 && <Confetti key={celebrate} />}
      <div className="not-prose flex flex-wrap items-center gap-2 border-b border-border bg-gradient-to-r from-pink-500/15 to-accent/10 px-5 py-3">
        <span className="rounded-md bg-pink-500 px-2 py-0.5 text-[10px] font-bold tracking-wider text-white uppercase">Exercise</span>
        <h4 className="font-semibold">{title}</h4>
        {(passedBefore || passed) && (
          <span className="ml-auto rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">✓ Passed</span>
        )}
        {!passedBefore && !passed && best && (
          <span className="ml-auto rounded-full bg-amber-400/15 px-2.5 py-0.5 text-xs font-semibold text-amber-300">
            Best: {best.score}/{best.total}
          </span>
        )}
      </div>

      <div className="prose prose-sm max-w-none px-5 pt-4 dark:prose-invert prose-code:before:content-none prose-code:after:content-none">
        {children}
      </div>

      {/* Everything below is UI, not lesson text: keep the outer prose styles away from it. */}
      <div className="not-prose">
      <div className="mx-5 my-4 overflow-hidden rounded-xl border border-white/10 bg-[#282c34]">
        <div className="flex items-center justify-between border-b border-white/10 bg-black/20 px-3 py-1.5 font-mono text-xs text-[#9aa3bd]">
          <span>your_solution.py</span>
          <span>Shift+Enter to check</span>
        </div>
        <Editor value={code} onChange={setCode} onRun={check} />
      </div>

      <div className="flex flex-wrap items-center gap-2 px-5">
        {running ? (
          <button onClick={restartPython} className={`${btn} bg-red-500/90 text-white`}>
            ■ Stop
          </button>
        ) : (
          <button onClick={check} className={`${btn} bg-pink-500 text-white hover:brightness-110`}>
            ✓ Run & check
          </button>
        )}
        {hints.length > 0 && (
          <button onClick={() => setHintsShown((h) => Math.min(hints.length, h + 1))} disabled={hintsShown >= hints.length} className={`${btn} border border-border bg-soft hover:bg-soft-strong`}>
            💡 Hint {hintsShown < hints.length ? `(${hintsShown + 1} of ${hints.length})` : ""}
          </button>
        )}
        {solution && (
          <button
            onClick={() => {
              if (showSolution || results || window.confirm("Try it yourself first? Click OK to see the solution anyway.")) setShowSolution((s) => !s);
            }}
            className={`${btn} border border-border bg-soft hover:bg-soft-strong`}
          >
            {showSolution ? "Hide solution" : "Show solution"}
          </button>
        )}
        <button onClick={() => setCode(starter)} className={`${btn} ml-auto text-foreground/60 hover:bg-soft`}>
          Reset code
        </button>
      </div>

      {running && (
        <div className="mx-5 mt-4 flex items-center gap-2 text-sm text-accent-2">
          <span className="h-3 w-3 animate-spin rounded-full border-2 border-accent-2 border-t-transparent" />
          {isLoading(loader.phase) ? (
            <>
              Setting up Python…
              <button onClick={openLoaderDetails} className="text-xs underline">
                details
              </button>
            </>
          ) : (
            "Running your code and the tests…"
          )}
        </div>
      )}

      {(output || error || images.length > 0) && (
        <div className="mx-5 mt-4 max-h-72 overflow-auto rounded-xl bg-[#1e2127] px-4 py-3 font-mono text-[13px] text-[#e6e9f2]">
          {output && <pre className="whitespace-pre-wrap">{output}</pre>}
          {images.map((src, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={i} src={`data:image/png;base64,${src}`} alt={`Plot ${i + 1}`} className="my-2 max-w-full rounded-lg bg-white" />
          ))}
          {error && (
            <pre data-error className="whitespace-pre-wrap text-[#f87171]">
              {error}
            </pre>
          )}
        </div>
      )}

      {results && (
        <div className="pop-in mx-5 mt-4">
          <div className={`mb-2 text-sm font-semibold ${passed ? "text-emerald-300" : "text-amber-300"}`}>
            {passed ? `🎉 All ${results.length} tests passed!` : `${results.filter((r) => r.ok).length} of ${results.length} tests passed`}
          </div>
          <ul className="space-y-1">
            {results.map((r, i) => (
              <li key={i} data-test={r.ok ? "pass" : "fail"} className={`flex gap-2 rounded-lg px-3 py-1.5 text-sm ${r.ok ? "bg-emerald-500/10" : "bg-red-500/10"}`}>
                <span className={r.ok ? "text-emerald-300" : "text-red-300"}>{r.ok ? "✓" : "✗"}</span>
                <span className="text-foreground/85">{r.msg}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {hintsShown > 0 && (
        <div className="mx-5 mt-4 space-y-2">
          {hints.slice(0, hintsShown).map((h, i) => (
            <div key={i} className="pop-in rounded-lg border border-amber-400/30 bg-amber-400/10 px-4 py-2.5 text-sm">
              <span className="mr-1 font-semibold text-amber-300">Hint {i + 1}:</span>
              <span className="[&_code]:rounded [&_code]:bg-soft-strong [&_code]:px-1 [&_p]:inline">{h}</span>
            </div>
          ))}
        </div>
      )}

      {showSolution && (
        <div className="pop-in mx-5 mt-4">
          <p className="mb-1 text-xs font-semibold tracking-wider text-foreground/50 uppercase">Solution</p>
          <pre className="overflow-x-auto rounded-xl bg-[#1e2127] p-4 font-mono text-[13px] text-[#e6e9f2]">{solution}</pre>
          <button onClick={() => setCode(solution)} className="mt-2 text-xs text-accent-2 hover:underline">
            Copy the solution into the editor
          </button>
        </div>
      )}
      <div className="h-5" />
      </div>
    </div>
  );
}
