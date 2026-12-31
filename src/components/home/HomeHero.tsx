import { STATIC_SITE } from "@/lib/site";
import Link from "next/link";
import { lessons } from "@/content/lessons";
import { HeroAnimation } from "./HeroAnimation";

const sceneLessons = ["the-neuron", "convolutions", "object-detection", "how-llms-generate"];

const trust = ["Free, no sign-up", "Nothing to install", "Python runs in your browser", STATIC_SITE ? "Progress saved in your browser" : "Account optional", "Colab notebook for every lesson"];

function Check() {
  return (
    <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0 text-emerald-400" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
      <path d="M3 8.5l3.2 3L13 4.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function HomeHero() {
  const links = sceneLessons.map((slug) => {
    const l = lessons.find((x) => x.slug === slug);
    return l ? { href: `/lessons/${l.slug}`, label: `Lesson ${l.week}` } : { href: "/lessons", label: "See the lessons" };
  });

  return (
    <section className="relative" aria-labelledby="home-title">
      <div
        className="absolute inset-0 -z-10 bg-[radial-gradient(60rem_30rem_at_75%_10%,var(--glow-1),transparent),radial-gradient(40rem_25rem_at_0%_50%,var(--glow-2),transparent)]"
        aria-hidden
      />
      <div className="mx-auto grid max-w-[1400px] items-center gap-12 px-5 pt-12 pb-14 sm:px-8 lg:grid-cols-[1fr_1.05fr] lg:gap-16 lg:pt-20 lg:pb-20">
        <div className="min-w-0">
          <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-accent/40 bg-accent/10 px-3 py-1 text-xs font-medium text-accent-2">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden /> A free, interactive course
          </p>
          <h1 id="home-title" className="text-4xl leading-[1.05] font-bold tracking-tight sm:text-5xl md:text-6xl xl:text-7xl">
            Understand how machines <span className="gradient-text">learn</span>.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-foreground/75 md:text-xl">
            Start with a single neuron. Build up to networks that recognise images, find objects and write text. Then do it
            yourself with NumPy, scikit-learn, PyTorch, Keras and OpenCV.
          </p>
          <p className="mt-3 max-w-xl text-foreground/60">
            Every idea comes with a picture you can play with and code you can run. School math is enough to begin.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href={`/lessons/${lessons[0].slug}`}
              className="rounded-xl bg-gradient-to-r from-accent to-accent-2 px-7 py-3.5 font-semibold text-white shadow-lg shadow-accent/30 transition hover:brightness-110"
            >
              Start lesson 1 →
            </Link>
            <Link href="#roadmap" className="rounded-xl border border-border bg-panel/60 px-7 py-3.5 font-semibold transition hover:bg-panel">
              See the roadmap
            </Link>
          </div>
          <ul className="mt-8 flex max-w-xl flex-wrap gap-x-5 gap-y-2 text-sm text-foreground/70" aria-label="What you get">
            {trust.map((t) => (
              <li key={t} className="flex items-center gap-1.5">
                <Check />
                {t}
              </li>
            ))}
          </ul>
        </div>
        <div className="min-w-0">
          <HeroAnimation links={links} />
        </div>
      </div>
    </section>
  );
}
