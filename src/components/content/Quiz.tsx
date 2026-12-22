"use client";

import { useState, type ReactNode } from "react";
import { record } from "@/lib/progress";

/** Small stable hash, so a quiz without an id still gets the same id on every visit. */
function hash(s: string) {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

export function lessonSlugFromPath() {
  const m = window.location.pathname.match(/^\/lessons\/([^/]+)/);
  return m?.[1] ?? "other";
}

export function Quiz({
  id,
  question,
  options,
  answer,
  explanation,
}: {
  /** Stable id for progress tracking; defaults to a hash of the question. */
  id?: string;
  question: ReactNode;
  options: string[];
  /** Index of the correct option, starting at 0. */
  answer: number;
  explanation?: ReactNode;
}) {
  const [picked, setPicked] = useState<number | null>(null);
  const correct = picked === answer;

  const pick = (i: number) => {
    // Only the first answer counts for the teacher's statistics.
    if (picked === null) {
      const qid = id ?? hash(typeof question === "string" ? question : options.join("|"));
      record("quiz", `${lessonSlugFromPath()}/${qid}`, i === answer ? 1 : 0, 1, "first");
    }
    setPicked(i);
  };

  return (
    <div className="not-prose my-8 rounded-xl border border-border bg-panel/70 p-5">
      <p className="mb-1 text-xs font-semibold tracking-wider text-accent-2 uppercase">Check yourself</p>
      <div className="mb-4 font-medium">{question}</div>
      <div className="grid gap-2">
        {options.map((opt, i) => {
          const chosen = picked === i;
          const reveal = picked !== null && i === answer;
          return (
            <button
              key={i}
              onClick={() => pick(i)}
              className={`rounded-lg border px-4 py-2.5 text-left text-sm transition ${
                reveal
                  ? "border-emerald-400/70 bg-emerald-400/15"
                  : chosen
                    ? "border-red-400/70 bg-red-400/15"
                    : "border-border hover:border-accent/60 hover:bg-soft"
              }`}
            >
              <span className="mr-2 font-mono text-foreground/50">{String.fromCharCode(65 + i)}.</span>
              {opt}
            </button>
          );
        })}
      </div>
      {picked !== null && (
        <div className={`pop-in mt-4 text-sm ${correct ? "text-emerald-300" : "text-red-300"}`}>
          {correct ? "Correct! " : "Not quite. "}
          {explanation && <span className="text-foreground/80">{explanation}</span>}
        </div>
      )}
    </div>
  );
}
