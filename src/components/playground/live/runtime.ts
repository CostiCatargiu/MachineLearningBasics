// Downloads and starts ONNX Runtime Web from this site (never from a CDN). Used by the Live detector and by Train your own.
import { BASE_PATH, asset } from "@/lib/site";
import type * as OrtTypes from "onnxruntime-web";

export type Ort = typeof OrtTypes;

export const RUNTIME_URL = asset("/ort/ort.wasm.bundle.min.mjs");
export const WASM_URL = asset("/ort/ort-wasm-simd-threaded.wasm");

/** Downloads a file and reports the bytes received so far. */
export async function download(url: string, onBytes: (loaded: number, total: number) => void): Promise<Uint8Array> {
  const res = await fetch(url);
  if (!res.ok || !res.body) throw new Error(`Could not download ${url} (HTTP ${res.status})`);
  // with compression, content-length counts the compressed bytes and cannot be compared with what arrives
  const total = res.headers.get("content-encoding") ? 0 : Number(res.headers.get("content-length")) || 0;
  const reader = res.body.getReader();
  const parts: Uint8Array[] = [];
  let loaded = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    loaded += value.length;
    onBytes(loaded, total);
  }
  const all = new Uint8Array(loaded);
  let at = 0;
  for (const p of parts) {
    all.set(p, at);
    at += p.length;
  }
  return all;
}

export async function startRuntime(wasm: Uint8Array): Promise<Ort> {
  const origin = self.location.origin;
  const mod = (await import(/* webpackIgnore: true */ /* turbopackIgnore: true */ origin + RUNTIME_URL)) as Ort;
  // one thread: several threads need cross-origin isolation (COOP and COEP headers), which this site does not set
  mod.env.wasm.numThreads = 1;
  mod.env.wasm.proxy = false;
  mod.env.wasm.wasmPaths = `${origin}${BASE_PATH}/ort/`;
  mod.env.wasm.wasmBinary = wasm;
  return mod;
}
