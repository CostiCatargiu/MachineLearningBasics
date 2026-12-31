"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Button, DemoFrame, Slider, gaussian, seeded } from "./ui";
import { Stat } from "./gen/controls";
import { NOISE, generate, load, unpack } from "./gen/nn";
import type { PackedWeights, Weights } from "./gen/nn";
import { forward, parseModel } from "./digit/model";
import type { CnnModel, ModelJson } from "./digit/model";
import { PixelMap } from "./digit/PixelMap";

function noise(seed: number): number[] {
  const r = seeded(seed * 104729);
  for (let i = 0; i < 4; i++) r();
  return Array.from({ length: NOISE }, () => gaussian(r));
}
/** Between two noises. The mix is rescaled, so it stays as long as normal noise is. */
function between(a: number[], b: number[], t: number) {
  const m = a.map((v, i) => v * (1 - t) + b[i] * t);
  const k = Math.sqrt((1 - t) ** 2 + t ** 2);
  return m.map((v) => v / k);
}

/** A conditional GAN's generator draws digits on request; the CNN of an earlier lesson reads them. */
export function DigitGeneratorDemo() {
  const [w, setW] = useState<Weights | null>(null);
  const [cnn, setCnn] = useState<CnnModel | null>(null);
  const [failed, setFailed] = useState(false);
  const [digit, setDigit] = useState(4);
  const [a, setA] = useState(1);
  const [mix, setMix] = useState(0);
  const [exam, setExam] = useState<{ done: number; right: number } | null>(null);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    load<PackedWeights>("/models/digit-gan.json").then(
      (j) => alive.current && setW(unpack(j)),
      () => alive.current && setFailed(true),
    );
    load<ModelJson>("/models/mnist-cnn.json").then(
      (j) => alive.current && setCnn(parseModel(j)),
      () => undefined,
    );
    return () => {
      alive.current = false;
    };
  }, []);

  const z = useMemo(() => between(noise(a), noise(a + 1), mix), [a, mix]);
  const row = useMemo(() => (w ? Array.from({ length: 10 }, (_, d) => generate(w, z, d)) : null), [w, z]);
  const way = useMemo(() => (w ? Array.from({ length: 7 }, (_, i) => generate(w, between(noise(a), noise(a + 1), i / 6), digit)) : null), [w, a, digit]);
  const read = row && cnn ? forward(cnn, row[digit]) : null;

  const test = async () => {
    if (!w || !cnn) return;
    let right = 0;
    for (let i = 0; i < 200; i++) {
      if (forward(cnn, generate(w, noise(500 + i), i % 10)).digit === i % 10) right++;
      if (i % 10 === 9) {
        setExam({ done: i + 1, right });
        await new Promise((r) => setTimeout(r, 0));
        if (!alive.current) return;
      }
    }
  };

  return (
    <DemoFrame title="Ask a generator for a digit" subtitle="This generator was trained as a conditional GAN on 10,000 handwritten digits. It gets 16 random numbers and the digit you want. Nobody wrote these digits: they are drawn new, here in your browser.">
      <div data-demo="digit-generator" className="space-y-4">
        <div className="grid items-start gap-5 md:grid-cols-[13rem_minmax(0,1fr)]">
          <div>
            <PixelMap data={row?.[digit] ?? null} w={28} h={28} mode="gray" size={208} title={`A generated ${digit}`} className="rounded-xl border border-border bg-black" />
            <p className="mt-2 text-sm" aria-live="polite" data-read={read?.digit ?? ""}>
              {failed ? "The generator could not be loaded." : read ? `The CNN of lesson 14 reads: ${read.digit}, ${Math.round(read.probs[read.digit] * 100)} % sure.` : "Loading the generator"}
            </p>
          </div>
          <div className="space-y-4">
            <div>
              <p className="mb-1.5 text-sm font-semibold">Same noise, ten requests. Pick a digit.</p>
              <div className="grid grid-cols-5 gap-2 sm:grid-cols-10">
                {Array.from({ length: 10 }, (_, d) => (
                  <button key={d} type="button" aria-pressed={d === digit} aria-label={`Digit ${d}`} onClick={() => setDigit(d)} className={`overflow-hidden rounded-lg border-2 ${d === digit ? "border-accent" : "border-border hover:border-accent/60"}`}>
                    <PixelMap data={row?.[d] ?? null} w={28} h={28} mode="gray" size={120} title={`A generated ${d}`} className="bg-black" />
                    <span className="block py-0.5 text-center font-mono text-sm">{d}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap items-end gap-4">
              <Button
                primary
                onClick={() => {
                  setA(a + 1);
                  setMix(0);
                }}
                disabled={!w}
              >
                New noise
              </Button>
              <div className="min-w-52 flex-1">
                <Slider label="From this noise to the next one" value={mix} min={0} max={1} step={0.05} onChange={setMix} />
              </div>
            </div>
            <div>
              <p className="mb-1.5 text-sm font-semibold">The way from one {digit} to another: every point in between is a {digit} too</p>
              <div className="grid grid-cols-7 gap-1.5">
                {Array.from({ length: 7 }, (_, i) => (
                  <PixelMap key={i} data={way?.[i] ?? null} w={28} h={28} mode="gray" size={110} title={`Step ${i + 1} of 7`} className={`rounded-md border-2 bg-black ${Math.round(mix * 6) === i ? "border-amber-400" : "border-border"}`} />
                ))}
              </div>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={() => void test()} disabled={!w || !cnn || (exam !== null && exam.done < 200)}>
            Generate 200 and let the CNN read them
          </Button>
          {exam && (
            <div data-exam={exam.done === 200 ? exam.right : ""}>
              <Stat label={`${exam.done} generated digits`}>
                {Math.round((exam.right / exam.done) * 100)} % <span className="text-sm font-normal">read as the digit that was asked for</span>
              </Stat>
            </div>
          )}
        </div>
      </div>
    </DemoFrame>
  );
}
