// Runs the YOLOX model off the main thread, so the page never freezes while the model works.
import { detect, loadDetector } from "./engine";

type Msg = { id: number; type: "load"; url: string; hint: number } | { id: number; type: "detect"; rgba: Uint8ClampedArray };

addEventListener("message", async (e: MessageEvent<Msg>) => {
  const m = e.data;
  try {
    if (m.type === "load") {
      const loaded = await loadDetector(m.url, m.hint, (p) => postMessage({ id: m.id, progress: p }));
      postMessage({ id: m.id, done: loaded });
    } else {
      postMessage({ id: m.id, done: await detect(m.rgba) });
    }
  } catch (err) {
    postMessage({ id: m.id, error: err instanceof Error ? err.message : String(err) });
  }
});
