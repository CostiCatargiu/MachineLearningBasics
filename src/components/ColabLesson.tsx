"use client";

import { asset } from "@/lib/site";
import { useState } from "react";

/**
 * Notebook links for one lesson. The notebooks are built from the lessons into /notebooks
 * (scripts/build-notebooks.mjs). Colab only opens notebooks from a public address, so:
 * - with NEXT_PUBLIC_COLAB_GITHUB set (for example "user/repo/blob/main/public/notebooks"),
 *   "Open in Colab" opens the notebook straight from GitHub;
 * - without it, the button downloads the notebook and opens Colab, where you upload it.
 */
const GITHUB = process.env.NEXT_PUBLIC_COLAB_GITHUB?.replace(/^\/+|\/+$/g, "");

export function colabNotebookFile(week: number, slug: string) {
  return `${String(week).padStart(2, "0")}-${slug}.ipynb`;
}

export function ColabLesson({ week, slug, variant = "button" }: { week: number; slug: string; variant?: "button" | "card" }) {
  const file = colabNotebookFile(week, slug);
  const href = asset(`/notebooks/${file}`);
  const [hint, setHint] = useState(false);

  const open = () => {
    if (GITHUB) {
      window.open(`https://colab.research.google.com/github/${GITHUB}/${file}`, "_blank", "noopener");
      return;
    }
    const a = document.createElement("a");
    a.href = href;
    a.download = file;
    a.click();
    window.open("https://colab.research.google.com/", "_blank", "noopener");
    setHint(true);
  };

  const button = (
    <button
      type="button"
      onClick={open}
      className="inline-flex items-center gap-2 rounded-lg bg-[#f9ab00] px-3.5 py-1.5 text-sm font-semibold text-black shadow-sm hover:brightness-110"
    >
      <ColabLogo />
      Open in Colab
    </button>
  );

  const help = hint && (
    <p role="status" className="text-sm text-foreground/70">
      The notebook <code className="rounded bg-soft-strong px-1 text-xs">{file}</code> is in your downloads, and Colab opened in a
      new tab. In Colab choose <b>Upload</b> (or File, then Upload notebook) and pick the file.
    </p>
  );

  if (variant === "button")
    return (
      <span className="inline-flex flex-col gap-2">
        <span className="flex flex-wrap items-center gap-2">
          {button}
          <a href={href} download={file} className="rounded-lg border border-border px-3 py-1.5 text-sm text-foreground/75 hover:bg-soft">
            .ipynb
          </a>
        </span>
        {help && <span className="max-w-md">{help}</span>}
      </span>
    );

  return (
    <div data-wide className="not-prose my-10 grid gap-5 rounded-2xl border border-[#f9ab00]/40 bg-gradient-to-br from-[#f9ab00]/10 to-transparent p-6 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center">
      <span className="grid h-14 w-14 place-items-center rounded-2xl bg-[#f9ab00]/15">
        <ColabLogo className="h-9 w-9" />
      </span>
      <div className="min-w-0">
        <p className="text-lg font-semibold">Run this lesson in Google Colab</p>
        <p className="mt-1 text-sm text-foreground/70">
          A notebook with every code cell and exercise of lesson {week}, the tests to check your answers, hidden solutions, and
          the PyTorch examples that do not run in the browser. Colab is free and only needs a Google account. It also gives you a
          GPU (Runtime, then Change runtime type).
        </p>
        {help && <div className="mt-2">{help}</div>}
      </div>
      <div className="flex flex-wrap gap-2 sm:flex-col sm:items-stretch">
        {button}
        <a href={href} download={file} className="rounded-lg border border-border px-3 py-1.5 text-center text-sm text-foreground/75 hover:bg-soft">
          Download .ipynb
        </a>
      </div>
    </div>
  );
}

function ColabLogo({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path fill="#e8710a" d="M4.5 12a4.5 4.5 0 0 1 7.7-3.2l-2 2a1.7 1.7 0 1 0 0 2.4l2 2A4.5 4.5 0 0 1 4.5 12z" />
      <path fill="#000" d="M19.5 12a4.5 4.5 0 0 0-7.7-3.2l2 2a1.7 1.7 0 1 1 0 2.4l-2 2a4.5 4.5 0 0 0 7.7-3.2z" />
    </svg>
  );
}
