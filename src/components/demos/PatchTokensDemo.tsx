"use client";

import { asset } from "@/lib/site";
import { useState } from "react";
import { DemoFrame } from "./ui";
import { Choice, Stat } from "./gen/controls";

const PHOTOS: Record<string, [string, string]> = {
  dog: [asset("/models/yolox/samples/dog-walk.jpg"), "Dog walk"],
  bus: [asset("/models/yolox/samples/street-bus.jpg"), "Bus stop"],
  kitchen: [asset("/models/yolox/samples/kitchen.jpg"), "Kitchen"],
};
const n = (v: number) => v.toLocaleString("en-US");

/** How a vision transformer cuts a photo into tokens, and what the patch size costs. */
export function PatchTokensDemo() {
  const [photo, setPhoto] = useState("dog");
  const [side, setSide] = useState(224);
  const [patch, setPatch] = useState(16);
  const [picked, setPicked] = useState<number | null>(null);
  const per = side / patch;
  const tokens = per * per;
  const [src, label] = PHOTOS[photo];
  const at = picked !== null && picked < tokens ? picked : Math.floor(per / 2) * per + Math.floor(per / 2);
  const r = Math.floor(at / per);
  const c = at % per;
  const all = tokens + 1;
  return (
    <DemoFrame title="A photo becomes a sentence of patches" subtitle="A vision transformer cuts the picture into squares and treats every square like a word. Smaller squares show more detail, but attention compares every token with every other one.">
      <div data-demo="patch-tokens" className="space-y-4">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Choice label="Photo" options={Object.entries(PHOTOS).map(([k, v]) => [k, v[1]])} value={photo} onChange={setPhoto} />
          <Choice label="Patch size" options={[[32, "32 × 32"], [16, "16 × 16"], [14, "14 × 14"], [8, "8 × 8"]]} value={patch} onChange={(v) => setPatch(v)} />
          <Choice label="Picture side" options={[[224, "224"], [448, "448"]]} value={side} onChange={(v) => setSide(v)} />
        </div>
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          <svg viewBox="0 0 448 448" className="mx-auto h-auto w-full max-w-[430px] cursor-pointer rounded-xl" role="img" aria-label={`${label}, cut into ${per} by ${per} patches`}
            onClick={(e) => {
              const b = e.currentTarget.getBoundingClientRect();
              const q = (v: number) => Math.min(per - 1, Math.max(0, Math.floor(v * per)));
              setPicked(q((e.clientY - b.top) / b.height) * per + q((e.clientX - b.left) / b.width));
            }}
          >
            <image href={src} width={448} height={448} preserveAspectRatio="xMidYMid slice" />
            {Array.from({ length: per - 1 }, (_, i) => {
              const p = ((i + 1) * 448) / per;
              return (
                <g key={i} stroke="#fff" strokeWidth={per > 40 ? 0.6 : 1.4} strokeOpacity={0.75}>
                  <line x1={p} x2={p} y1={0} y2={448} />
                  <line y1={p} y2={p} x1={0} x2={448} />
                </g>
              );
            })}
            <rect x={(c * 448) / per} y={(r * 448) / per} width={448 / per} height={448 / per} fill="none" stroke="#fbbf24" strokeWidth={4} />
          </svg>
          <div className="space-y-3">
            <div className="flex items-center gap-4">
              <svg viewBox={`${(c * 448) / per} ${(r * 448) / per} ${448 / per} ${448 / per}`} className="h-28 w-28 shrink-0 rounded-lg border-4 border-amber-400" role="img" aria-label="The chosen patch">
                <image href={src} width={448} height={448} preserveAspectRatio="xMidYMid slice" />
              </svg>
              <p className="text-sm leading-relaxed">
                <b>
                  Patch {at + 1} of {n(tokens)}
                </b>{" "}
                (row {r + 1}, column {c + 1}). Its {patch} × {patch} pixels in 3 colours are{" "}
                <b>
                  {patch} · {patch} · 3 = {n(patch * patch * 3)} numbers
                </b>
                . One learned matrix turns them into the patch&apos;s embedding, as the table of word vectors does for a word. Click the photo for another patch.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Stat label="Patches">
                {side} / {patch} = {per}, {per} × {per} = {n(tokens)}
              </Stat>
              <Stat label="Tokens, with the class token">{n(all)}</Stat>
              <Stat label="Attention scores per head">
                {n(all)}² = {n(all * all)}
              </Stat>
              <Stat label="Compared with 16 × 16 at 224" tone={all * all > 60000 ? "bad" : undefined}>
                {((all * all) / (197 * 197)).toFixed(all * all < 197 * 197 ? 2 : 1)} ×
              </Stat>
            </div>
            <p className="text-sm text-foreground/75">
              The name ViT-B/16 means: size B (base), patches of 16 × 16 pixels.
            </p>
          </div>
        </div>
      </div>
    </DemoFrame>
  );
}
