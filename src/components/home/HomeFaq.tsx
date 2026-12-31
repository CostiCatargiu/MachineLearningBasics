import { STATIC_SITE } from "@/lib/site";
import { lessons } from "@/content/lessons";
import { SectionHeading } from "./SectionHeading";

export function HomeFaq() {
  const minutes = lessons.map((l) => l.minutes);
  const total = Math.round(minutes.reduce((a, b) => a + b, 0) / 60);
  const faq = [
    { q: "Is it free?", a: "Yes. Every lesson, demo and exercise is free. You don't need an account." },
    { q: "Do I need to install anything?", a: "No. Python runs in your browser. The first run downloads it once, which takes a few seconds." },
    { q: "How much math do I need?", a: "School algebra is enough. Derivatives and matrices are explained with examples when they first appear." },
    {
      q: "How long does it take?",
      a: `A lesson takes ${Math.min(...minutes)} to ${Math.max(...minutes)} minutes, about ${total} hours for the whole course. Go at your own pace.`,
    },
    STATIC_SITE
      ? { q: "Where is my progress saved?", a: "In this browser, on this device. Nothing is sent anywhere. If you clear the data of this site, it is gone." }
      : { q: "Why create an account?", a: "To keep your progress, quiz answers and exercise scores on every device. It is optional." },
    {
      q: "Can I use it to teach?",
      a: STATIC_SITE
        ? "Yes. Present mode turns any lesson into slides, and every demo runs in the browser of your students."
        : "Yes. Present mode turns any lesson into slides, and a dashboard shows the progress of learners who sign in.",
    },
  ];

  return (
    <section className="mx-auto grid max-w-[1400px] gap-10 px-5 py-16 sm:px-8 lg:grid-cols-[1fr_2fr] lg:py-20" aria-labelledby="faq-title">
      <SectionHeading id="faq-title" eyebrow="Questions" title="Before you start" text="Short answers to the questions people ask most." />
      <div className="home-faq grid content-start gap-3 md:grid-cols-2">
        {faq.map((f) => (
          <details key={f.q} className="group rounded-2xl border border-border bg-panel/60 transition open:border-accent/50 open:bg-panel">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-2xl p-5 font-semibold hover:bg-soft">
              {f.q}
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-soft-strong text-foreground/60 transition group-open:rotate-45" aria-hidden>
                +
              </span>
            </summary>
            <p className="-mt-2 px-5 pb-5 text-foreground/70">{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
