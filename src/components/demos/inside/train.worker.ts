// Trains the tiny YOLO off the main thread and reports after every few steps.
import { MAX_STEPS, training } from "./trainLoop";
import type { Assign } from "./liveNet";

type Msg = { type: "start"; run: number; seed: number; how: Assign } | { type: "go" } | { type: "pause" };
let job: { run: number; t: ReturnType<typeof training> } | null = null;
let going = false;
let queued = false;

function turn() {
  queued = false;
  if (!going || !job) return;
  const s = job.t.work(5);
  postMessage({ run: job.run, ...s });
  if (s.step >= MAX_STEPS) going = false;
  else later();
}
// a short break after each slice, so a pause or a new start is heard
function later() {
  if (queued) return;
  queued = true;
  setTimeout(turn, 0);
}

addEventListener("message", (e: MessageEvent<Msg>) => {
  const m = e.data;
  if (m.type === "start") job = { run: m.run, t: training(m.seed, m.how) };
  going = m.type !== "pause";
  if (going) later();
});
