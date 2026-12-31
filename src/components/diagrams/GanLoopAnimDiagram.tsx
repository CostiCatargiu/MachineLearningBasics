"use client";

import { asset } from "@/lib/site";
import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

const steps: AnimStep[] = [
  { label: "Two networks. The generator makes pictures from random numbers. The discriminator says how likely a picture is to be real." },
  { label: <><b>Step 1, train the discriminator.</b> Draw random noise and let the generator make fakes.</> },
  { label: "Show the discriminator real pictures and fakes. It should answer 1 for real and 0 for fake." },
  { label: "Its mistakes give a loss. Only the discriminator's weights change; the generator is frozen." },
  { label: <><b>Step 2, train the generator.</b> New noise, new fakes, no real pictures this time.</> },
  { label: "The discriminator judges them. The generator wants the answer 1: it wants to be believed." },
  { label: "The gradient flows back through the discriminator into the generator. Now only the generator's weights change." },
  { label: "Repeat, thousands of times. Each one gets better because the other one does." },
];
const A = "#fbbf24";
const C = "#22d3ee";
const P = "#f472b6";
const G = "#34d399";

export function GanLoopAnimDiagram() {
  return (
    <AnimatedDiagram title="How a GAN is trained: two steps, again and again" steps={steps} phoneScroll ariaLabel="Noise goes into the generator, which makes fakes. The discriminator compares them with real pictures. First the discriminator learns, then the generator learns through the discriminator.">
      {(s) => {
        const one = s >= 1 && s <= 3;
        const two = s >= 4 && s <= 6;
        const on = (b: boolean) => (s === 0 || s === 7 || b ? 1 : 0.22);
        const arrow = (d: string, color: string, o: number, back = false) => <path d={d} fill="none" stroke={color} strokeWidth={back ? 4 : 2.5} strokeDasharray={back ? "9 6" : undefined} opacity={o} />;
        return (
          <svg viewBox="0 0 1000 340" className="mx-auto h-auto w-full" fontSize={15}>
            <text x={20} y={28} fill="currentColor" fontWeight={700} fontSize={17}>
              {one ? "Step 1: the discriminator learns" : two ? "Step 2: the generator learns" : ""}
            </text>
            <g opacity={on(s >= 1)}>
              <rect x={24} y={186} width={110} height={74} rx={10} fill="currentColor" fillOpacity={0.05} stroke="currentColor" strokeOpacity={0.5} />
              <text x={79} y={217} textAnchor="middle" fill="currentColor" fontWeight={700}>
                noise z
              </text>
              <text x={79} y={241} textAnchor="middle" fill="currentColor" fontSize={13}>
                0.3, −1.2, …
              </text>
            </g>
            {arrow("M136 223 h40 m-9 -7 l9 7 l-9 7", "currentColor", on(s >= 1))}
            <g opacity={on(s >= 1)}>
              <path d="M184 190 L330 150 V296 L184 256 Z" fill={A} fillOpacity={two ? 0.4 : 0.2} stroke={A} strokeWidth={two ? 4 : 2} />
              <text x={262} y={220} textAnchor="middle" fill="currentColor" fontWeight={700} fontSize={17}>
                Generator
              </text>
              <text x={262} y={242} textAnchor="middle" fill="currentColor" fontSize={13}>
                {one ? "frozen" : two ? "learns" : ""}
              </text>
            </g>
            {arrow("M336 223 h34 m-9 -7 l9 7 l-9 7", "currentColor", on(s >= 1))}
            <g opacity={on(s >= 1)}>
              <rect x={378} y={180} width={112} height={86} rx={8} fill="#000" stroke={A} strokeWidth={2.5} />
              <svg x={388} y={184} width={92} height={78} viewBox="112 140 28 28" preserveAspectRatio="xMidYMid meet">
                <image href={asset("/images/gan-digits.png")} width={280} height={168} />
              </svg>
              <text x={434} y={288} textAnchor="middle" fill="currentColor">
                fake
              </text>
            </g>
            <g opacity={on(s === 2 || s === 3)}>
              <rect x={378} y={52} width={112} height={86} rx={8} fill="#000" stroke={C} strokeWidth={2.5} />
              <path d="M420 74 q24 -10 26 10 q0 14 -30 38 h36" fill="none" stroke="#fff" strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
              <text x={434} y={158} textAnchor="middle" fill="currentColor">
                real
              </text>
              {arrow("M494 95 C540 95 540 150 578 172 m-3 -12 l3 12 l-12 1", C, 1)}
            </g>
            {arrow("M494 223 h74 m-9 -7 l9 7 l-9 7", A, on(s === 2 || s === 3 || s >= 5))}
            <g opacity={on(s >= 2 && s !== 4)}>
              <path d="M578 146 L724 186 V260 L578 300 Z" fill={C} fillOpacity={one ? 0.4 : 0.2} stroke={C} strokeWidth={one ? 4 : 2} />
              <text x={650} y={220} textAnchor="middle" fill="currentColor" fontWeight={700} fontSize={17}>
                Discriminator
              </text>
              <text x={650} y={242} textAnchor="middle" fill="currentColor" fontSize={13}>
                {one ? "learns" : two ? "frozen" : ""}
              </text>
            </g>
            {arrow("M730 223 h34 m-9 -7 l9 7 l-9 7", "currentColor", on(s === 2 || s === 3 || s >= 5))}
            <g opacity={on(s === 2 || s === 3 || s >= 5)}>
              <rect x={774} y={176} width={200} height={94} rx={12} fill={two ? A : C} fillOpacity={0.14} stroke={two ? A : C} strokeWidth={2} />
              <text x={874} y={206} textAnchor="middle" fill="currentColor" fontWeight={700}>
                {two ? "It wants this answer:" : one ? "The right answers:" : "Real or fake?"}
              </text>
              <text x={874} y={232} textAnchor="middle" fill="currentColor">
                {two ? "fake → 1" : "real → 1"}
              </text>
              {!two && (
                <text x={874} y={254} textAnchor="middle" fill="currentColor">
                  fake → 0
                </text>
              )}
            </g>
            {arrow("M874 276 V318 H650 V298 m-7 9 l7 -9 l7 9", P, s === 3 ? 1 : 0, true)}
            {arrow("M874 276 V318 H262 V284 m-7 9 l7 -9 l7 9", P, s === 6 ? 1 : 0, true)}
            <text x={462} y={336} fill="currentColor" opacity={s === 3 || s === 6 ? 1 : 0}>
              the gradient
            </text>
            <text x={874} y={70} textAnchor="middle" fill={G} fontWeight={700} opacity={s === 7 ? 1 : 0} fontSize={18}>
              ↻ repeat
            </text>
          </svg>
        );
      }}
    </AnimatedDiagram>
  );
}
