import Link from "next/link";
import type { ReactNode } from "react";
import { SectionHeading } from "@/components/home/SectionHeading";
import { COLORS, eventById } from "./data";
import { lessonBySlug } from "./dataTop";

/** "How machines learn, in one picture": the learning loop, three kinds of learning and four building blocks. */
export function LearningModes() {
  const alphago = eventById("alphago");
  const kinds: {
    id: string;
    title: string;
    color: string;
    art: ReactNode;
    text: string;
    example: string;
    links: { href: string; label: string }[];
    note?: string;
  }[] = [
    {
      id: "supervised",
      title: "Supervised",
      color: COLORS.violet,
      art: <SupervisedArt />,
      text: "Every example comes with the right answer, the label. The model learns to predict the label.",
      example: "Photos labelled cat or dog, emails marked spam or not spam.",
      links: [lessonBySlug("what-is-ml"), lessonBySlug("data-and-features")].map((l) => ({ href: l.href, label: `Lesson ${l.week}` })),
    },
    {
      id: "unsupervised",
      title: "Unsupervised",
      color: COLORS.cyan,
      art: <UnsupervisedArt />,
      text: "There are no labels. The model finds structure on its own, such as groups of similar examples.",
      example: "Grouping customers by what they buy, with k-means.",
      links: [lessonBySlug("what-is-ml"), lessonBySlug("python-ml-toolbox")].map((l) => ({ href: l.href, label: `Lesson ${l.week}` })),
    },
    {
      id: "reinforcement",
      title: "Reinforcement",
      color: COLORS.pink,
      art: <ReinforcementArt />,
      text: "An agent acts, gets a reward or a penalty, and learns a strategy that earns more reward.",
      example: `AlphaGo learned from self-play and beat Lee Sedol in ${alphago.year}.`,
      links: [{ href: `/history#${alphago.id}`, label: "The AlphaGo story" }],
      note: `No lesson covers it yet. Lesson ${lessonBySlug("how-llms-are-trained").week} shows how it tunes chatbots (RLHF).`,
    },
  ];

  const blocks = [
    { name: "Data", color: COLORS.amber, text: "Examples turned into numbers, split into training and test sets.", lessons: ["data-and-features"] },
    { name: "Model", color: COLORS.violet, text: "A function with adjustable weights, from a line to a deep network.", lessons: ["linear-regression", "the-neuron"] },
    { name: "Loss", color: COLORS.pink, text: "One number that says how wrong the predictions are.", lessons: ["loss-and-softmax"] },
    { name: "Optimizer", color: COLORS.green, text: "The rule that changes the weights to make the loss smaller.", lessons: ["gradient-descent", "optimizers"] },
  ];

  return (
    <section id="learning" aria-labelledby="how-machines-learn" className="mx-auto max-w-[1600px] scroll-mt-32 px-5 pt-20 sm:px-8">
      <SectionHeading
        eyebrow="The core idea"
        id="how-machines-learn"
        title="How machines learn, in one picture"
        text="Almost every model on this page, from the 1958 perceptron to today's chatbots, learns with the same loop. What changes is the model, the data and the scale."
      />

      <div className="mt-8 grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <figure className="flex min-w-0 flex-col rounded-2xl border border-border bg-panel/50 p-4 sm:p-6">
          <figcaption className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="text-lg font-semibold">The learning loop</span>
            <span className="text-sm text-foreground/55">Repeat over the data, often millions of times</span>
          </figcaption>
          <div className="-mx-1 mt-4 overflow-x-auto px-1">
            <LoopDiagram />
          </div>
          <ol className="mt-4 grid gap-x-6 gap-y-2 text-sm leading-snug text-foreground/70 sm:grid-cols-2">
            <li>
              <span className="font-semibold text-foreground">1. Predict.</span> The model turns an input x into a guess ŷ with its weights w.
            </li>
            <li>
              <span className="font-semibold text-foreground">2. Measure.</span> The loss compares the guess with the label y.
            </li>
            <li>
              <span className="font-semibold text-foreground">3. Find the slope.</span> Backpropagation computes how each weight changes the loss.
            </li>
            <li>
              <span className="font-semibold text-foreground">4. Step.</span> Gradient descent moves every weight a little downhill.
            </li>
          </ol>
          <p className="mt-auto flex flex-wrap gap-x-4 gap-y-1 pt-4 text-sm">
            {(["what-is-ml", "gradient-descent", "backpropagation"] as const).map((slug) => {
              const l = lessonBySlug(slug);
              return (
                <Link key={slug} href={l.href} className="font-medium text-accent-2 hover:underline">
                  Lesson {l.week}: {l.title}
                </Link>
              );
            })}
          </p>
        </figure>

        <div className="grid min-w-0 gap-3">
          <h3 className="text-sm font-semibold tracking-wider text-foreground/55 uppercase">Three kinds of learning</h3>
          {kinds.map((k) => (
            <article key={k.id} className="relative flex gap-4 overflow-hidden rounded-2xl border border-border bg-panel/50 p-4" aria-labelledby={`kind-${k.id}`}>
              <span className="absolute inset-y-0 left-0 w-1" style={{ background: k.color }} aria-hidden />
              <div className="hidden h-24 w-24 shrink-0 rounded-xl bg-inset p-1.5 sm:block" style={{ color: k.color }} aria-hidden>
                {k.art}
              </div>
              <div className="min-w-0">
                <h4 id={`kind-${k.id}`} className="font-semibold" style={{ color: k.color }}>
                  {k.title} learning
                </h4>
                <p className="mt-1 text-sm leading-snug text-foreground/75">{k.text}</p>
                <p className="mt-1.5 text-sm leading-snug">
                  <span className="text-foreground/50">Example: </span>
                  {k.example}
                </p>
                <p className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-xs">
                  {k.links.map((l) => (
                    <Link key={l.label} href={l.href} className="font-semibold text-accent-2 hover:underline">
                      {l.label}
                    </Link>
                  ))}
                  {k.note && <span className="text-foreground/55">{k.note}</span>}
                </p>
              </div>
            </article>
          ))}
        </div>
      </div>

      <div className="mt-5 rounded-2xl border border-border bg-panel/30 p-4 sm:p-5">
        <h3 className="text-sm font-semibold tracking-wider text-foreground/55 uppercase">Four building blocks</h3>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {blocks.map((b, i) => (
            <li key={b.name} className="flex min-w-0 gap-3 rounded-xl border border-border bg-panel/60 p-3.5">
              <span
                className="grid h-9 w-9 shrink-0 place-items-center rounded-lg font-mono text-sm font-bold"
                style={{ background: `${b.color}22`, color: b.color, boxShadow: `inset 0 0 0 1px ${b.color}55` }}
                aria-hidden
              >
                {i + 1}
              </span>
              <div className="min-w-0">
                <p className="font-semibold">{b.name}</p>
                <p className="mt-0.5 text-sm leading-snug text-foreground/65">{b.text}</p>
                <p className="mt-1.5 flex flex-wrap gap-x-3 text-xs">
                  {b.lessons.map((slug) => {
                    const l = lessonBySlug(slug);
                    return (
                      <Link key={slug} href={l.href} className="font-semibold text-accent-2 hover:underline" title={l.title}>
                        Lesson {l.week}
                        <span className="sr-only">: {l.title}</span>
                      </Link>
                    );
                  })}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const LOOP_NODES = [
  { id: "data", x: 14, label: "Data", sub: "input x, label y", color: COLORS.amber },
  { id: "model", x: 194, label: "Model", sub: "weights w", color: COLORS.violet },
  { id: "pred", x: 374, label: "Prediction", sub: "ŷ = f(x; w)", color: COLORS.cyan },
  { id: "loss", x: 554, label: "Loss", sub: "L(ŷ, y)", color: COLORS.pink },
];
const NODE_W = 150;
const NODE_H = 70;
const ROW_Y = 30;

function LoopDiagram() {
  const update = { x: 374, y: 186, w: 330, h: 62 };
  const arrow = (x1: number, x2: number) => `M${x1} ${ROW_Y + NODE_H / 2}H${x2}`;
  return (
    <svg
      viewBox="0 0 720 270"
      className="h-auto w-full min-w-[540px]"
      role="img"
      aria-label="The learning loop. Data goes into the model, which makes a prediction. The loss compares the prediction with the label. A gradient update changes the model's weights, and the loop repeats."
    >
      <defs>
        <marker id="lm-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 0L10 5L0 10z" fill="currentColor" opacity={0.6} />
        </marker>
      </defs>
      {LOOP_NODES.slice(0, -1).map((n, i) => (
        <path key={n.id} d={arrow(n.x + NODE_W + 2, LOOP_NODES[i + 1].x - 4)} stroke="currentColor" strokeOpacity={0.45} strokeWidth={2} markerEnd="url(#lm-arrow)" fill="none" />
      ))}
      {/* Loss down to the update, and the update back to the model. */}
      <path
        d={`M${LOOP_NODES[3].x + NODE_W / 2} ${ROW_Y + NODE_H + 2}V${update.y - 4}`}
        stroke={COLORS.green}
        strokeWidth={2}
        strokeDasharray="5 4"
        markerEnd="url(#lm-arrow)"
        fill="none"
      />
      <path
        d={`M${update.x - 2} ${update.y + update.h / 2}H${LOOP_NODES[1].x + NODE_W / 2}V${ROW_Y + NODE_H + 6}`}
        stroke={COLORS.green}
        strokeWidth={2}
        strokeDasharray="5 4"
        markerEnd="url(#lm-arrow)"
        fill="none"
      />
      <text x={LOOP_NODES[1].x + NODE_W / 2 + 10} y={ROW_Y + NODE_H + 46} fontSize={12} fill="currentColor" opacity={0.6}>
        new weights
      </text>
      <text x={LOOP_NODES[3].x + NODE_W / 2 + 10} y={ROW_Y + NODE_H + 40} fontSize={12} fill="currentColor" opacity={0.6}>
        how wrong?
      </text>

      {LOOP_NODES.map((n, i) => (
        <g key={n.id}>
          <rect x={n.x} y={ROW_Y} width={NODE_W} height={NODE_H} rx={14} fill="var(--panel)" stroke={n.color} strokeWidth={2} />
          <rect x={n.x} y={ROW_Y} width={NODE_W} height={NODE_H} rx={14} fill={n.color} fillOpacity={0.1} />
          <text x={n.x + 14} y={ROW_Y + 18} fontSize={11} fontWeight={700} fill={n.color}>
            {i + 1}
          </text>
          <text x={n.x + NODE_W / 2} y={ROW_Y + 32} fontSize={15} fontWeight={700} textAnchor="middle" fill="currentColor">
            {n.label}
          </text>
          <text x={n.x + NODE_W / 2} y={ROW_Y + 52} fontSize={12.5} textAnchor="middle" fill="currentColor" opacity={0.65} fontStyle={n.id === "data" ? undefined : "italic"}>
            {n.sub}
          </text>
        </g>
      ))}

      <g>
        <rect x={update.x} y={update.y} width={update.w} height={update.h} rx={14} fill="var(--panel)" stroke={COLORS.green} strokeWidth={2} />
        <rect x={update.x} y={update.y} width={update.w} height={update.h} rx={14} fill={COLORS.green} fillOpacity={0.1} />
        <text x={update.x + 14} y={update.y + 18} fontSize={11} fontWeight={700} fill={COLORS.green}>
          5
        </text>
        <text x={update.x + update.w / 2} y={update.y + 27} fontSize={15} fontWeight={700} textAnchor="middle" fill="currentColor">
          Gradient update
        </text>
        <text x={update.x + update.w / 2} y={update.y + 47} fontSize={12.5} textAnchor="middle" fill="currentColor" opacity={0.65} fontStyle="italic">
          w ← w − η · ∂L/∂w
        </text>
      </g>
      <text x={14} y={update.y + 20} fontSize={12} fill="currentColor" opacity={0.55}>
        <tspan x={14}>η is the learning rate:</tspan>
        <tspan x={14} dy={17}>how big each step is.</tspan>
      </text>
    </svg>
  );
}

function SupervisedArt() {
  const a = [
    [18, 22],
    [28, 40],
    [14, 52],
    [34, 20],
    [24, 64],
  ];
  const b = [
    [60, 48],
    [72, 30],
    [70, 66],
    [56, 72],
    [80, 52],
  ];
  return (
    <svg viewBox="0 0 90 90" className="h-full w-full">
      <path d="M30 86L62 4" stroke="currentColor" strokeWidth={2} strokeDasharray="4 3" />
      {a.map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={4.5} fill="currentColor" />
      ))}
      {b.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x - 4} y={y - 4} width={8} height={8} rx={1.5} fill="none" stroke="currentColor" strokeWidth={2} />
      ))}
    </svg>
  );
}

function UnsupervisedArt() {
  const groups = [
    { cx: 24, cy: 26, pts: [[18, 22], [28, 20], [24, 32], [16, 30], [30, 28]] },
    { cx: 66, cy: 30, pts: [[62, 24], [72, 28], [64, 36], [70, 36]] },
    { cx: 42, cy: 68, pts: [[36, 64], [46, 62], [40, 74], [50, 72], [44, 68]] },
  ];
  return (
    <svg viewBox="0 0 90 90" className="h-full w-full">
      {groups.map((g) => (
        <g key={`${g.cx}-${g.cy}`}>
          <circle cx={g.cx} cy={g.cy} r={15} fill="currentColor" fillOpacity={0.12} stroke="currentColor" strokeWidth={1.5} strokeDasharray="3 3" />
          {g.pts.map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r={3.5} fill="currentColor" />
          ))}
        </g>
      ))}
    </svg>
  );
}

function ReinforcementArt() {
  return (
    <svg viewBox="0 0 90 90" className="h-full w-full" fill="none" stroke="currentColor" strokeWidth={2}>
      <rect x={8} y={30} width={28} height={28} rx={6} fill="currentColor" fillOpacity={0.15} />
      <circle cx={22} cy={42} r={3} fill="currentColor" stroke="none" />
      <path d="M17 50h10" strokeLinecap="round" />
      <rect x={56} y={22} width={28} height={44} rx={6} strokeDasharray="4 3" />
      <path d="M38 36C46 26 50 24 54 28" markerEnd="none" strokeLinecap="round" />
      <path d="M50 24l4 4-5 2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M54 60C48 68 44 68 38 54" strokeLinecap="round" />
      <path d="M36 59l2-5 4 4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M70 34l2.4 4.8 5.3.8-3.8 3.7.9 5.3-4.8-2.5-4.8 2.5.9-5.3-3.8-3.7 5.3-.8z" fill="currentColor" stroke="none" />
      <text x={45} y={18} fontSize={9} fill="currentColor" stroke="none" textAnchor="middle">
        act
      </text>
      <text x={46} y={82} fontSize={9} fill="currentColor" stroke="none" textAnchor="middle">
        reward
      </text>
    </svg>
  );
}
