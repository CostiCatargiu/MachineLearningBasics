"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";
import { AMBER, CYAN, GREEN, PINK, VIOLET } from "./palette";

// ResNet-18: about 11.7 million weights.
const MB = [46.8, 23.4, 11.7];
const PREC = ["FP32", "FP16", "INT8"];

const steps: AnimStep[] = [
  { label: <>Training is done. The model still needs Python and PyTorch to run, which a camera or a phone does not have.</> },
  { label: <><b>Export</b> to ONNX: one file with the layers, their connections and the weights, readable without PyTorch.</> },
  { label: <><b>Check</b>: give the same image to both. The outputs must agree up to tiny rounding differences.</> },
  { label: <>Pick the runtime made for the target: TensorRT for an NVIDIA board, Core ML for an iPhone, ONNX Runtime for a browser.</> },
  { label: <><b>FP16</b> stores each weight in 2 bytes instead of 4: {MB[0]} MB becomes {MB[1]} MB, with almost the same accuracy.</> },
  { label: <><b>INT8</b> needs 1 byte: {MB[2]} MB, a quarter of the size. Measure the accuracy again before you ship it.</> },
];

const TARGETS = [
  { t: "TensorRT", sub: "NVIDIA GPU, Jetson" },
  { t: "Core ML", sub: "iPhone, iPad, Mac" },
  { t: "ONNX Runtime", sub: "server, browser" },
  { t: "OpenVINO", sub: "Intel CPU, NPU" },
];

export function ExportCheckAnimDiagram() {
  return (
    <AnimatedDiagram
      phoneScroll
      title="From a trained model to the device"
      steps={steps}
      ariaLabel="A PyTorch model is exported to an ONNX file. The same image gives the same outputs in both. The file is then converted for a runtime such as TensorRT, Core ML, ONNX Runtime or OpenVINO. The weights shrink from 46.8 megabytes in FP32 to 23.4 in FP16 and 11.7 in INT8."
      caption="Sizes are for the 11.7 million weights of ResNet-18. The three outputs are example values."
    >
      {(s) => {
        const p = Math.max(0, s - 3);
        const out = (x: number, v: string[], c: string) => (
          <g opacity={s >= 2 ? 1 : 0} fontFamily="var(--font-mono)">
            {v.map((t, i) => (
              <text key={i} x={x} y={196 + i * 19} textAnchor="middle" fontSize={14} fill={c} fontWeight={600}>
                {t}
              </text>
            ))}
          </g>
        );
        return (
          <svg viewBox="0 0 760 292" className="mx-auto h-auto w-full max-w-4xl">
            <defs>
              <marker id="exp-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
                <path d="M0 0 L10 5 L0 10 z" fill="currentColor" />
              </marker>
            </defs>
            <g fill="currentColor">
              <rect x={14} y={48} width={150} height={104} rx={14} fill={VIOLET} fillOpacity={0.18} stroke={VIOLET} strokeWidth={s === 0 ? 3.5 : 2} />
              <text x={89} y={92} textAnchor="middle" fontSize={17} fontWeight={700}>
                PyTorch
              </text>
              <text x={89} y={114} textAnchor="middle" fontSize={13.5} opacity={0.75}>
                trained model
              </text>
              <g opacity={s >= 1 ? 1 : 0.12}>
                <line x1={170} x2={244} y1={100} y2={100} stroke="currentColor" strokeWidth={2} markerEnd="url(#exp-arrow)" />
                <text x={206} y={90} textAnchor="middle" fontSize={13.5} fontWeight={600}>
                  export
                </text>
                <path d="M252 48 h108 l32 32 v72 h-140 z" fill={CYAN} fillOpacity={0.16} stroke={CYAN} strokeWidth={s === 1 ? 3.5 : 2} strokeLinejoin="round" />
                <path d="M360 48 v32 h32" fill="none" stroke={CYAN} strokeWidth={2} />
                <text x={318} y={102} textAnchor="middle" fontSize={16} fontWeight={700}>
                  model.onnx
                </text>
                <text x={318} y={123} textAnchor="middle" fontSize={13.5} opacity={0.75}>
                  layers + weights
                </text>
              </g>
            </g>
            {out(89, ["0.912", "0.061", "0.027"], VIOLET)}
            {out(322, ["0.912", "0.061", "0.027"], CYAN)}
            <g opacity={s >= 2 ? 1 : 0}>
              <circle cx={206} cy={212} r={20} fill={GREEN} fillOpacity={0.25} stroke={GREEN} strokeWidth={2.5} />
              <path d="M197 212 l7 8 l13 -15" fill="none" stroke={GREEN} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
              <text x={206} y={256} textAnchor="middle" fontSize={14} fontWeight={600} fill="currentColor">
                same output
              </text>
            </g>
            <g opacity={s >= 3 ? 1 : 0.1} fill="currentColor">
              {TARGETS.map((t, i) => {
                const y = 14 + i * 47;
                return (
                  <g key={t.t}>
                    <path d={`M396 100 C 440 100, 430 ${y + 19}, 470 ${y + 19}`} fill="none" stroke="currentColor" strokeOpacity={0.6} strokeWidth={1.6} markerEnd="url(#exp-arrow)" />
                    <rect x={474} y={y} width={272} height={39} rx={10} fill={GREEN} fillOpacity={0.13} stroke={GREEN} strokeWidth={1.8} />
                    <text x={488} y={y + 25} fontSize={15} fontWeight={700}>
                      {t.t}
                    </text>
                    <text x={734} y={y + 25} textAnchor="end" fontSize={13.5} opacity={0.75}>
                      {t.sub}
                    </text>
                  </g>
                );
              })}
            </g>
            <g opacity={s >= 4 ? 1 : 0} fill="currentColor">
              {MB.map((m, i) => (
                <g key={i} opacity={i <= p ? 1 : 0.12}>
                  <text x={466} y={226 + i * 25} textAnchor="end" fontSize={14} fontWeight={600}>
                    {PREC[i]}
                  </text>
                  <rect x={474} y={212 + i * 25} width={(m / MB[0]) * 200} height={19} rx={5} fill={i === p ? AMBER : PINK} fillOpacity={i === p ? 0.45 : 0.18} stroke={i === p ? AMBER : PINK} />
                  <text x={480 + (m / MB[0]) * 200} y={226 + i * 25} fontSize={14} fontWeight={600}>
                    {m} MB
                  </text>
                </g>
              ))}
            </g>
          </svg>
        );
      }}
    </AnimatedDiagram>
  );
}
