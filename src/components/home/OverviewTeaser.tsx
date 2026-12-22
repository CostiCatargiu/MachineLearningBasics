import Link from "next/link";
import { ImageNetChart } from "@/components/overview/ImageNetChart";
import { eventById, imagenetErrors } from "@/components/overview/data";

export function OverviewTeaser() {
  const first = eventById("mcculloch-pitts").year;
  const e0 = imagenetErrors[0];
  const e1 = imagenetErrors[imagenetErrors.length - 1];
  return (
    <section aria-labelledby="overview-teaser" className="mx-auto max-w-[1400px] px-5 pt-14 sm:px-8">
      <div className="grid items-center gap-6 rounded-2xl border border-border bg-gradient-to-br from-accent/10 to-accent-2/5 p-5 sm:p-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-10">
        <div>
          <p className="text-sm font-semibold tracking-wider text-accent-2 uppercase">The big picture</p>
          <h2 id="overview-teaser" className="mt-2 text-2xl font-bold tracking-tight md:text-3xl">
            From a {first} neuron model to today&apos;s LLMs
          </h2>
          <p className="mt-3 text-foreground/70">
            One page with the history, the milestones and the charts. Image recognition errors fell from {e0.error}% in {e0.year} to{" "}
            {e1.error}% in {e1.year}, once deep networks took over.
          </p>
          <Link
            href="/overview"
            className="mt-5 inline-block rounded-xl bg-gradient-to-r from-accent to-accent-2 px-6 py-3 font-semibold text-white shadow-lg shadow-accent/30 hover:brightness-110"
          >
            AI at a glance →
          </Link>
        </div>
        <div className="mx-auto w-full max-w-[520px] min-w-0 rounded-xl border border-border bg-panel/60 p-3">
          <ImageNetChart compact />
          <p className="mt-1 text-center text-xs text-foreground/50">ImageNet top-5 error of the winning entry. Source: ILSVRC results.</p>
        </div>
      </div>
    </section>
  );
}
