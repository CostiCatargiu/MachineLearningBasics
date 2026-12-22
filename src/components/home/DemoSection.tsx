import { DemoGallery } from "./DemoGallery";
import { courseTotals } from "./homeStats";
import { SectionHeading } from "./SectionHeading";

export function DemoSection() {
  const { demos } = courseTotals();
  return (
    <section className="border-y border-border/60 bg-panel/30" aria-labelledby="demos-title">
      <div className="mx-auto max-w-[1400px] px-5 py-16 sm:px-8 lg:py-20">
        <SectionHeading
          id="demos-title"
          eyebrow="Interactive demos"
          title="Change the inputs and watch what happens"
          text={`The course has ${demos} demos like these. Each one opens inside its lesson, next to the explanation.`}
        />
        <div className="mt-10">
          <DemoGallery />
        </div>
      </div>
    </section>
  );
}
