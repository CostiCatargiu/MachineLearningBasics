import { asset } from "@/lib/site";
// The three YOLOX models the Live detector offers, all official Megvii releases under Apache 2.0.
// Sizes, mAP and weights come from the YOLOX README. The input size here is only a hint for the text
// shown before loading: the detector reads the real size from the model when it loads.

export type ModelId = "nano" | "tiny" | "s";

export type ModelInfo = {
  id: ModelId;
  name: string;
  url: string;
  /** Download size in MB. */
  mb: number;
  /** Input side from the README; the loaded model's own value wins. */
  input: number;
  /** COCO val mAP 0.5:0.95. */
  map: number;
  /** Millions of weights. */
  weights: number;
  speed: string;
};

export const MODELS: ModelInfo[] = [
  { id: "nano", name: "YOLOX-nano", url: asset("/models/yolox/yolox_nano.onnx"), mb: 3.5, input: 416, map: 25.8, weights: 0.91, speed: "fastest" },
  { id: "tiny", name: "YOLOX-tiny", url: asset("/models/yolox/yolox_tiny.onnx"), mb: 19.3, input: 416, map: 32.8, weights: 5.06, speed: "slower, more accurate" },
  { id: "s", name: "YOLOX-s", url: asset("/models/yolox/yolox_s.onnx"), mb: 34.2, input: 640, map: 40.5, weights: 9.0, speed: "slowest, most accurate; seconds per photo on a CPU" },
];

export const MODEL_BY_ID = Object.fromEntries(MODELS.map((m) => [m.id, m])) as Record<ModelId, ModelInfo>;

export const isModelId = (v: unknown): v is ModelId => v === "nano" || v === "tiny" || v === "s";

/* The picked model, remembered in localStorage and read with useSyncExternalStore. */
const KEY = "live-model";
const listeners = new Set<() => void>();

export function subscribeModel(l: () => void) {
  listeners.add(l);
  window.addEventListener("storage", l);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", l);
  };
}

// used when the browser blocks localStorage: the choice then lasts until the page closes
let memory: ModelId = "nano";

export function readModel(): ModelId {
  try {
    const v = localStorage.getItem(KEY);
    return isModelId(v) ? v : memory;
  } catch {
    return memory;
  }
}

export function saveModel(id: ModelId) {
  memory = id;
  try {
    localStorage.setItem(KEY, id);
  } catch {
    // blocked storage: memory keeps the choice
  }
  listeners.forEach((l) => l());
}
