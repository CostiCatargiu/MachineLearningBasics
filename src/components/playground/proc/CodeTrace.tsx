"use client";

import { useEffect, useRef, useState } from "react";
import { Tip } from "../Tip";

const KW = new Set("import from as def return for in while if else not and or None True False lambda break".split(" "));
const TOKEN = /(#.*$)|("(?:[^"\\]|\\.)*")|(\b\d[\d_]*(?:\.\d+)?(?:e-?\d+)?)|([A-Za-z_]\w*)|(\s+|.)/g;

/** One line of Python with light colouring. The panel is dark in both themes, so the colours are fixed. */
function Line({ text }: { text: string }) {
  const out = [];
  let m: RegExpExecArray | null;
  const re = new RegExp(TOKEN.source, "g");
  while ((m = re.exec(text))) {
    const t = m[0];
    const c = m[1] ? "text-[#8b93ab] italic" : m[2] ? "text-[#a3d9a5]" : m[3] ? "text-[#f3c98b]" : m[4] ? (KW.has(t) ? "text-[#c4a7ff]" : text[re.lastIndex] === "(" ? "text-[#8fc7ff]" : "") : "";
    out.push(
      <span key={m.index} className={c}>
        {t}
      </span>,
    );
  }
  return <>{out}</>;
}

/** The program of a procedure with the line that runs now highlighted, and the variables at that moment. */
export function CodeTrace({ lines, text, active, vars }: { lines: string[]; text: string; active: number; vars?: [string, string | number][] }) {
  const box = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    const el = box.current;
    const row = el?.querySelector<HTMLElement>(`[data-line="${active}"]`);
    if (!el || !row) return;
    const top = row.offsetTop - el.clientHeight / 2 + row.offsetHeight / 2;
    el.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
  }, [active, lines.length]);
  return (
    <div className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border border-white/10 bg-[#1e2230] text-[#e6e9f2]" data-proc-code>
      <div className="flex items-center gap-2 border-b border-white/10 px-3 py-1.5 text-xs text-[#aab2cc]">
        <span className="font-mono">Python, with your settings</span>
        <Tip text="Copy the whole program. It runs as it is, with NumPy.">
          <button
            type="button"
            onClick={() => {
              void navigator.clipboard?.writeText(text).then(() => {
                setCopied(true);
                setTimeout(() => setCopied(false), 1200);
              });
            }}
            className="ml-auto rounded-md border border-white/15 px-2 py-0.5 font-medium text-[#e6e9f2] hover:bg-white/10"
          >
            {copied ? "Copied" : "Copy"}
          </button>
        </Tip>
      </div>
      <div ref={box} className="relative max-h-64 min-h-0 flex-1 overflow-auto py-2 font-mono text-[12.5px] leading-[1.55] lg:max-h-[21rem]" tabIndex={0} role="region" aria-label="Python code">
        {lines.map((l, i) => (
          <div key={i} data-line={i} aria-current={i === active ? "step" : undefined} className={`flex w-max min-w-full border-l-4 pr-3 ${i === active ? "border-[#f5b83d] bg-[#f5b83d]/20" : "border-transparent"}`}>
            <span className="w-8 shrink-0 pr-2 text-right text-[#6d7690] select-none">{i + 1}</span>
            <span className="whitespace-pre">
              <Line text={l} />
            </span>
          </div>
        ))}
      </div>
      <dl className="min-h-[4.2rem] border-t border-white/10 bg-black/20 px-3 py-2 font-mono text-[12.5px] leading-snug" data-proc-vars>
        {vars?.length ? (
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            {vars.map(([k, v]) => (
              <div key={k} className="flex max-w-full min-w-0 gap-1.5">
                <dt className="shrink-0 text-[#8fc7ff]">{k}</dt>
                <dd className="min-w-0 break-words">= {v}</dd>
              </div>
            ))}
          </div>
        ) : (
          <dt className="text-[#8b93ab]">variables appear here</dt>
        )}
      </dl>
    </div>
  );
}
