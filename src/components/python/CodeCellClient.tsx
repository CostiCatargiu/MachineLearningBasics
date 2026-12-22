"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import type { ReactElement } from "react";
import { Tip } from "@/components/playground/Tip";
import { isLoading, openLoaderDetails, preloadPython, restartPython, runPython, useLoader } from "@/lib/python";
import { useFold } from "./useFold";

const Editor = dynamic(() => import("./CodeEditor"), {
  ssr: false,
  loading: () => <div className="h-24 animate-pulse bg-[#282c34]" />,
});

type Chunk = { kind: "out" | "err"; text: string };

export function makeNotebook(code: string, title?: string) {
  const cells = [];
  if (title) cells.push({ cell_type: "markdown", metadata: {}, source: [`## ${title}`] });
  cells.push({
    cell_type: "code",
    execution_count: null,
    metadata: {},
    outputs: [],
    source: code.split("\n").map((l, i, a) => (i < a.length - 1 ? l + "\n" : l)),
  });
  return JSON.stringify(
    {
      nbformat: 4,
      nbformat_minor: 5,
      metadata: { kernelspec: { name: "python3", display_name: "Python 3" }, language_info: { name: "python" } },
      cells,
    },
    null,
    1,
  );
}

export default function CodeCellClient({
  code,
  title,
  autoRun = false,
  tips = false,
}: {
  code: string;
  title?: string;
  autoRun?: boolean;
  /** Hover tips on the buttons instead of the browser's title tooltips (the Playground uses them). */
  tips?: boolean;
}) {
  // with tips on, the Tip replaces the title, so the browser does not show a second tooltip
  const hint = (text: string, el: ReactElement) => (tips ? <Tip text={text}>{el}</Tip> : el);
  const titleOf = (text: string) => (tips ? undefined : text);
  const [value, setValue] = useState(code);
  const [running, setRunning] = useState(false);
  const [status, setStatus] = useState<string>("");
  const [chunks, setChunks] = useState<Chunk[]>([]);
  const [images, setImages] = useState<string[]>([]);
  const [result, setResult] = useState<string | undefined>();
  const [error, setError] = useState<string | undefined>();
  const [copied, setCopied] = useState(false);
  const [runs, setRuns] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const autoRan = useRef(false);
  const loader = useLoader();
  const fold = useFold();
  const lines = value.split("\n").length;

  // Start downloading Python and this cell's libraries when the cell comes near the screen,
  // so the first Run is fast.
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          preloadPython(code);
          io.disconnect();
        }
      },
      { rootMargin: "400px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [code]);

  async function run() {
    if (running) return;
    setRunning(true);
    setChunks([]);
    setImages([]);
    setResult(undefined);
    setError(undefined);
    setStatus("Running…");
    const res = await runPython(value, {
      onStdout: (t) => setChunks((c) => [...c, { kind: "out", text: t }]),
      onStderr: (t) => setChunks((c) => [...c, { kind: "err", text: t }]),
      onStatus: setStatus,
    });
    setRunning(false);
    setRuns((n) => n + 1);
    setStatus("");
    if (res.ok) {
      setImages(res.images);
      setResult(res.result);
    } else {
      setError(res.error);
    }
  }

  useEffect(() => {
    if (autoRun && !autoRan.current) {
      autoRan.current = true;
      void run();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoRun]);

  function download() {
    const blob = new Blob([makeNotebook(value, title)], { type: "application/x-ipynb+json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = (title ?? "exercise").toLowerCase().replace(/[^a-z0-9]+/g, "-") + ".ipynb";
    a.click();
    URL.revokeObjectURL(a.href);
  }

  async function copy() {
    await navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  const hasOutput = chunks.length > 0 || images.length > 0 || result !== undefined || error;
  const btn =
    "rounded-md px-2.5 py-1 text-xs font-medium text-[#c8cde0] hover:bg-white/10 hover:text-white transition";

  return (
    <div ref={rootRef} data-codecell data-wide data-runs={runs} {...fold.attrs} className="not-prose my-6 overflow-hidden rounded-xl border border-border bg-[#282c34] shadow-lg shadow-black/30">
      <div className="flex items-center gap-1 border-b border-white/10 bg-black/20 px-3 py-1.5">
        {hint(
          fold.folded ? "Unfold the code of this cell." : "Fold the code to one line. The output stays visible.",
          <button
            onClick={fold.toggle}
            className="fold-toggle -ml-1 mr-1 grid h-6 w-6 shrink-0 place-items-center rounded-md text-[#9aa3bd] hover:bg-white/10 hover:text-white"
            aria-expanded={!fold.folded}
            title={titleOf(fold.folded ? "Show the code" : "Hide the code")}
          >
            <svg viewBox="0 0 16 16" className="fold-chevron h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <path d="M4 6l4 4 4-4" />
            </svg>
            <span className="sr-only">{fold.folded ? "Show the code" : "Hide the code"}</span>
          </button>,
        )}
        <span className="mr-2 hidden gap-1.5 sm:flex">
          <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
        </span>
        <span className="truncate font-mono text-xs text-[#9aa3bd]">{title ?? "python"}</span>
        <span className="fold-hint ml-2 hidden shrink-0 text-xs text-[#7d859c]">
          {lines} {lines === 1 ? "line" : "lines"} hidden
        </span>
        <div className="ml-auto flex items-center gap-0.5">
          {hint(
            "Put the code in the editor, with your changes, on the clipboard.",
            <button className={btn} onClick={copy} title={titleOf("Copy code")}>
              {copied ? "Copied" : "Copy"}
            </button>,
          )}
          {hint(
            "Undo your changes and put the original code back in the editor.",
            <button className={btn} onClick={() => setValue(code)} title={titleOf("Restore the original code")}>
              Reset
            </button>,
          )}
          {hint(
            "Download this cell as a notebook and open Google Colab, then choose Upload and pick the file.",
            <button
              className={btn}
              onClick={() => {
                download();
                window.open("https://colab.research.google.com/", "_blank", "noopener");
              }}
              title={titleOf("Download this cell as a notebook and open Google Colab, then choose Upload and pick the file")}
            >
              Colab
            </button>,
          )}
          {running
            ? hint(
                "Stop the running code. Python restarts, so the next run starts fresh.",
                <button className="ml-1 rounded-md bg-red-500/90 px-3 py-1 text-xs font-semibold text-white hover:bg-red-500" onClick={restartPython}>
                  ■ Stop
                </button>,
              )
            : hint(
                "Run the code in your browser with Python (Pyodide). Shift and Enter in the editor does the same.",
                <button className="ml-1 rounded-md bg-accent px-3 py-1 text-xs font-semibold text-white hover:brightness-110" onClick={run} title={titleOf("Run (Shift+Enter)")}>
                  ▶ Run
                </button>,
              )}
        </div>
      </div>
      <div className="fold-body">
        <Editor value={value} onChange={setValue} onRun={run} />
      </div>
      {(running || hasOutput) && (
        <div className="max-h-[32rem] overflow-auto border-t border-white/10 bg-[#1e2127] px-4 py-3 font-mono text-[13px] leading-relaxed">
          {running && (
            <div className="mb-1 flex items-center gap-2 text-[#22d3ee]">
              <span className="h-3 w-3 shrink-0 animate-spin rounded-full border-2 border-[#22d3ee] border-t-transparent" />
              {isLoading(loader.phase) ? (
                <>
                  <span className="truncate">
                    {loader.phase === "runtime" ? "Setting up Python (first run only)…" : `${loader.text}…`}
                  </span>
                  {hint(
                    "Show what Python is downloading the first time, and how far it is.",
                    <button
                      onClick={openLoaderDetails}
                      className="ml-auto shrink-0 rounded-md border border-[#22d3ee]/40 px-2 py-0.5 font-sans text-xs hover:bg-[#22d3ee]/10"
                    >
                      Details
                    </button>,
                  )}
                </>
              ) : (
                status
              )}
            </div>
          )}
          {chunks.map((c, i) => (
            <span key={i} className={`whitespace-pre-wrap ${c.kind === "err" ? "text-[#fcd34d]" : "text-[#e6e9f2]"}`}>
              {c.text}
            </span>
          ))}
          {result !== undefined && <div className="whitespace-pre-wrap text-[#6ee7b7]">{result}</div>}
          {images.map((src, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={i} src={`data:image/png;base64,${src}`} alt={`Plot ${i + 1}`} className="my-2 max-w-full rounded-lg bg-white" />
          ))}
          {error && <pre data-error className="whitespace-pre-wrap text-[#f87171]">{error}</pre>}
        </div>
      )}
    </div>
  );
}
