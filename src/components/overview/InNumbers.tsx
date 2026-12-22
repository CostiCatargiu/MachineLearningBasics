import { SectionHeading } from "@/components/home/SectionHeading";
import { DetectorChart } from "./DetectorChart";
import { Drivers } from "./Drivers";
import { ImageNetChart } from "./ImageNetChart";
import { ModelSizeChart } from "./ModelSizeChart";

export function InNumbers() {
  return (
    <section id="numbers" aria-labelledby="in-numbers" className="mx-auto max-w-[1600px] scroll-mt-24 px-5 pt-20 sm:px-8">
      <SectionHeading
        eyebrow="Progress in numbers"
        id="in-numbers"
        title="Better results, bigger models"
        text="Three charts tell most of the story. Deep networks made image recognition far more accurate. Detectors learned to find every object. And the largest published models are millions of times bigger than the first CNNs."
      />
      <div className="mt-8 grid gap-5 lg:grid-cols-2">
        <ImageNetChart />
        <DetectorChart />
      </div>
      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <ModelSizeChart />
        <Drivers />
      </div>
    </section>
  );
}
