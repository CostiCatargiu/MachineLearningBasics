import Link from "next/link";
import type { ReactNode } from "react";
import { lessons } from "@/content/lessons";
import { courseTotals } from "./homeStats";
import { SectionHeading } from "./SectionHeading";

function Marker({ n }: { n: number }) {
  return (
    <span className="absolute -top-3 -left-3 z-10 grid h-7 w-7 place-items-center rounded-full bg-gradient-to-br from-accent to-accent-2 text-xs font-bold text-white shadow-lg ring-4 ring-background" aria-hidden>
      {n}
    </span>
  );
}

function Block({ n, label, children, className = "" }: { n: number; label: string; children: ReactNode; className?: string }) {
  return (
    <div className={`relative rounded-xl border border-border bg-background/50 p-3.5 ${className}`}>
      <Marker n={n} />
      <p className="mb-2 text-[10px] font-bold tracking-wider text-foreground/45 uppercase">{label}</p>
      {children}
    </div>
  );
}

const Line = ({ w }: { w: string }) => <span className="block h-2 rounded-full bg-foreground/12" style={{ width: w }} />;

function LessonMock({ lessonNo, title }: { lessonNo: number; title: string }) {
  return (
    <div className="overflow-visible rounded-2xl border border-border bg-panel/80 shadow-2xl shadow-accent/10" aria-hidden>
      <div className="flex items-center gap-3 border-b border-border px-4 py-3">
        <span className="flex gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-foreground/15" />
          <span className="h-2.5 w-2.5 rounded-full bg-foreground/15" />
          <span className="h-2.5 w-2.5 rounded-full bg-foreground/15" />
        </span>
        <span className="min-w-0 truncate text-sm font-semibold">
          <span className="text-foreground/50">Lesson {lessonNo} · </span>
          {title}
        </span>
        <span className="relative ml-auto shrink-0">
          <Marker n={6} />
          <span className="flex items-center gap-1.5 rounded-lg border border-border bg-background/60 px-2.5 py-1 text-xs font-semibold">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
            Open in Colab
          </span>
        </span>
      </div>
      <div className="grid gap-5 p-5 sm:grid-cols-2">
        <Block n={1} label="Explanation and diagram">
          <div className="space-y-1.5">
            <Line w="92%" />
            <Line w="78%" />
            <Line w="85%" />
          </div>
          <svg viewBox="0 0 200 92" className="mt-3 w-full text-foreground">
            <path d="M14 10 Q100 150 186 10" fill="none" stroke="currentColor" strokeOpacity="0.35" strokeWidth="2" />
            <line x1="22" y1="50" x2="98" y2="88" stroke="#22d3ee" strokeWidth="1.5" strokeDasharray="4 3" />
            <circle cx="44" cy="44" r="5" fill="#7c5cff" />
            <circle cx="72" cy="66" r="5" fill="#7c5cff" opacity="0.6" />
            <circle cx="94" cy="78" r="5" fill="#7c5cff" opacity="0.35" />
            <text x="120" y="86" fontSize="10" fill="currentColor" opacity="0.6">
              w ← w − η·∂L/∂w
            </text>
          </svg>
        </Block>

        <Block n={2} label="Interactive demo">
          <svg viewBox="0 0 200 92" className="w-full text-foreground">
            {[
              [20, 70],
              [42, 60],
              [60, 62],
              [84, 48],
              [104, 44],
              [126, 36],
              [150, 26],
              [172, 20],
            ].map(([x, y]) => (
              <circle key={x} cx={x} cy={y} r="4" fill="#22d3ee" />
            ))}
            <line x1="10" y1="76" x2="190" y2="14" stroke="#f472b6" strokeWidth="2.5" />
          </svg>
          <div className="mt-2 flex items-center gap-2 text-[11px] text-foreground/60">
            <span className="shrink-0">learning rate</span>
            <span className="relative h-1.5 flex-1 rounded-full bg-foreground/15">
              <span className="absolute inset-y-0 left-0 w-2/5 rounded-full bg-accent" />
              <span className="absolute top-1/2 left-2/5 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-accent bg-panel" />
            </span>
            <span className="font-mono">0.1</span>
          </div>
        </Block>

        <Block n={3} label="Runnable Python">
          <pre className="overflow-hidden rounded-lg bg-inset p-2.5 font-mono text-[11px] leading-relaxed">
            <span className="text-violet-300">for</span> step <span className="text-violet-300">in</span> range(100):{"\n"}
            {"    "}w -= lr * grad(w){"\n"}
            print(<span className="text-emerald-300">&quot;w =&quot;</span>, round(w, 3))
          </pre>
          <div className="mt-2 flex items-center gap-2 text-[11px]">
            <span className="rounded-md bg-accent px-2 py-0.5 font-semibold text-white">▶ Run</span>
            <span className="font-mono text-foreground/60">w = 2.004</span>
          </div>
        </Block>

        <Block n={4} label="Graded exercise">
          <pre className="overflow-hidden rounded-lg bg-inset p-2.5 font-mono text-[11px] leading-relaxed">
            <span className="text-violet-300">def</span> <span className="text-sky-300">step</span>(w, lr):{"\n"}
            {"    "}
            <span className="text-violet-300">return</span> w - lr * grad(w)
          </pre>
          <ul className="mt-2 space-y-1 text-[11px]">
            <li className="flex items-center gap-1.5 text-emerald-300">✓ moves downhill</li>
            <li className="flex items-center gap-1.5 text-emerald-300">✓ stops at the minimum</li>
            <li className="flex items-center gap-1.5 font-semibold text-emerald-300">3 of 3 tests passed</li>
          </ul>
        </Block>

        <Block n={5} label="Quiz" className="sm:col-span-2">
          <p className="text-sm font-medium">What happens if the learning rate is too large?</p>
          <div className="mt-2 grid gap-1.5 text-xs sm:grid-cols-3">
            <span className="rounded-lg border border-border px-2.5 py-1.5 text-foreground/60">It learns faster, always</span>
            <span className="rounded-lg border border-emerald-400/60 bg-emerald-400/10 px-2.5 py-1.5 font-medium text-emerald-300">✓ The steps overshoot</span>
            <span className="rounded-lg border border-border px-2.5 py-1.5 text-foreground/60">Nothing changes</span>
          </div>
        </Block>
      </div>
    </div>
  );
}

export function LessonAnatomy() {
  const t = courseTotals();
  const sample = lessons.find((l) => l.slug === "gradient-descent") ?? lessons[0];
  const minutes = lessons.map((l) => l.minutes);
  const parts = [
    { title: "Explanation and diagrams", text: "Plain words first, then the math, with a picture for each idea.", count: `${t.diagrams} diagrams` },
    { title: "Interactive demo", text: "Drag points, move sliders and press play to see the idea change.", count: `${t.demos} demos` },
    { title: "Runnable Python", text: "Edit the code and run it in the page. Nothing to install.", count: `${t.code} code cells` },
    { title: "Graded exercise", text: "Write the function yourself. Hidden tests tell you what works.", count: `${t.exercises} exercises` },
    { title: "Quiz", text: "A few short questions check that the idea stuck.", count: `${t.quizzes} quizzes` },
    { title: "Open in Colab", text: "Take the lesson's notebook to Google Colab and run it on a free GPU.", count: `${t.notebooks} notebooks` },
  ];

  return (
    <section className="mx-auto max-w-[1400px] px-5 py-16 sm:px-8 lg:py-20" aria-labelledby="anatomy-title">
      <SectionHeading
        id="anatomy-title"
        eyebrow="Inside a lesson"
        title="Every lesson has the same six parts"
        text={`Read it, see it, try it, code it, check it. A lesson takes ${Math.min(...minutes)} to ${Math.max(...minutes)} minutes, and your progress is saved as you go.`}
      />
      <div className="mt-12 grid items-center gap-12 lg:grid-cols-[1.25fr_1fr] lg:gap-14">
        <LessonMock lessonNo={sample.week} title={sample.title} />
        <div>
          <ol className="space-y-2">
            {parts.map((p, i) => (
              <li key={p.title} className="flex gap-4 rounded-xl p-3 transition hover:bg-soft">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-accent to-accent-2 text-sm font-bold text-white">{i + 1}</span>
                <span className="min-w-0">
                  <span className="flex flex-wrap items-baseline gap-x-2">
                    <span className="font-semibold">{p.title}</span>
                    <span className="text-xs text-foreground/50">{p.count} in the course</span>
                  </span>
                  <span className="block text-foreground/70">{p.text}</span>
                </span>
              </li>
            ))}
          </ol>
          <Link href={`/lessons/${sample.slug}`} className="mt-5 ml-3 inline-block font-semibold text-accent-2 hover:underline">
            See it for real in lesson {sample.week}, {sample.title.toLowerCase()} →
          </Link>
        </div>
      </div>
    </section>
  );
}
