import Link from "next/link";
import { lessons, modules } from "@/content/lessons";
import { moduleIcons } from "./homeData";
import { SectionHeading } from "./SectionHeading";

type Entry = { who: string; text: string; moduleId: string; also?: { moduleId: string; why: string } };

const entries: Entry[] = [
  { who: "New to machine learning", text: "Start at the beginning. School math is enough, and every symbol is explained when it first appears.", moduleId: "foundations" },
  {
    who: "You know Python and some math",
    text: "Skim the foundations if you like, then go straight to neurons, networks and backpropagation.",
    moduleId: "neural-networks",
  },
  {
    who: "You work with images",
    text: "Jump to convolutions and CNNs. If you already know CNNs, go to object detection.",
    moduleId: "vision",
    also: { moduleId: "detection", why: "Already know CNNs?" },
  },
  {
    who: "You want the tools",
    text: "See how NumPy, scikit-learn, PyTorch, Keras and OpenCV do the work you learned by hand.",
    moduleId: "tools",
  },
];

const firstLesson = (moduleId: string) => lessons.find((l) => l.module === moduleId);

export function WhereToStart() {
  return (
    <section className="mx-auto max-w-[1400px] px-5 py-16 sm:px-8 lg:py-20" aria-labelledby="start-title">
      <SectionHeading
        id="start-title"
        eyebrow="Where to start"
        title="Pick the entry point that fits you"
        text="The lessons are in order, but you can join where your knowledge ends. Each lesson links back to what it builds on."
      />
      <div className="mt-10 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {entries.map((e) => {
          const mi = modules.findIndex((m) => m.id === e.moduleId);
          const m = modules[mi];
          const l = firstLesson(e.moduleId);
          if (!m || !l) return null;
          const alt = e.also && modules.find((x) => x.id === e.also?.moduleId);
          const altLesson = e.also && firstLesson(e.also.moduleId);
          return (
            <div key={e.who} className="flex flex-col overflow-hidden rounded-2xl border border-border bg-panel/60">
              <div className="h-1" style={{ background: m.color }} />
              <div className="flex flex-1 flex-col p-6">
                <h3 className="text-lg font-bold">{e.who}</h3>
                <p className="mt-2 text-foreground/70">{e.text}</p>
                <div className="mt-auto pt-5">
                  <p className="text-xs font-semibold tracking-wider text-foreground/50 uppercase">Start here</p>
                  <Link
                    href={`/lessons/${l.slug}`}
                    className="group mt-2 flex items-center gap-3 rounded-xl border border-border bg-background/40 p-3 transition hover:bg-soft"
                    style={{ borderColor: `${m.color}66` }}
                  >
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg text-xl" style={{ background: `${m.color}26` }} aria-hidden>
                      {moduleIcons[m.id]}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-xs font-semibold" style={{ color: m.color }}>
                        Module {mi + 1} · Lesson {l.week}
                      </span>
                      <span className="block font-semibold leading-snug group-hover:text-accent-2">{l.title}</span>
                    </span>
                    <span className="ml-auto text-foreground/40 group-hover:text-accent-2" aria-hidden>
                      →
                    </span>
                  </Link>
                  {alt && altLesson && (
                    <p className="mt-2 text-sm text-foreground/60">
                      {e.also?.why}{" "}
                      <Link href={`/lessons/${altLesson.slug}`} className="font-medium text-accent-2 hover:underline">
                        Lesson {altLesson.week}, {alt.title.toLowerCase()}
                      </Link>
                    </p>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
