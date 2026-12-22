// Computes the "On a real image" part of the Image operations off the main thread, so the page never freezes.
import { compute, transferables } from "./compute";
import type { OpsJob } from "./compute";

type Msg = { id: number; job: OpsJob };

addEventListener("message", (e: MessageEvent<Msg>) => {
  const { id, job } = e.data;
  try {
    const done = compute(job);
    postMessage({ id, done }, { transfer: transferables(done) });
  } catch (err) {
    postMessage({ id, error: err instanceof Error ? err.message : String(err) });
  }
});
