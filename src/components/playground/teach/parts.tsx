"use client";

import { asset } from "@/lib/site";
import { CopyBlock } from "../detlab/CopyBlock";

/** The loss after some rounds of training; held is empty without kept-back pictures. */
export type Curve = { rounds: number; at: number[]; train: number[]; held: number[]; trainAcc: number; heldAcc: number | null };
export type Dot = { id: number; xy: [number, number]; cls: number; held: boolean };

const CYAN = "#22d3ee";
const PINK = "#f472b6";

export function Curves({ c }: { c: Curve | null }) {
  if (!c) {
    return (
      <p className="mt-3 text-sm leading-snug text-foreground/80">
        A ready-made network turns each picture into 384 numbers. Training only adjusts one small layer that turns these numbers into one score per class. That is why a few pictures are enough. It is called <b>transfer learning</b>.
      </p>
    );
  }
  const finite = [...c.train, ...c.held].filter(Number.isFinite);
  const max = Math.min(12, Math.max(1, ...finite));
  const line = (v: number[]) => v.map((y, i) => `${44 + (c.at[i] / c.rounds) * 300},${150 - (Math.min(max, y) / max) * 132}`).join(" ");
  const pct = (v: number) => `${Math.round(v * 100)} %`;
  return (
    <div className="mt-3" data-teach-curve={c.at[c.at.length - 1]} data-held={c.heldAcc ?? ""} data-train={c.trainAcc}>
      <svg viewBox="0 0 356 176" className="h-auto w-full" role="img" aria-label={`Training loss falls from ${c.train[0].toFixed(2)} to ${c.train[c.train.length - 1].toFixed(2)}`}>
        {[0, max / 2, max].map((v, i) => (
          <g key={i}>
            <line x1={44} x2={344} y1={150 - i * 66} y2={150 - i * 66} stroke="currentColor" strokeOpacity={i ? 0.14 : 0.4} />
            <text x={38} y={154 - i * 66} textAnchor="end" fontSize={13} fill="currentColor" opacity={0.75}>
              {v.toFixed(1)}
            </text>
          </g>
        ))}
        <polyline points={line(c.train)} fill="none" stroke={CYAN} strokeWidth={3} />
        {c.held.length > 0 && <polyline points={line(c.held)} fill="none" stroke={PINK} strokeWidth={3} />}
        <text x={44} y={170} fontSize={13} fill="currentColor" opacity={0.75}>
          0
        </text>
        <text x={344} y={170} textAnchor="end" fontSize={13} fill="currentColor" opacity={0.75}>
          {c.rounds} rounds
        </text>
        <text x={200} y={170} textAnchor="middle" fontSize={13} fill="currentColor" opacity={0.75}>
          loss
        </text>
      </svg>
      <div className="mt-1 grid grid-cols-2 gap-2 text-sm">
        <div className="rounded-lg border border-border bg-soft px-2.5 py-1.5" style={{ borderLeft: `4px solid ${CYAN}` }}>
          Training pictures <b className="block text-lg tabular-nums">{pct(c.trainAcc)}</b>
        </div>
        <div className="rounded-lg border border-border bg-soft px-2.5 py-1.5" style={{ borderLeft: `4px solid ${PINK}` }}>
          Kept back <b className="block text-lg tabular-nums">{c.heldAcc === null ? "none" : pct(c.heldAcc)}</b>
        </div>
      </div>
    </div>
  );
}

/** Every training picture as a dot: pictures with similar numbers lie close together. The ringed dot is the test picture. */
export function PictureMap({ dots, live, colors }: { dots: Dot[]; live: [number, number] | null; colors: string[] }) {
  const xs = dots.map((d) => d.xy[0]);
  const ys = dots.map((d) => d.xy[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
  const px = (x: number) => clamp(18 + ((x - x0) / (x1 - x0 || 1)) * 264, 8, 292);
  const py = (y: number) => clamp(14 + ((y - y0) / (y1 - y0 || 1)) * 122, 8, 142);
  return (
    <figure>
      <svg viewBox="0 0 300 150" className="h-auto w-full rounded-lg border border-border bg-soft" role="img" aria-label="A map of the training pictures, with the test picture as a ringed dot" data-teach-map={dots.length}>
        {dots.map((d) => (
          <circle key={d.id} cx={px(d.xy[0])} cy={py(d.xy[1])} r={5} fill={colors[d.cls]} fillOpacity={d.held ? 0.35 : 0.85} stroke={colors[d.cls]} />
        ))}
        {live && (
          <g>
            <circle cx={px(live[0])} cy={py(live[1])} r={11} fill="none" stroke="currentColor" strokeWidth={2.5} />
            <circle cx={px(live[0])} cy={py(live[1])} r={4} fill="currentColor" />
          </g>
        )}
      </svg>
      <figcaption className="mt-1 text-sm leading-snug text-foreground/80">Each dot is a picture; similar ones lie close together. The ring is the test picture.</figcaption>
    </figure>
  );
}

const CODE = `# Folders: photos/cup/*.jpg, photos/keys/*.jpg, ...
# pip install onnxruntime scikit-learn pillow numpy
from pathlib import Path
import numpy as np
import onnxruntime as ort
from PIL import Image, ImageOps
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

net = ort.InferenceSession("yolox_nano_features.onnx")

def features(path):
    img = ImageOps.fit(Image.open(path).convert("RGB"), (224, 224))
    x = np.asarray(img, np.float32)[:, :, ::-1]          # RGB to BGR
    x = x.transpose(2, 0, 1)[None].copy()                 # 1 x 3 x 224 x 224
    mid, deep = net.run(["mid", "deep"], {"images": x})
    return np.concatenate([mid.mean((0, 2, 3)), deep.mean((0, 2, 3))])

files = sorted(Path("photos").glob("*/*.jpg"))
X = np.array([features(f) for f in files])                # one row of 384 numbers each
y = [f.parent.name for f in files]

Xa, Xb, ya, yb = train_test_split(X, y, test_size=0.25, stratify=y, random_state=0)
model = make_pipeline(StandardScaler(), LogisticRegression(C=0.1, max_iter=1000))
model.fit(Xa, ya)
print("kept-back pictures:", model.score(Xb, yb))
print(model.predict([features(files[0])]))`;

export function PythonCode() {
  return (
    <details className="rounded-2xl border border-border bg-panel/80 p-3 sm:p-4" data-teach-python>
      <summary className="cursor-pointer text-sm font-semibold">The same in Python, with your own folders of photos</summary>
      <p className="my-2 text-sm text-foreground/80">
        Download{" "}
        <a href={asset("/models/yolox/yolox_nano_features.onnx")} download className="font-medium text-accent-2 underline-offset-2 hover:underline">
          yolox_nano_features.onnx
        </a>{" "}
        (1.6 MB): the first layers of YOLOX-nano by Megvii, Apache License 2.0.
      </p>
      <CopyBlock title="Python" text={CODE} />
    </details>
  );
}
