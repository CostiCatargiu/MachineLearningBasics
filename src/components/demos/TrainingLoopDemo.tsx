"use client";

import { useEffect, useId, useState } from "react";
import { Button, DemoFrame, Slider } from "./ui";
import { BEST, DATA, INITIAL, advance, advanceIteration, isDiverged, type LoopState } from "./frameworks/trainingLoop";
import { highlightPython } from "./frameworks/highlight";

const MAX_ITER = 150;

const num = (v: number, d = 2) => {
  const r = v.toFixed(d);
  return (Number(r) === 0 ? (0).toFixed(d) : r).replace("-", "\u2212");
};

type StepInfo = {
  name: string;
  color: string;
  torch: string;
  keras: string;
  kerasTag: string;
  what: string;
};

const STEPS: StepInfo[] = [
  {
    name: "Forward",
    color: "#7c5cff",
    torch: "pred = model(x)",
    keras: "y_pred = model(x)",
    kerasTag: "inside fit",
    what: "Predict every point with the current line.",
  },
  {
    name: "Loss",
    color: "#f472b6",
    torch: "loss = loss_fn(pred, y)",
    keras: 'loss="mse" in compile',
    kerasTag: "chosen in compile, run in fit",
    what: "Measure how wrong the predictions are (mean squared error).",
  },
  {
    name: "Zero gradients",
    color: "#fbbf24",
    torch: "opt.zero_grad()",
    keras: "nothing to do",
    kerasTag: "not needed",
    what: "Clear the gradients left over from the previous step.",
  },
  {
    name: "Backward",
    color: "#22d3ee",
    torch: "loss.backward()",
    keras: "tape.gradient(loss, weights)",
    kerasTag: "inside fit",
    what: "Backpropagation: compute the gradient of the loss for w and b.",
  },
  {
    name: "Update",
    color: "#34d399",
    torch: "opt.step()",
    keras: "optimizer=SGD(...) in compile",
    kerasTag: "chosen in compile, run in fit",
    what: "Move w and b a small step against their gradients.",
  },
];

function stepValues(i: number, s: LoopState, lr: number, skipZero: boolean): string[] {
  const done = s.phase >= i && s.phase !== -1;
  if (!done) return ["waiting"];
  switch (i) {
    case 0:
      return [`pred = ${num(s.w)}\u00b7x + ${num(s.b)}`, "for all 24 points"];
    case 1:
      return [`loss = ${num(s.loss ?? 0, 3)}`];
    case 2:
      return skipZero ? ["skipped: old gradients kept"] : ["w.grad = 0", "b.grad = 0"];
    case 3:
      return [`w.grad = ${num(s.gw, 3)}`, `b.grad = ${num(s.gb, 3)}`];
    default:
      return [
        `w = ${num(s.prevW)} \u2212 ${lr.toFixed(2)}\u00b7(${num(s.gw)}) = ${num(s.w)}`,
        `b = ${num(s.prevB)} \u2212 ${lr.toFixed(2)}\u00b7(${num(s.gb)}) = ${num(s.b)}`,
      ];
  }
}

// Scatter plot geometry
const SW = 360;
const SH = 250;
const PAD = 30;
const X0 = -2.3;
const X1 = 2.3;
const Y0 = -6;
const Y1 = 8;
const px = (x: number) => PAD + ((x - X0) / (X1 - X0)) * (SW - PAD - 10);
const py = (y: number) => 10 + ((Y1 - y) / (Y1 - Y0)) * (SH - PAD - 10);

function ScatterPlot({ s }: { s: LoopState }) {
  const clip = `tl-clip-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const showResiduals = s.pred !== null && s.phase >= 0 && s.phase <= 3;
  return (
    <svg viewBox={`0 0 ${SW} ${SH}`} className="w-full rounded-lg bg-inset" role="img" aria-label={`Data points and the current line y = ${num(s.w)} x + ${num(s.b)}`}>
      <defs>
        <clipPath id={clip}>
          <rect x={PAD} y={10} width={SW - PAD - 10} height={SH - PAD - 10} />
        </clipPath>
      </defs>
      <g stroke="currentColor" opacity={0.25}>
        <line x1={px(X0)} x2={px(X1)} y1={py(0)} y2={py(0)} />
        <line x1={px(0)} x2={px(0)} y1={py(Y0)} y2={py(Y1)} />
      </g>
      <g fill="currentColor" fontSize={12} opacity={0.6}>
        {[-2, -1, 1, 2].map((t) => (
          <text key={t} x={px(t)} y={SH - 12} textAnchor="middle">
            {t}
          </text>
        ))}
        {[-4, 4].map((t) => (
          <text key={t} x={PAD - 6} y={py(t) + 4} textAnchor="end">
            {t}
          </text>
        ))}
        <text x={SW - 12} y={py(0) - 6} textAnchor="end">
          x
        </text>
      </g>
      <g clipPath={`url(#${clip})`}>
        <line x1={px(X0)} y1={py(BEST.w * X0 + BEST.b)} x2={px(X1)} y2={py(BEST.w * X1 + BEST.b)} stroke="currentColor" strokeOpacity={0.35} strokeDasharray="5 5" />
        {showResiduals &&
          DATA.xs.map((x, i) => (
            <line key={i} x1={px(x)} x2={px(x)} y1={py(DATA.ys[i])} y2={py(s.pred![i])} stroke="#f472b6" strokeOpacity={0.55} />
          ))}
        {DATA.xs.map((x, i) => (
          <circle key={i} cx={px(x)} cy={py(DATA.ys[i])} r={4} fill="#22d3ee" fillOpacity={0.85} />
        ))}
        {Number.isFinite(s.w) && Number.isFinite(s.b) && (
          <line x1={px(X0)} y1={py(s.w * X0 + s.b)} x2={px(X1)} y2={py(s.w * X1 + s.b)} stroke="#7c5cff" strokeWidth={3} />
        )}
      </g>
      <text x={PAD + 6} y={24} fill="currentColor" fontSize={12} opacity={0.75}>
        purple: the model, dashed: best possible line
      </text>
    </svg>
  );
}

function LossPlot({ history }: { history: number[] }) {
  const n = Math.max(20, history.length);
  const finite = history.filter((v) => Number.isFinite(v));
  const top = Math.max(1, ...finite.map((v) => Math.min(v, 1e3))) * 1.1;
  const lx = (i: number) => PAD + (i / (n - 1)) * (SW - PAD - 10);
  const ly = (v: number) => 10 + (1 - Math.min(v, top) / top) * (SH - PAD - 10);
  const d = history.map((v, i) => `${i ? "L" : "M"}${lx(i).toFixed(1)},${ly(Number.isFinite(v) ? v : top).toFixed(1)}`).join("");
  return (
    <svg viewBox={`0 0 ${SW} ${SH}`} className="w-full rounded-lg bg-inset" role="img" aria-label={`Loss after each of ${history.length} iterations`}>
      <g stroke="currentColor" opacity={0.25}>
        <line x1={PAD} x2={SW - 10} y1={ly(0)} y2={ly(0)} />
        <line x1={PAD} x2={PAD} y1={10} y2={ly(0)} />
      </g>
      <line x1={PAD} x2={SW - 10} y1={ly(BEST.loss)} y2={ly(BEST.loss)} stroke="#34d399" strokeDasharray="5 5" strokeOpacity={0.8} />
      <g fill="currentColor" fontSize={12}>
        <text x={SW - 12} y={ly(BEST.loss) - 6} textAnchor="end" opacity={0.75}>
          lowest possible: {num(BEST.loss, 3)}
        </text>
        <text x={PAD - 6} y={ly(0) + 4} textAnchor="end" opacity={0.6}>
          0
        </text>
        <text x={PAD - 6} y={18} textAnchor="end" opacity={0.6}>
          {top >= 100 ? top.toFixed(0) : top.toFixed(1)}
        </text>
        <text x={(PAD + SW) / 2} y={SH - 10} textAnchor="middle" opacity={0.6}>
          iteration (1 to {n})
        </text>
        <text x={PAD + 6} y={24} opacity={0.75}>
          loss (mean squared error)
        </text>
      </g>
      {history.length > 0 && <path d={d} fill="none" stroke="#f472b6" strokeWidth={2.5} />}
      {history.length > 0 && <circle cx={lx(history.length - 1)} cy={ly(Number.isFinite(history[history.length - 1]) ? history[history.length - 1] : top)} r={4} fill="#f472b6" />}
    </svg>
  );
}

export function TrainingLoopDemo() {
  const [s, setS] = useState<LoopState>(INITIAL);
  const [lr, setLr] = useState(0.1);
  const [playing, setPlaying] = useState(false);
  const [fast, setFast] = useState(false);
  const [view, setView] = useState<"torch" | "keras">("torch");
  const [skipZero, setSkipZero] = useState(false);

  const diverged = isDiverged(s);
  const finished = s.iter >= MAX_ITER && s.phase === 4;
  const running = playing && !diverged && !finished;

  useEffect(() => {
    if (!running) return;
    const id = setInterval(
      () => setS((cur) => (fast ? advanceIteration(cur, lr, skipZero) : advance(cur, lr, skipZero))),
      fast ? 120 : 550,
    );
    return () => clearInterval(id);
  }, [running, fast, lr, skipZero]);

  const reset = () => {
    setPlaying(false);
    setS(INITIAL);
  };

  return (
    <DemoFrame
      title="The training loop, one step at a time"
      subtitle="A model with two weights, y = w·x + b, learns 24 noisy points around y = 2x + 1. Every iteration runs the same five steps. Press Step to run them one by one, or Play."
    >
      <div data-demo="training-loop" className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex overflow-hidden rounded-lg border border-border text-sm" role="group" aria-label="Code to show">
            {(
              [
                ["torch", "Show the PyTorch line for each step"],
                ["keras", "Show the Keras equivalent"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                data-view={id}
                onClick={() => setView(id)}
                className={`px-3 py-1.5 ${view === id ? "bg-accent text-white" : "bg-soft text-foreground/70 hover:bg-soft-strong"}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto rounded-lg bg-inset px-3 py-2 font-mono text-[12.5px] leading-6 whitespace-pre">
          {view === "torch" ? (
            <>
              <div>{highlightPython("model = nn.Linear(1, 1)          # w and b")}</div>
              <div>{highlightPython("loss_fn = nn.MSELoss()")}</div>
              <div>{highlightPython(`opt = torch.optim.SGD(model.parameters(), lr=${lr.toFixed(2)})`)}</div>
              <div>{highlightPython("for i in range(150):              # the loop below, one iteration per pass")}</div>
            </>
          ) : (
            <>
              <div>{highlightPython('model = keras.Sequential([keras.Input(shape=(1,)), layers.Dense(1)])')}</div>
              <div>{highlightPython(`model.compile(optimizer=keras.optimizers.SGD(learning_rate=${lr.toFixed(2)}), loss="mse")`)}</div>
              <div>{highlightPython("model.fit(x, y, epochs=150, batch_size=24)  # runs all five steps, 150 times")}</div>
            </>
          )}
        </div>

        <div className="relative">
          {view === "keras" && (
            <div className="mb-2 rounded-md border border-dashed border-amber-300/60 px-3 py-1 text-center text-xs text-amber-300">
              model.fit hides all five steps: it runs them for every batch, without you writing the loop
            </div>
          )}
          <ol className="grid gap-2 sm:grid-cols-5">
            {STEPS.map((st, i) => {
              const active = s.phase === i;
              const next = (s.phase + 1) % 5 === i;
              const skipped = i === 2 && skipZero;
              return (
                <li
                  key={st.name}
                  data-step={i}
                  data-active={active ? "" : undefined}
                  className={`flex min-w-0 flex-col rounded-xl border-2 p-2.5 transition-all duration-300 ${active ? "scale-[1.02] shadow-lg" : "opacity-80"}`}
                  style={{
                    borderColor: active ? st.color : next ? `${st.color}80` : "var(--border)",
                    background: active ? `${st.color}26` : "var(--soft)",
                  }}
                >
                  <div className="flex items-center gap-2">
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-bold text-white" style={{ background: st.color }}>
                      {i + 1}
                    </span>
                    <span className="text-sm leading-tight font-semibold">{st.name}</span>
                  </div>
                  <p className="mt-1 text-xs leading-snug text-foreground/65">{st.what}</p>
                  <div className="mt-2 min-h-[2.5rem] font-mono text-[11.5px] leading-5 break-words text-foreground/90">
                    {stepValues(i, s, lr, skipZero).map((t) => (
                      <div key={t} className={t === "waiting" ? "text-foreground/40" : ""}>
                        {t}
                      </div>
                    ))}
                  </div>
                  <div className="mt-auto pt-2">
                    {view === "torch" ? (
                      <code className={`block rounded bg-inset px-1.5 py-1 text-[11.5px] break-words ${skipped ? "line-through opacity-50" : ""}`}>
                        {highlightPython(st.torch)}
                      </code>
                    ) : (
                      <>
                        <span
                          className={`mb-1 inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold tracking-wide uppercase ${
                            st.kerasTag === "not needed" ? "bg-soft-strong text-foreground/60" : "bg-amber-400/15 text-amber-300"
                          }`}
                        >
                          {st.kerasTag}
                        </span>
                        <code className="block rounded bg-inset px-1.5 py-1 text-[11.5px] break-words">{highlightPython(st.keras)}</code>
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
          {view === "keras" && (
            <p className="mt-2 text-xs text-foreground/65">
              Keras computes fresh gradients inside a GradientTape for every batch, so there are no old gradients to clear. You still choose the loss and the optimizer, in compile.
            </p>
          )}
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <ScatterPlot s={s} />
          <LossPlot history={s.history} />
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <div className="space-y-3">
            <Slider label="Learning rate" value={lr} min={0.01} max={0.9} step={0.01} onChange={setLr} />
            <div className="flex flex-wrap gap-2">
              <Button primary onClick={() => setPlaying(!running)} disabled={diverged || finished}>
                {running ? "Pause" : "Play"}
              </Button>
              <Button onClick={() => setS((cur) => advance(cur, lr, skipZero))} disabled={running || diverged || finished}>
                Step
              </Button>
              <Button onClick={() => setS((cur) => advanceIteration(cur, lr, skipZero))} disabled={running || diverged || finished}>
                Whole iteration
              </Button>
              <Button onClick={reset}>Reset</Button>
            </div>
            <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-foreground/80">
              <label className="flex cursor-pointer items-center gap-2">
                <input type="checkbox" checked={fast} onChange={(e) => setFast(e.target.checked)} />
                Fast (a whole iteration per tick)
              </label>
              <label className="flex cursor-pointer items-center gap-2">
                <input type="checkbox" checked={skipZero} onChange={(e) => setSkipZero(e.target.checked)} />
                Forget zero_grad()
              </label>
            </div>
          </div>
          <div className="rounded-lg bg-inset p-3 font-mono text-sm leading-7" aria-live="polite">
            <div>
              iteration: {s.iter}, next step: {STEPS[(s.phase + 1) % 5].name.toLowerCase()}
            </div>
            <div>
              w = <span className="text-violet-300">{num(s.w, 3)}</span>, b = <span className="text-violet-300">{num(s.b, 3)}</span>
              <span className="text-foreground/50">
                {" "}
                (best: {num(BEST.w, 3)}, {num(BEST.b, 3)})
              </span>
            </div>
            <div>loss = {s.loss === null ? (s.history.length ? num(s.history[s.history.length - 1], 4) : "not computed yet") : num(s.loss, 4)}</div>
            <div>
              w.grad = <span className="text-cyan-300">{num(s.gw, 3)}</span>, b.grad = <span className="text-cyan-300">{num(s.gb, 3)}</span>
            </div>
            {diverged && <div className="text-red-300">Diverged: the learning rate is too large, or the gradients piled up.</div>}
            {finished && !diverged && <div className="text-emerald-300">Done: {MAX_ITER} iterations.</div>}
          </div>
        </div>
      </div>
    </DemoFrame>
  );
}
