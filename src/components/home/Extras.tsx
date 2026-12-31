import Link from "next/link";
import { events } from "@/content/history";
import { glossary } from "@/content/glossary";
import { SectionHeading } from "./SectionHeading";

function TimelineArt() {
  return (
    <svg viewBox="0 0 160 48" className="h-12 w-full" aria-hidden>
      <line x1="6" y1="24" x2="154" y2="24" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2" />
      {[14, 38, 58, 74, 98, 112, 126, 138, 148].map((x, i) => (
        <circle key={x} cx={x} cy="24" r={i % 3 === 0 ? 5 : 3.5} fill={["#7c5cff", "#22d3ee", "#f472b6", "#fbbf24", "#34d399"][i % 5]} />
      ))}
    </svg>
  );
}

function GlossaryArt() {
  return (
    <svg viewBox="0 0 160 48" className="h-12 w-full" aria-hidden>
      {["A", "B", "C", "D", "E", "F", "G"].map((c, i) => (
        <g key={c}>
          <rect x={4 + i * 22} y="8" width="18" height="32" rx="5" fill="currentColor" opacity={i === 2 ? 0.25 : 0.08} />
          <text x={13 + i * 22} y="29" fontSize="12" fontWeight="700" textAnchor="middle" fill="currentColor" opacity={i === 2 ? 1 : 0.5}>
            {c}
          </text>
        </g>
      ))}
    </svg>
  );
}

function PlaygroundArt() {
  return (
    <svg viewBox="0 0 160 48" className="h-12 w-full font-mono" aria-hidden>
      <rect x="2" y="4" width="156" height="40" rx="7" fill="currentColor" opacity="0.08" />
      <text x="12" y="21" fontSize="10" fill="#a78bfa">
        import numpy as np
      </text>
      <text x="12" y="35" fontSize="10" fill="currentColor" opacity="0.7">
        np.random.randn(3)
      </text>
      <rect x="126" y="14" width="24" height="18" rx="4" fill="#7c5cff" />
      <path d="M135 18.5v9l7-4.5z" fill="white" />
    </svg>
  );
}

export function Extras() {
  const items = [
    {
      href: "/history",
      title: "History of AI",
      text: `${events.length} milestones on one interactive timeline, each linked to the lesson that explains it.`,
      cta: "Explore the timeline",
      Art: TimelineArt,
    },
    {
      href: "/glossary",
      title: "Glossary",
      text: `${glossary.length} terms in plain words, each linked to the lesson where it is explained in full.`,
      cta: "Look up a term",
      Art: GlossaryArt,
    },
    {
      href: "/playground",
      title: "Playground",
      text: "Train a model with your camera, repair broken ones, and run algorithms, image labs and a real detector in your browser.",
      cta: "Open the playground",
      Art: PlaygroundArt,
    },
  ];

  return (
    <section className="border-y border-border/60 bg-panel/30" aria-labelledby="extras-title">
      <div className="mx-auto max-w-[1400px] px-5 py-16 sm:px-8">
        <SectionHeading id="extras-title" eyebrow="Beyond the lessons" title="Look things up and experiment" />
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {items.map(({ href, title, text, cta, Art }) => (
            <Link key={href} href={href} className="group flex flex-col rounded-2xl border border-border bg-panel/70 p-5 transition hover:-translate-y-0.5 hover:border-accent/60">
              <div className="text-foreground">
                <Art />
              </div>
              <h3 className="mt-3 text-lg font-semibold">{title}</h3>
              <p className="mt-1 flex-1 text-sm text-foreground/70">{text}</p>
              <span className="mt-4 text-sm font-semibold text-accent-2 group-hover:underline">{cta} →</span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
