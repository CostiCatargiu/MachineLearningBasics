// Runs the opened-up YOLOX-nano off the main thread.
import { loadXray, look } from "./xrayEngine";

type Msg = { id: number; type: "load" } | { id: number; type: "look"; rgba: Uint8ClampedArray; maps: boolean };

addEventListener("message", async (e: MessageEvent<Msg>) => {
  const m = e.data;
  try {
    if (m.type === "load") {
      await loadXray((loaded, total) => postMessage({ id: m.id, loaded, total }));
      postMessage({ id: m.id, done: true });
    } else {
      const r = await look(m.rgba, m.maps);
      const buffers = [r.out.buffer, ...(r.maps ? Object.values(r.maps).map((f) => f.data.buffer) : [])] as ArrayBuffer[];
      (postMessage as (m: unknown, t: Transferable[]) => void)({ id: m.id, done: r }, buffers);
    }
  } catch (err) {
    postMessage({ id: m.id, error: err instanceof Error ? err.message : String(err) });
  }
});
