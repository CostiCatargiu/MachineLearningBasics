"use client";

import Link from "next/link";
import { useState } from "react";
import { getLesson, lessonNumber } from "@/content/lessons";
import { moduleTests, PASS_MARK } from "@/content/moduleTests";
import { record, useRecords } from "@/lib/progress";
import { textOn } from "@/lib/contrast";

const LETTERS = "ABCD";

function lessonLink(slug: string, anchor?: string) {
  return `/lessons/${slug}${anchor ? `#${anchor}` : ""}`;
}

/** All questions on one page. Nothing is revealed until the reader submits; then the best score is saved. */
export function ModuleTest({ moduleId, color }: { moduleId: string; color: string }) {
  const questions = moduleTests[moduleId] ?? [];
  const [picked, setPicked] = useState<(number | null)[]>(() => questions.map(() => null));
  const [submitted, setSubmitted] = useState(false);
  const records = useRecords();
  const best = records[`test:${moduleId}`];

  const answered = picked.filter((p) => p !== null).length;
  const score = questions.reduce((a, q, i) => a + (picked[i] === q.answer ? 1 : 0), 0);
  const total = questions.length;
  const passed = score / total >= PASS_MARK;
  const needed = Math.ceil(PASS_MARK * total);
  const missedLessons = [...new Set(questions.filter((q, i) => picked[i] !== q.answer).map((q) => q.lesson))];

  const submit = () => {
    setSubmitted(true);
    record("test", moduleId, score, total, "best");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const retry = () => {
    setPicked(questions.map(() => null));
    setSubmitted(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="mt-8">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-foreground/70">
        <span>
          {total} questions · pass mark {needed} of {total} ({Math.round(PASS_MARK * 100)} %)
        </span>
        {best && (
          <span data-testid="best-score">
            Your best score: <b className="text-foreground">{best.score} of {best.total}</b> ({Math.round((best.score / best.total) * 100)} %)
          </span>
        )}
      </div>

      {submitted && (
        <section
          className={`mt-6 rounded-2xl border p-6 ${passed ? "border-emerald-400/40 bg-emerald-400/10" : "border-amber-400/40 bg-amber-400/10"}`}
          aria-live="polite"
          data-testid="result"
        >
          <p className="text-xs font-semibold tracking-wider text-foreground/60 uppercase">Your score</p>
          <p className="mt-1 text-4xl font-bold">
            {score} of {total} <span className="text-2xl text-foreground/70">({Math.round((score / total) * 100)} %)</span>
          </p>
          <p className={`mt-2 font-semibold ${passed ? "text-emerald-300" : "text-amber-300"}`}>
            {passed ? "Passed. Well done." : `Not yet: you need ${needed} of ${total} to pass.`}
          </p>
          {missedLessons.length > 0 && (
            <div className="mt-4">
              <h2 className="text-sm font-semibold">Review these lessons</h2>
              <ul className="mt-2 space-y-1 text-sm">
                {missedLessons.map((slug) => (
                  <li key={slug}>
                    <Link href={`/lessons/${slug}`} className="text-accent-2 hover:underline">
                      Lesson {lessonNumber(slug)}, {getLesson(slug)?.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <button onClick={retry} className="mt-5 rounded-lg border border-border bg-panel px-4 py-2 text-sm font-semibold hover:bg-soft">
            Take the test again
          </button>
        </section>
      )}

      <ol className="mt-8 space-y-5">
        {questions.map((q, qi) => {
          const right = picked[qi] === q.answer;
          return (
            <li key={q.id} className="rounded-2xl border border-border bg-panel/60 p-5" data-question={q.id}>
              <fieldset disabled={submitted}>
                <legend className="font-medium">
                  <span className="mr-2 text-foreground/50">{qi + 1}.</span>
                  {q.question}
                </legend>
                <div className="mt-4 grid gap-2">
                  {q.options.map((opt, oi) => {
                    const chosen = picked[qi] === oi;
                    const isAnswer = oi === q.answer;
                    const cls = submitted
                      ? isAnswer
                        ? "border-emerald-400/70 bg-emerald-400/15"
                        : chosen
                          ? "border-red-400/70 bg-red-400/15"
                          : "border-border opacity-70"
                      : chosen
                        ? "border-accent bg-accent/12"
                        : "border-border hover:border-accent/60 hover:bg-soft";
                    return (
                      <label key={oi} className={`flex cursor-pointer items-start gap-3 rounded-lg border px-4 py-2.5 text-sm transition ${cls}`}>
                        <input
                          type="radio"
                          name={`q-${q.id}`}
                          value={oi}
                          checked={chosen}
                          onChange={() => setPicked((p) => p.map((v, i) => (i === qi ? oi : v)))}
                          className="mt-0.5 accent-[var(--accent)]"
                        />
                        <span className="min-w-0">
                          <span className="mr-1.5 font-mono text-foreground/50">{LETTERS[oi]}.</span>
                          {opt}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
              {submitted && (
                <div className={`mt-4 text-sm ${right ? "text-emerald-300" : "text-red-300"}`} data-testid="explanation">
                  <b>{right ? "Right. " : picked[qi] === null ? "Not answered. " : "Not quite. "}</b>
                  <span className="text-foreground/80">{q.why} </span>
                  <Link href={lessonLink(q.lesson, q.anchor)} className="text-accent-2 hover:underline">
                    Lesson {lessonNumber(q.lesson)}, {getLesson(q.lesson)?.title}
                  </Link>
                </div>
              )}
            </li>
          );
        })}
      </ol>

      {!submitted && (
        <div className="sticky bottom-3 mt-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-background/90 p-4 backdrop-blur">
          <span className="text-sm text-foreground/70">
            {answered} of {total} answered
          </span>
          <button
            onClick={submit}
            disabled={answered < total}
            className="rounded-lg px-5 py-2 text-sm font-semibold hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
            style={{ background: color, color: textOn(color) }}
          >
            {answered < total ? `Answer all ${total} to see your score` : "See my score"}
          </button>
        </div>
      )}
    </div>
  );
}
