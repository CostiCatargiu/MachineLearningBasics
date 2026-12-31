"use client";

import { useEffect, useMemo, useState } from "react";
import { Button, DemoFrame, seeded } from "./ui";
import { Choice } from "./gen/controls";
import { START, load, runTiny, unpack } from "./gen/nn";
import type { PackedWeights, Weights } from "./gen/nn";

type Task = "reverse" | "sort";
const N = 6;
const name = (t: number) => (t === START ? ">" : String(t));
const answer = (d: number[], task: Task) => (task === "reverse" ? [...d].reverse() : [...d].sort((a, b) => a - b));
const best = (p: number[]) => p.indexOf(Math.max(...p));

/** A trained one-block transformer that reverses or sorts six digits, with its attention weights. */
export function TinyTransformerDemo() {
  const [models, setModels] = useState<Record<string, Weights> | null>(null);
  const [failed, setFailed] = useState(false);
  const [task, setTask] = useState<Task>("reverse");
  const [positions, setPositions] = useState(true);
  const [text, setText] = useState("725183");
  const [written, setWritten] = useState<number[]>([]);
  /** The written digit whose attention is shown, or null for the next one. */
  const [look, setLook] = useState<number | null>(null);
  const [score, setScore] = useState<Record<string, number>>({});
  const [draw, setDraw] = useState(1);

  useEffect(() => {
    let alive = true;
    load<Record<string, PackedWeights>>("/models/tiny-transformers.json").then(
      (j) => alive && setModels(Object.fromEntries(Object.entries(j).map(([k, v]) => [k, unpack(v)]))),
      () => alive && setFailed(true),
    );
    return () => {
      alive = false;
    };
  }, []);

  const key = `${task}-${positions ? 1 : 0}`;
  const model = models?.[key];
  const digits = [...text].map(Number);
  const full = digits.length === N;
  const step = Math.min(look ?? written.length, N - 1);
  const run = useMemo(() => {
    const d = [...text].map(Number);
    return model && d.length === N ? runTiny(model, [...d, START, ...written.slice(0, step)]) : null;
  }, [model, text, written, step]);
  const want = full ? answer(digits, task) : [];
  const done = written.length === N;
  const right = written.filter((w, i) => w === want[i]).length;

  const restart = () => {
    setWritten([]);
    setLook(null);
  };
  const write = (n: number) => {
    if (!model || !full) return;
    const out = [...written];
    for (let i = 0; i < n && out.length < N; i++) out.push(best(runTiny(model, [...digits, START, ...out]).probs));
    setWritten(out);
    setLook(out.length - 1);
  };
  const test = () => {
    if (!model) return;
    const r = seeded(11);
    let ok = 0;
    for (let n = 0; n < 200; n++) {
      const d = Array.from({ length: N }, () => Math.floor(r() * 10));
      const t = [...d, START];
      for (let i = 0; i < N; i++) t.push(best(runTiny(model, t).probs));
      if (t.slice(N + 1).join() === answer(d, task).join()) ok++;
    }
    setScore({ ...score, [key]: ok / 200 });
  };

  const all = [...digits, START];
  const row = run?.att[run.att.length - 1] ?? [];
  const X = (i: number) => 32 + i * 58 + (i > N ? 22 : 0);
  const from = X(N + 1 + step);

  return (
    <DemoFrame title="A small transformer that really runs here" subtitle="One block, one head, about 9,600 weights, trained on random digits. It reads six digits and “>”, then writes the answer one digit at a time. The arcs lead from the digit it writes to the places it looked at.">
      <div data-demo="tiny-transformer" className="space-y-4">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Choice<Task>
            label="Task"
            options={[["reverse", "Reverse the digits"], ["sort", "Sort the digits"]]}
            value={task}
            onChange={(t) => {
              setTask(t);
              restart();
            }}
          />
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={positions}
              onChange={(e) => {
                setPositions(e.target.checked);
                restart();
              }}
            />
            Position information
          </label>
          <label className="flex items-center gap-2 text-sm">
            Six digits
            <input
              value={text}
              inputMode="numeric"
              onChange={(e) => {
                setText(e.target.value.replace(/\D/g, "").slice(0, N));
                restart();
              }}
              className="w-24 rounded-lg border border-border bg-inset px-2 py-1 font-mono text-base tracking-widest outline-none focus:ring-2 focus:ring-accent"
            />
          </label>
          <Button
            onClick={() => {
              const r = seeded(draw * 7919);
              setText(Array.from({ length: N }, () => Math.floor(r() * 10)).join(""));
              setDraw(draw + 1);
              restart();
            }}
          >
            Random digits
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button primary onClick={() => write(1)} disabled={!model || !full || done}>
            Write one digit
          </Button>
          <Button onClick={() => write(N)} disabled={!model || !full || done}>
            Write all
          </Button>
          <Button onClick={restart} disabled={!written.length}>
            Start again
          </Button>
          <span className="text-sm text-foreground/75" aria-live="polite">
            {failed ? "The model could not be loaded." : !model ? "Loading the model" : !full ? "Type six digits." : done ? (right === N ? "All six are right." : `${right} of 6 are right. It should be ${want.join(" ")}.`) : ""}
          </span>
        </div>

        <div className="overflow-x-auto rounded-xl bg-inset p-3">
          <svg viewBox="0 0 800 176" className="h-auto w-full min-w-[620px]" role="img" aria-label={`Input ${digits.join(" ")}, written so far ${written.join(" ") || "nothing"}`}>
            {full &&
              row.map((w, i) => {
                if (w < 0.02) return null;
                const x = X(i);
                const lift = Math.min(104, 22 + Math.abs(from - x) * 0.24);
                return (
                  <path key={i} d={`M${from + 22} 112 C${from + 22} ${112 - lift} ${x + 22} ${112 - lift} ${x + 22} 112`} fill="none" stroke="#fbbf24" strokeWidth={1.5 + w * 9} strokeOpacity={0.25 + w * 0.7} />
                );
              })}
            {Array.from({ length: 2 * N + 1 }, (_, i) => {
              const w = i > N ? written[i - N - 1] : undefined;
              const t = i <= N ? all[i] : w;
              const okay = i > N && w === want[i - N - 1];
              const color = i < N ? "#7c5cff" : i === N ? "#94a3b8" : w === undefined ? undefined : okay ? "#34d399" : "#f472b6";
              const on = i === N + 1 + step;
              return (
                <g key={i} onClick={() => i > N && w !== undefined && setLook(i - N - 1)} className={i > N && w !== undefined ? "cursor-pointer" : ""}>
                  <rect x={X(i)} y={114} width={44} height={44} rx={9} fill={color ?? "currentColor"} fillOpacity={color ? 0.25 : 0.04} stroke={on ? "#fbbf24" : (color ?? "currentColor")} strokeWidth={on ? 3.5 : 1.5} strokeOpacity={color || on ? 1 : 0.35} strokeDasharray={t === undefined ? "4 4" : undefined} />
                  <text x={X(i) + 22} y={143} textAnchor="middle" fontSize={20} fontWeight={700} fill="currentColor">
                    {t === undefined ? "" : name(t)}
                  </text>
                </g>
              );
            })}
            <text x={X(0)} y={174} fontSize={13} fill="currentColor" opacity={0.75}>
              input
            </text>
            <text x={X(N + 1)} y={174} fontSize={13} fill="currentColor" opacity={0.75}>
              written by the model; click a digit to see where it looked
            </text>
          </svg>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-xl bg-inset p-3">
            <p className="mb-2 text-sm font-semibold">
              Digit {step + 1}: how likely is each answer?
            </p>
            <div className="flex gap-1.5">
              {Array.from({ length: 10 }, (_, d) => {
                const p = run?.probs[d] ?? 0;
                const on = run && d === best(run.probs);
                return (
                  <div key={d} className="flex flex-1 flex-col items-center">
                    <span className="h-5 text-xs tabular-nums">{p >= 0.01 ? Math.round(p * 100) : ""}</span>
                    <span className="flex h-20 w-full items-end rounded-sm bg-soft">
                      <span className={`w-full rounded-sm ${on ? "bg-accent" : "bg-accent-2/60"}`} style={{ height: `${p * 100}%` }} />
                    </span>
                    <span className={`mt-1 font-mono text-sm ${on ? "font-bold" : ""}`}>{d}</span>
                  </div>
                );
              })}
            </div>
            <p className="mt-1 text-xs text-foreground/70">in percent</p>
          </div>
          <div className="rounded-xl bg-inset p-3">
            <p className="mb-2 text-sm font-semibold">How often is the whole answer right?</p>
            <p className="mb-2 text-sm text-foreground/80">Four models were trained in the same way: each task, with and without positions.</p>
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left">
                  <th className="py-1 font-semibold">200 random inputs</th>
                  <th className="font-semibold">With positions</th>
                  <th className="font-semibold">Without</th>
                </tr>
              </thead>
              <tbody>
                {(["reverse", "sort"] as const).map((t) => (
                  <tr key={t} className="border-t border-border">
                    <td className="py-1.5">{t === "reverse" ? "Reverse" : "Sort"}</td>
                    {[1, 0].map((p) => {
                      const s = score[`${t}-${p}`];
                      return (
                        <td key={p} className={`text-base font-bold tabular-nums ${s === undefined ? "text-foreground/40" : s > 0.9 ? "text-emerald-300" : "text-rose-300"}`} data-score={`${t}-${p}`}>
                          {s === undefined ? "?" : `${(s * 100).toFixed(s === 1 || s === 0 ? 0 : 1)} %`}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="mt-2">
              <Button onClick={test} disabled={!model}>
                Test this model
              </Button>
            </div>
          </div>
        </div>
      </div>
    </DemoFrame>
  );
}
