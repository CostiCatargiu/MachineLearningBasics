"use client";

import { useState } from "react";
import { useUser } from "@/lib/user";

export function FeedbackBox({ lesson }: { lesson: string }) {
  const { user } = useUser();
  const [mood, setMood] = useState<"clear" | "confused" | null>(null);
  const [message, setMessage] = useState("");
  const [name, setName] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");

  async function send() {
    if (!mood) return;
    setState("sending");
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lesson, mood, message, name }),
      });
      setState(res.ok ? "sent" : "error");
    } catch {
      setState("error");
    }
  }

  if (state === "sent") {
    return (
      <div className="rounded-xl border border-emerald-400/30 bg-emerald-400/10 p-5 text-sm text-emerald-200">
        Thanks! Your feedback helps improve this lesson.
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-border bg-panel/70 p-5">
      <p className="mb-3 font-semibold">Was this lesson clear?</p>
      <div className="mb-3 flex gap-2">
        {(
          [
            ["clear", "👍 Clear"],
            ["confused", "🤔 I'm confused"],
          ] as const
        ).map(([m, label]) => (
          <button
            key={m}
            onClick={() => setMood(m)}
            className={`rounded-lg border px-3 py-1.5 text-sm ${
              mood === m ? "border-accent bg-accent/20" : "border-border hover:bg-soft"
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      {mood && (
        <div className="space-y-2">
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={mood === "confused" ? "What was unclear? Ask your question here." : "Anything to add? (optional)"}
            rows={3}
            className="w-full rounded-lg border border-border bg-inset p-3 text-sm outline-none focus:border-accent"
          />
          <div className="flex flex-wrap gap-2">
            {!user && (
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name (optional)"
                className="min-w-0 flex-1 rounded-lg border border-border bg-inset px-3 py-2 text-sm outline-none focus:border-accent"
              />
            )}
            <button
              onClick={send}
              disabled={state === "sending"}
              className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white hover:brightness-110 disabled:opacity-50"
            >
              {state === "sending" ? "Sending…" : "Send"}
            </button>
          </div>
          {state === "error" && <p className="text-sm text-red-300">Could not send. Please try again.</p>}
        </div>
      )}
    </div>
  );
}
