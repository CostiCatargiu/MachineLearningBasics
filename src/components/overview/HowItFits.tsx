import Link from "next/link";
import { SectionHeading } from "@/components/home/SectionHeading";
import { COLORS, lessonLink } from "./data";

type Node = { name: string; text: string; lesson: string; color: string };

const trunk: Node[] = [
  { name: "Neuron", text: "Weighted sum, then an activation", lesson: "the-neuron", color: COLORS.violet },
  { name: "Network", text: "Layers of neurons", lesson: "multilayer-networks", color: COLORS.violet },
  { name: "Backpropagation", text: "How every weight learns", lesson: "backpropagation", color: COLORS.cyan },
];

const branches: { label: string; color: string; nodes: Node[] }[] = [
  {
    label: "Images",
    color: COLORS.amber,
    nodes: [
      { name: "Convolution", text: "Filters slide over pixels", lesson: "convolutions", color: COLORS.amber },
      { name: "CNN", text: "Stacks of filters learn features", lesson: "cnn-architectures", color: COLORS.amber },
      { name: "Detectors", text: "Boxes and classes for every object", lesson: "object-detection", color: COLORS.orange },
    ],
  },
  {
    label: "Text",
    color: COLORS.green,
    nodes: [
      { name: "Embeddings", text: "Words become vectors", lesson: "embeddings", color: COLORS.pink },
      { name: "Attention and transformer", text: "Every token looks at every other", lesson: "attention", color: COLORS.pink },
      { name: "LLM", text: "Predicts the next token, at scale", lesson: "how-llms-generate", color: COLORS.green },
    ],
  },
];

const tools: { name: string; lesson: string }[] = [
  { name: "NumPy and scikit-learn", lesson: "python-ml-toolbox" },
  { name: "PyTorch, TensorFlow, Keras", lesson: "deep-learning-frameworks" },
  { name: "OpenCV", lesson: "opencv-image-processing" },
  { name: "Vision toolkit", lesson: "computer-vision-libraries" },
];

function Box({ n }: { n: Node }) {
  const l = lessonLink(n.lesson);
  return (
    <Link
      href={l?.href ?? "/lessons"}
      className="group relative block h-full min-w-0 rounded-xl border bg-panel px-3.5 py-2.5 transition hover:-translate-y-0.5 hover:bg-soft-strong"
      style={{ borderColor: `${n.color}99`, boxShadow: `0 0 18px -8px ${n.color}` }}
    >
      <span className="flex items-baseline justify-between gap-2">
        <span className="leading-tight font-semibold">{n.name}</span>
        {l && (
          <span className="shrink-0 rounded-md px-1.5 text-xs font-semibold tabular-nums group-hover:text-accent-2" style={{ color: n.color, background: `${n.color}1f` }}>
            {l.week}
          </span>
        )}
      </span>
      <span className="mt-0.5 block text-sm leading-snug text-foreground/65">{n.text}</span>
      {l && <span className="sr-only">Lesson {l.week}: {l.title}</span>}
    </Link>
  );
}

function Arrow() {
  return (
    <span className="grid shrink-0 place-items-center text-foreground/35" aria-hidden>
      <svg viewBox="0 0 24 24" className="h-5 w-5 rotate-90 md:rotate-0" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M5 12h14M13 6l6 6-6 6" />
      </svg>
    </span>
  );
}

export function HowItFits() {
  return (
    <section id="fit" aria-labelledby="how-it-fits" className="mx-auto max-w-[1600px] scroll-mt-24 px-5 pt-20 sm:px-8">
      <SectionHeading
        eyebrow="The big picture"
        id="how-it-fits"
        title="How the pieces fit"
        text="Every model on this page is built from the same parts: one neuron, many layers, one learning rule. Then two branches, one for images and one for text. The number on each box is its lesson."
      />
      <div className="mt-8 rounded-2xl border border-border bg-panel/40 p-4 sm:p-6">
        <div className="flex flex-col gap-2 md:flex-row md:items-center">
          <div className="md:flex-[2.2]">
            <p className="px-1 pb-1.5 text-xs font-semibold tracking-wider text-foreground/55 uppercase">Shared foundation</p>
            <ol className="flex flex-col gap-2 md:flex-row md:items-stretch" aria-label="Shared foundation">
              {trunk.map((n, i) => (
                <li key={n.name} className="flex flex-col gap-2 md:flex-1 md:flex-row md:items-center">
                  {i > 0 && <Arrow />}
                  <div className="min-w-0 flex-1 self-stretch">
                    <Box n={n} />
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <span className="grid shrink-0 place-items-center text-foreground/35 md:pt-6" aria-hidden>
            <svg viewBox="0 0 40 120" className="hidden h-32 w-10 md:block" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M2 60h12M14 60C24 60 22 22 34 22M14 60C24 60 22 98 34 98M30 18l5 4-5 4M30 94l5 4-5 4" />
            </svg>
            <svg viewBox="0 0 24 24" className="h-5 w-5 md:hidden" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 5v14M6 13l6 6 6-6" />
            </svg>
          </span>
          <div className="grid gap-3 md:flex-[3]">
            {branches.map((b) => (
              <div key={b.label} className="rounded-xl border border-dashed p-2" style={{ borderColor: `${b.color}66` }}>
                <p className="px-1 pb-1.5 text-xs font-semibold tracking-wider uppercase" style={{ color: b.color }}>
                  {b.label}
                </p>
                <ol className="flex flex-col gap-2 sm:flex-row sm:items-stretch" aria-label={`${b.label} branch`}>
                  {b.nodes.map((n, i) => (
                    <li key={n.name} className="flex flex-col gap-2 sm:flex-1 sm:flex-row sm:items-center">
                      {i > 0 && (
                        <span className="grid shrink-0 place-items-center text-foreground/35" aria-hidden>
                          <svg viewBox="0 0 24 24" className="h-5 w-5 rotate-90 sm:rotate-0" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M5 12h14M13 6l6 6-6 6" />
                          </svg>
                        </span>
                      )}
                      <div className="min-w-0 flex-1 self-stretch">
                        <Box n={n} />
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-4 rounded-xl border border-border bg-inset p-3">
          <p className="px-1 pb-2 text-xs font-semibold tracking-wider uppercase" style={{ color: COLORS.blue }}>
            Tools underneath everything
          </p>
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {tools.map((t) => {
              const l = lessonLink(t.lesson);
              return (
                <li key={t.name}>
                  <Link
                    href={l?.href ?? "/lessons"}
                    className="flex items-center justify-between gap-2 rounded-lg border bg-panel px-3 py-2 text-sm font-medium transition hover:bg-soft-strong"
                    style={{ borderColor: `${COLORS.blue}66` }}
                  >
                    <span>{t.name}</span>
                    {l && (
                      <span className="shrink-0 rounded-md px-1.5 text-xs font-semibold tabular-nums" style={{ color: COLORS.blue, background: `${COLORS.blue}1f` }}>
                        {l.week}
                        <span className="sr-only">: lesson {l.week}, {l.title}</span>
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
