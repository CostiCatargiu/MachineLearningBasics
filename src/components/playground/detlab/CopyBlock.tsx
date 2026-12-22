"use client";

import { useRef, useState } from "react";
import { Tip } from "../Tip";

function useCopy() {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copy = (text: string) => {
    navigator.clipboard?.writeText(text).then(
      () => {
        setCopied(true);
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => setCopied(false), 1500);
      },
      () => setCopied(false),
    );
  };
  return { copied, copy };
}

/** One line of text with a small copy button. */
export function CopyLine({ label, text, data }: { label: string; text: string; data?: string }) {
  const { copied, copy } = useCopy();
  return (
    <div className="min-w-0 rounded-md border border-border bg-inset">
      <div className="flex items-center justify-between gap-2 px-2 pt-1 text-[11px] text-foreground/65">
        <span>{label}</span>
        <Tip text={`Put this ${label} line on the clipboard, to paste it into a label file.`}>
          <button type="button" onClick={() => copy(text)} className="rounded px-1.5 py-0.5 text-foreground/80 hover:bg-soft-strong">
            {copied ? "Copied" : "Copy"}
          </button>
        </Tip>
      </div>
      <pre className="overflow-x-auto px-2 pb-1.5 font-mono text-xs text-foreground/90" data-line={data}>
        {text}
      </pre>
    </div>
  );
}

/** A file or a script with a title and a copy button. */
export function CopyBlock({ title, text, data, maxH = "max-h-72" }: { title: string; text: string; data?: string; maxH?: string }) {
  const { copied, copy } = useCopy();
  return (
    <div className="min-w-0 rounded-lg border border-border bg-inset">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-3 py-1.5 text-xs">
        <span className="text-foreground/75">{title}</span>
        <Tip text="Put the whole text below on the clipboard, ready to paste into a file or Google Colab.">
          <button type="button" onClick={() => copy(text)} className="rounded-lg bg-accent px-3 py-1 text-sm font-medium text-white hover:brightness-110" data-copy={data}>
            {copied ? "Copied" : "Copy"}
          </button>
        </Tip>
      </div>
      <pre className={`${maxH} overflow-auto px-3 py-2 font-mono text-xs leading-relaxed text-foreground/85`} data-block={data}>
        {text}
      </pre>
    </div>
  );
}
