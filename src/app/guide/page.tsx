import type { Metadata } from "next";
import Link from "next/link";
import { LABS } from "@/components/playground/labs";
import { LAB_GUIDES } from "@/components/playground/labGuides";
import { PAGE_GUIDES } from "@/content/pageGuides";

export const metadata: Metadata = {
  title: "How to use this site",
  description: "Which page to open for what, how to start on each one, and examples to try first.",
};

const goals: { want: string; go: string; href: string; first: string }[] = [
  { want: "I am new and want to learn from zero", go: "Lesson 1", href: "/lessons/what-is-ml", first: "Read to the first animation and go through it step by step." },
  { want: "I have one goal, such as object detection", go: "Learning paths", href: "/paths", first: "Pick a path. It leaves out what you do not need." },
  { want: "I have ten minutes and want the big picture", go: "AI at a glance", href: "/overview", first: "Scroll once from top to bottom." },
  { want: "I have to explain NMS, softmax or backpropagation", go: "Procedures", href: "/playground?tab=proc", first: "Pick a card, watch it once, then switch to Predict." },
  { want: "I want to try something on my own photo", go: "Image lab or Live detector", href: "/playground?tab=images", first: "Upload a photo. It stays in your browser." },
  { want: "I want to train a model on my own objects", go: "Train your own", href: "/playground?tab=teach", first: "Record about 12 pictures of each object with your camera, then press Train the model." },
  { want: "My model does badly and I do not know why", go: "Fix the model", href: "/playground?tab=fix", first: "Solve the first case: The perfect student." },
  { want: "I do not know a word", go: "Glossary", href: "/glossary", first: "Or press Ctrl K on any page and type it." },
  { want: "I am looking for a project idea", go: "AI in the real world", href: "/applications", first: "Find your industry in the map." },
  { want: "I want to check what I know", go: "Module tests", href: "/lessons/module/foundations/test", first: "Answer all, then open the links to what you missed." },
];

const controls: { icon: string; name: string; text: string }[] = [
  { icon: "🎛️", name: "Demos", text: "Press an example under the title: it moves the controls for you, marks the ones it touched and says what to look at. Then move them yourself." },
  { icon: "🎬", name: "Animations", text: "They play by themselves. Pause one and go step by step with the arrows. The sentence under the picture says what just happened." },
  { icon: "🔍", name: "Enlarge", text: "Opens a picture over the whole screen. Escape closes it." },
  { icon: "🐍", name: "Code", text: "Press Run. The first time takes a few seconds, because Python is downloaded into your browser. Change a number and run again." },
  { icon: "✅", name: "Exercises", text: "Write your code in the box and press Run & check. There are hints first, and the solution if you need it." },
  { icon: "🧭", name: "Procedures", text: "Next and Back, or the arrow keys, move one step. Predict asks you before the key steps." },
  { icon: "🖥️", name: "Present", text: "Turns a lesson into slides, for a class or a talk." },
  { icon: "⌨️", name: "Ctrl K", text: "Searches every lesson and term. The Playground has its own search for tools and examples." },
];

const h2 = "text-2xl font-bold tracking-tight";

/** The map of the site: from what you want to do to the page for it, and every guide in one place. */
export default function GuidePage() {
  return (
    <div className="mx-auto max-w-[1400px] px-5 py-14 sm:px-8">
      <p className="text-sm font-semibold tracking-wider text-accent-2 uppercase">Guide</p>
      <h1 className="mt-2 text-4xl font-bold tracking-tight md:text-5xl">How to use this site</h1>
      <p className="mt-3 max-w-3xl text-lg text-foreground/70">Start from what you want to do. Every page also has its own short guide at the top, with examples to press.</p>

      <h2 className={`mt-10 ${h2}`}>What do you want to do?</h2>
      <ul className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {goals.map((g) => (
          <li key={g.want} className="min-w-0">
            <Link href={g.href} className="flex h-full flex-col rounded-2xl border border-border bg-panel/70 p-4 transition hover:-translate-y-0.5 hover:border-accent/60 hover:shadow-lg">
              <span className="text-base leading-snug font-semibold">{g.want}</span>
              <span className="mt-1.5 text-sm font-semibold text-accent-2">{g.go} →</span>
              <span className="mt-1 text-sm text-foreground/70">{g.first}</span>
            </Link>
          </li>
        ))}
      </ul>

      <h2 className={`mt-12 ${h2}`}>The pages</h2>
      <ul className="mt-4 grid gap-3 lg:grid-cols-2">
        {Object.entries(PAGE_GUIDES).map(([id, p]) => (
          <li key={id} className="min-w-0 rounded-2xl border border-border bg-panel/60 p-4">
            <h3 className="text-lg font-semibold">
              <Link href={p.href} className="hover:text-accent-2">
                <span aria-hidden>{p.icon}</span> {p.title}
              </Link>
            </h3>
            <p className="mt-1 text-sm text-foreground/85">{p.use}</p>
            <p className="mt-1.5 text-sm text-foreground/70">
              <b className="text-foreground/90">Start:</b> {p.steps[0]}
            </p>
            <p className="mt-1 text-sm text-foreground/70">
              <b className="text-foreground/90">Look for:</b> {p.look}
            </p>
            {p.examples.some((e) => "href" in e) && (
              <p className="mt-2.5 flex flex-wrap gap-1.5">
                {p.examples.map((e) =>
                  "href" in e ? (
                    <Link key={e.label} href={e.href} title={e.see} className="rounded-full border border-accent/40 px-2.5 py-0.5 text-sm font-medium hover:border-accent hover:bg-accent/10">
                      {e.label}
                    </Link>
                  ) : null,
                )}
              </p>
            )}
          </li>
        ))}
      </ul>

      <h2 className={`mt-12 ${h2}`}>The Playground labs</h2>
      <p className="mt-1 text-foreground/70">Tools to try things out, without the lesson around them.</p>
      <ul className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {LABS.map((l) => (
          <li key={l.id} className="min-w-0">
            <Link href={`/playground?tab=${l.id}`} className="flex h-full flex-col rounded-2xl border border-border bg-panel/60 p-4 transition hover:-translate-y-0.5 hover:border-accent/60 hover:shadow-lg">
              <span className="text-lg font-semibold">
                <span aria-hidden>{l.icon}</span> {l.name}
              </span>
              <span className="mt-1 text-sm text-foreground/85">{LAB_GUIDES[l.id].use}</span>
              <span className="mt-1.5 text-sm text-foreground/70">
                <b className="text-foreground/90">First:</b> {l.example}
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <h2 className={`mt-12 ${h2}`}>Buttons you will meet everywhere</h2>
      <dl className="mt-4 grid gap-x-8 gap-y-4 md:grid-cols-2">
        {controls.map((c) => (
          <div key={c.name} className="flex gap-3">
            <span aria-hidden className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-soft-strong text-xl">
              {c.icon}
            </span>
            <div className="min-w-0">
              <dt className="font-semibold">{c.name}</dt>
              <dd className="text-sm text-foreground/75">{c.text}</dd>
            </div>
          </div>
        ))}
      </dl>
    </div>
  );
}
