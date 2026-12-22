import Link from "next/link";
import { COLORS, lessonLink } from "./data";

const drivers = [
  {
    title: "Data",
    color: COLORS.amber,
    big: "14 million",
    unit: "labelled images in ImageNet",
    items: ["COCO: over 200,000 labelled images", "80 object categories in COCO"],
    lesson: "data-and-features",
  },
  {
    title: "Compute",
    color: COLORS.cyan,
    big: "2 GPUs",
    unit: "trained AlexNet in 2012",
    items: ["Thousands of multiplications at once", "The same chips now train transformers"],
    lesson: "cnn-architectures",
  },
  {
    title: "Algorithms",
    color: COLORS.pink,
    big: "4 ideas",
    unit: "made deep networks train well",
    items: ["ReLU activation", "Dropout", "ResNet skip connections", "Attention"],
    lesson: "attention",
  },
];

export function Drivers() {
  return (
    <section aria-labelledby="drivers-title" className="flex min-w-0 flex-col rounded-2xl border border-border bg-panel/50 p-4 sm:p-6">
      <h3 id="drivers-title" className="text-lg font-semibold">
        What drove progress
      </h3>
      <p className="mt-1 text-sm text-foreground/65">
        Three things arrived together around 2012. Each needed the other two.{" "}
        <a href="#compute" className="font-medium text-accent-2 hover:underline">
          More on data and compute
        </a>
      </p>
      <ul className="mt-4 grid flex-1 gap-3 md:grid-cols-3 lg:grid-cols-1">
        {drivers.map((d) => {
          const l = lessonLink(d.lesson);
          return (
            <li key={d.title} className="flex flex-col justify-center rounded-xl border border-border bg-inset p-4" style={{ borderLeft: `3px solid ${d.color}` }}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <h4 className="text-sm font-semibold tracking-wider uppercase" style={{ color: d.color }}>
                  {d.title}
                </h4>
                {l && (
                  <Link href={l.href} className="text-xs text-foreground/55 hover:text-accent-2 hover:underline">
                    Lesson {l.week}
                    <span className="sr-only">: {l.title}</span>
                  </Link>
                )}
              </div>
              <p className="mt-1">
                <span className="text-2xl font-bold tracking-tight">{d.big}</span> <span className="text-sm text-foreground/65">{d.unit}</span>
              </p>
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {d.items.map((it) => (
                  <li key={it} className="rounded-full bg-soft px-2.5 py-0.5 text-xs text-foreground/75">
                    {it}
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
