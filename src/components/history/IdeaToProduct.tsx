import Link from "next/link";
import { eras } from "@/content/history";

type Step = { era: string; idea: string; today: string; links: { label: string; href: string }[] };

const steps: Step[] = [
  {
    era: "birth",
    idea: "The perceptron adjusts its weights from mistakes.",
    today: "Every trained model, from a fraud score to a chatbot, still learns this way.",
    links: [{ label: "All applications", href: "/applications" }],
  },
  {
    era: "winters",
    idea: "Backpropagation trains hidden layers, and a CNN reads zip codes.",
    today: "Reading text in images: license plates, forms and invoices.",
    links: [
      { label: "Plates", href: "/applications#uc-license-plates" },
      { label: "Documents", href: "/applications#uc-document-reading" },
    ],
  },
  {
    era: "ml",
    idea: "Learning from data replaces rules, with SVMs on handcrafted features.",
    today: "Classic models on tables score card payments, loans and patient risk.",
    links: [
      { label: "Fraud", href: "/applications#uc-fraud-scoring" },
      { label: "Credit", href: "/applications#uc-credit-risk" },
    ],
  },
  {
    era: "deep",
    idea: "AlexNet, ResNet and YOLO make vision learned and fast.",
    today: "Cameras inspect parts, spot pedestrians and spray only the weeds.",
    links: [
      { label: "Defects", href: "/applications#uc-defect-inspection" },
      { label: "Lanes", href: "/applications#uc-lane-pedestrian" },
      { label: "Weeds", href: "/applications#uc-crop-weed" },
    ],
  },
  {
    era: "llm",
    idea: "Transformers, ChatGPT and AlphaFold.",
    today: "Support and code assistants, translation, and protein structures.",
    links: [
      { label: "Support", href: "/applications#uc-support-assistant" },
      { label: "Code", href: "/applications#uc-code-assistant" },
      { label: "Proteins", href: "/applications#uc-protein-structure" },
    ],
  },
];

export function IdeaToProduct() {
  return (
    <section aria-labelledby="idea-to-product" className="mt-20">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-sm font-semibold tracking-wider text-accent-2 uppercase">From idea to product</p>
          <h2 id="idea-to-product" className="mt-1 text-2xl font-bold tracking-tight md:text-3xl">
            Where each era&apos;s ideas work today
          </h2>
        </div>
        <Link href="/applications" className="text-sm font-semibold text-accent-2 hover:underline">
          AI in the real world →
        </Link>
      </div>
      <ol className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {steps.map((s) => {
          const era = eras.find((e) => e.id === s.era);
          if (!era) return null;
          return (
            <li key={s.era} className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-panel/60">
              <div className="h-1" style={{ background: era.color }} aria-hidden />
              <div className="flex flex-1 flex-col p-4">
                <p className="text-xs font-semibold text-foreground/50">
                  {era.shortTitle ?? era.title} · {era.years}
                </p>
                <p className="mt-1 text-sm leading-snug font-medium">{s.idea}</p>
                <p className="my-2 flex items-center gap-2 text-[11px] font-semibold tracking-wider text-foreground/40 uppercase" aria-hidden>
                  <span className="h-px flex-1 bg-border" />
                  today
                  <span className="h-px flex-1 bg-border" />
                </p>
                <p className="text-sm leading-snug text-foreground/75">{s.today}</p>
                <p className="mt-auto flex flex-wrap gap-1.5 pt-3">
                  {s.links.map((l) => (
                    <Link key={l.href} href={l.href} className="rounded-full border border-border bg-inset px-2.5 py-0.5 text-xs font-medium text-accent-2 hover:border-accent/60">
                      {l.label}
                    </Link>
                  ))}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
