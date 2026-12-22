import { lessons } from "@/content/lessons";
import { courseTotals } from "./homeStats";

export function StatsBand() {
  const t = courseTotals();
  const minutes = lessons.map((l) => l.minutes);
  const stats = [
    { value: t.lessons, label: "lessons", sub: "from first neuron to LLMs" },
    { value: t.demos, label: "interactive demos", sub: "drag, slide and step through" },
    { value: t.exercises, label: "coding exercises", sub: "checked by hidden tests" },
    { value: `${Math.round(t.minutes / 60)} h`, label: "of material", sub: `${Math.min(...minutes)} to ${Math.max(...minutes)} minutes a lesson` },
    { value: t.notebooks, label: "Colab notebooks", sub: "run them on a free GPU" },
  ];
  return (
    <section aria-label="The course in numbers" className="border-y border-border/60 bg-panel/40">
      <dl className="mx-auto grid max-w-[1400px] grid-cols-2 gap-px px-5 sm:px-8 md:grid-cols-5">
        {stats.map((s, i) => (
          <div key={s.label} className={`flex flex-col py-6 md:px-6 ${i > 0 ? "md:border-l md:border-border/60" : ""} ${i === stats.length - 1 ? "col-span-2 md:col-span-1" : ""}`}>
            <dt className="order-2 text-sm font-semibold">{s.label}</dt>
            <dd className="order-1 text-3xl font-bold tracking-tight md:text-4xl">
              <span className="gradient-text">{s.value}</span>
            </dd>
            <dd className="order-3 text-xs text-foreground/55">{s.sub}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
