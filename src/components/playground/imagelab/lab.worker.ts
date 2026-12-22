// Runs the image operations off the main thread, so the page never freezes on a large photo.
import { compute } from "./compute";
import type { Job } from "./compute";

type Msg = { id: number; job: Job };

addEventListener("message", (e: MessageEvent<Msg>) => {
  const { id, job } = e.data;
  try {
    postMessage({ id, done: compute(job) });
  } catch (err) {
    postMessage({ id, error: err instanceof Error ? err.message : String(err) });
  }
});
