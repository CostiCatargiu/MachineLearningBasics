import Link from "next/link";
import { lessonLink } from "@/components/overview/data";
import { techById, type TechId } from "./data";

type Row = { have: string; icon: string; need: string; use: string; tech: TechId; lessons: string[] };

const rows: Row[] = [
  { have: "A table of numbers", icon: "▦", need: "A number: a price, a load, a demand", use: "Regression or gradient-boosted trees", tech: "classic", lessons: ["linear-regression", "classic-classifiers"] },
  { have: "A table of numbers", icon: "▦", need: "A class or a risk score", use: "Trees, logistic regression or an SVM", tech: "classic", lessons: ["classic-classifiers", "classification-metrics"] },
  { have: "An image", icon: "◩", need: "One class for the whole image", use: "A CNN or a vision transformer classifier", tech: "classify", lessons: ["cnn-architectures", "classification-metrics"] },
  { have: "An image", icon: "◩", need: "A box around every object", use: "An object detector", tech: "detect", lessons: ["object-detection", "choosing-a-detector"] },
  { have: "An image and class names in words", icon: "◩", need: "Boxes for classes you have no labelled images of", use: "A zero-shot detector such as Grounding DINO or YOLO-World", tech: "detect", lessons: ["open-vocabulary-detection"] },
  { have: "Live video", icon: "▶", need: "Boxes in every frame, within milliseconds", use: "A one-stage detector such as YOLO, on edge hardware", tech: "detect", lessons: ["one-stage-detectors", "yolo-family"] },
  { have: "An image", icon: "◩", need: "The exact outline of each object", use: "Segmentation: U-Net, Mask R-CNN, YOLO-seg or SAM", tech: "segment", lessons: ["image-segmentation", "two-stage-detectors"] },
  { have: "Sensor signals or sound", icon: "∿", need: "A warning or a forecast", use: "Features and trees, or a neural network", tech: "deep", lessons: ["data-and-features", "multilayer-networks"] },
  { have: "Text", icon: "¶", need: "Search by meaning, similar items, a topic", use: "Embeddings from a transformer", tech: "transformer", lessons: ["embeddings", "attention"] },
  { have: "Text", icon: "¶", need: "New text: an answer, a summary, code", use: "A large language model", tech: "llm", lessons: ["how-llms-generate", "how-llms-are-trained"] },
];

const steps = ["What you have", "What you need", "What to use", "Where to learn it"];

function Arrow({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`h-4 w-4 shrink-0 text-foreground/30 ${className}`} fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

export function ProblemToModel() {
  return (
    <section id="problem-to-model" aria-labelledby="ptm-title" className="mx-auto max-w-[1600px] scroll-mt-24 px-5 pt-20 sm:px-8">
      <div className="grid items-end gap-4 lg:grid-cols-[minmax(0,1fr)_auto]">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold tracking-wider text-accent-2 uppercase">From problem to model</p>
          <h2 id="ptm-title" className="mt-2 text-3xl font-bold tracking-tight text-balance md:text-4xl">
            Start from your input and your output
          </h2>
          <p className="mt-3 text-lg leading-relaxed text-foreground/70">
            The kind of data you have and the kind of answer you need narrow the choice to one family. Try the simplest one first and keep it as a
            baseline.
          </p>
        </div>
        <ol className="hidden items-center gap-2 text-xs font-semibold text-foreground/60 xl:flex" aria-hidden>
          {steps.map((s, i) => (
            <li key={s} className="flex items-center gap-2">
              {i > 0 && <Arrow />}
              <span className="rounded-full border border-border bg-panel/60 px-3 py-1">
                {i + 1}. {s}
              </span>
            </li>
          ))}
        </ol>
      </div>

      <div className="mt-8 overflow-hidden rounded-2xl border border-border bg-panel/40">
        <div className="hidden grid-cols-[minmax(0,0.8fr)_1.25rem_minmax(0,1.1fr)_1.25rem_minmax(0,1.2fr)_1.25rem_minmax(0,1.2fr)] gap-3 border-b border-border bg-soft px-5 py-2.5 text-[11px] font-semibold tracking-wider text-foreground/55 uppercase lg:grid">
          <span>{steps[0]}</span>
          <span />
          <span>{steps[1]}</span>
          <span />
          <span>{steps[2]}</span>
          <span />
          <span>{steps[3]}</span>
        </div>
        <ul className="divide-y divide-border">
          {rows.map((r) => {
            const t = techById[r.tech];
            const ls = r.lessons.map(lessonLink).filter((l) => l !== undefined);
            return (
              <li
                key={r.need}
                className="grid gap-x-3 gap-y-1.5 px-4 py-3 sm:px-5 lg:grid-cols-[minmax(0,0.8fr)_1.25rem_minmax(0,1.1fr)_1.25rem_minmax(0,1.2fr)_1.25rem_minmax(0,1.2fr)] lg:items-center"
              >
                <p className="flex items-center gap-2.5 text-sm font-semibold">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-inset font-mono text-sm text-foreground/70" aria-hidden>
                    {r.icon}
                  </span>
                  {r.have}
                </p>
                <Arrow className="hidden lg:block" />
                <p className="text-sm text-foreground/80">
                  <span className="font-semibold text-foreground/50 lg:hidden">Need: </span>
                  {r.need}
                </p>
                <Arrow className="hidden lg:block" />
                <p className="flex items-center gap-2 text-sm">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: t.color }} aria-hidden />
                  <span>
                    <span className="font-semibold">{r.use}</span>
                    <span className="text-foreground/55"> · {t.short}</span>
                  </span>
                </p>
                <Arrow className="hidden lg:block" />
                <p className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs">
                  {ls.map((l) => (
                    <Link key={l.href} href={l.href} className="font-medium text-accent-2 hover:underline">
                      Lesson {l.week}: {l.title}
                    </Link>
                  ))}
                </p>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
