"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";
import { AMBER, CYAN, GREEN, PINK } from "./palette";

const steps: AnimStep[] = [
  { label: <>A network trained on 1.28 million ImageNet photos. The early layers see edges and textures, the later ones parts and objects.</> },
  { label: <>Its last layer, the <b>head</b>, answers &quot;which of 1,000 ImageNet classes?&quot;. That is not your question, so remove it.</> },
  { label: <>Add a new head for your 5 classes. It starts with random weights: 512 × 5 + 5 = <b>2,565</b> numbers.</> },
  { label: <><b>Feature extraction</b>: freeze the backbone. The error only updates the new head, so a small dataset is enough.</> },
  { label: <><b>Fine-tuning</b>: once the head works, unfreeze the last layers and train them with a much smaller learning rate.</> },
  { label: <>With enough data you can unfreeze everything. The edges and textures of the first layers barely need to change.</> },
];

const LAYERS = [
  { name: "edges", h: 170 },
  { name: "textures", h: 144 },
  { name: "parts", h: 118 },
  { name: "objects", h: 92 },
];

export function FineTuneAnimDiagram() {
  return (
    <AnimatedDiagram
      phoneScroll
      title="Transfer learning: keep the body, change the head"
      steps={steps}
      ariaLabel="A pretrained network with four layer groups and a head for 1,000 classes. The head is removed and replaced by a new one for 5 classes. First the layer groups are frozen and only the head learns; then the last groups are unfrozen and learn slowly; finally all of them do."
      caption="Blue layers are frozen. Amber layers learn, and a thicker arrow means a larger learning rate."
    >
      {(s) => {
        const learns = (i: number) => (s === 4 ? i >= 2 : s === 5);
        const frozen = (i: number) => s >= 3 && !learns(i);
        return (
          <svg viewBox="0 0 760 290" className="mx-auto h-auto w-full max-w-4xl">
            <defs>
              <marker id="ft-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto" markerUnits="userSpaceOnUse">
                <path d="M0 0 L10 5 L0 10 z" fill="currentColor" />
              </marker>
              <marker id="ft-back" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="14" markerHeight="14" orient="auto" markerUnits="userSpaceOnUse">
                <path d="M0 0 L10 5 L0 10 z" fill={AMBER} />
              </marker>
            </defs>
            <rect x={14} y={78} width={78} height={78} rx={8} fill="currentColor" fillOpacity={0.06} stroke="currentColor" strokeOpacity={0.4} />
            <path d="M22 142 L44 112 L58 130 L68 118 L84 142 Z" fill={GREEN} fillOpacity={0.5} />
            <circle cx={74} cy={96} r={7} fill={AMBER} fillOpacity={0.8} />
            <text x={53} y={176} textAnchor="middle" fontSize={14} fill="currentColor" opacity={0.75}>
              {s < 2 ? "photo" : "your photo"}
            </text>
            <line x1={96} x2={122} y1={117} y2={117} stroke="currentColor" strokeWidth={1.8} markerEnd="url(#ft-arrow)" />
            {LAYERS.map((l, i) => {
              const x = 128 + i * 100;
              const c = frozen(i) ? CYAN : learns(i) ? AMBER : "currentColor";
              return (
                <g key={l.name}>
                  <rect x={x} y={117 - l.h / 2} width={74} height={l.h} rx={10} fill={c} fillOpacity={frozen(i) || learns(i) ? 0.24 : 0.08} stroke={c} strokeOpacity={frozen(i) || learns(i) ? 1 : 0.45} strokeWidth={2} />
                  <text x={x + 37} y={111} textAnchor="middle" fontSize={14.5} fontWeight={600} fill="currentColor">
                    {l.name}
                  </text>
                  <text x={x + 37} y={131} textAnchor="middle" fontSize={13} fill="currentColor" opacity={s >= 3 ? 0.85 : 0}>
                    {learns(i) ? "learns" : "frozen"}
                  </text>
                  <line x1={x + 77} x2={x + 97} y1={117} y2={117} stroke="currentColor" strokeWidth={1.8} markerEnd="url(#ft-arrow)" />
                  <line x1={x + 87} x2={x + 5} y1={224} y2={224} stroke={AMBER} strokeWidth={2} markerEnd="url(#ft-back)" opacity={learns(i) ? 1 : 0} />
                </g>
              );
            })}
            <text x={315} y={20} textAnchor="middle" fontSize={15} fontWeight={700} fill="currentColor">
              Backbone, about 11.2 million weights
            </text>
            {/* old head */}
            <g opacity={s === 0 ? 1 : s === 1 ? 0.35 : 0} style={{ transform: s >= 1 ? "translate(40px, -46px)" : "translate(0px, 0px)" }}>
              <rect x={530} y={76} width={104} height={82} rx={10} fill={PINK} fillOpacity={0.2} stroke={PINK} strokeWidth={2} strokeDasharray={s === 1 ? "6 5" : undefined} />
              <text x={582} y={112} textAnchor="middle" fontSize={15} fontWeight={700} fill="currentColor">
                old head
              </text>
              <text x={582} y={133} textAnchor="middle" fontSize={13.5} fill="currentColor">
                1,000 classes
              </text>
            </g>
            {/* new head */}
            <g opacity={s >= 2 ? 1 : 0} style={{ transform: s >= 2 ? "translate(0px, 0px)" : "translate(0px, 60px)" }}>
              <rect x={530} y={76} width={104} height={82} rx={10} fill={s >= 3 ? AMBER : GREEN} fillOpacity={0.26} stroke={s >= 3 ? AMBER : GREEN} strokeWidth={2.5} />
              <text x={582} y={112} textAnchor="middle" fontSize={15} fontWeight={700} fill="currentColor">
                new head
              </text>
              <text x={582} y={133} textAnchor="middle" fontSize={13.5} fill="currentColor">
                {s >= 3 ? "learns" : "5 classes"}
              </text>
            </g>
            <line x1={638} x2={662} y1={117} y2={117} stroke="currentColor" strokeWidth={1.8} markerEnd="url(#ft-arrow)" opacity={s === 1 ? 0.15 : 1} />
            <text x={708} y={112} textAnchor="middle" fontSize={14} fontWeight={600} fill="currentColor" opacity={s === 1 ? 0.15 : 1}>
              {s < 2 ? "golden" : "scratch"}
            </text>
            <text x={708} y={131} textAnchor="middle" fontSize={14} fontWeight={600} fill="currentColor" opacity={s === 1 ? 0.15 : 1}>
              {s < 2 ? "retriever" : "or dent?"}
            </text>
            <g opacity={s >= 3 ? 1 : 0}>
              <line x1={708} x2={536} y1={224} y2={224} stroke={AMBER} strokeWidth={6} markerEnd="url(#ft-back)" />
              <text x={740} y={256} textAnchor="end" fontSize={14} fontWeight={600} fill={AMBER}>
                full learning rate
              </text>
              <text x={325} y={256} textAnchor="middle" fontSize={14} fontWeight={600} fill={AMBER} opacity={s >= 4 ? 1 : 0}>
                much smaller learning rate
              </text>
            </g>
          </svg>
        );
      }}
    </AnimatedDiagram>
  );
}
