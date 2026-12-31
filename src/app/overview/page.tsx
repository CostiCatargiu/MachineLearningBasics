import type { Metadata } from "next";
import { ApplicationsTeaser } from "@/components/applications/ApplicationsTeaser";
import { CompareModels } from "@/components/overview/CompareModels";
import { DataCompute } from "@/components/overview/DataCompute";
import { GoDeeper } from "@/components/overview/GoDeeper";
import { HowItFits } from "@/components/overview/HowItFits";
import { HowItStarted } from "@/components/overview/HowItStarted";
import { InNumbers } from "@/components/overview/InNumbers";
import { LearningModes } from "@/components/overview/LearningModes";
import { OverviewHero } from "@/components/overview/OverviewHero";
import { PageGuide } from "@/components/guide/PageGuide";
import { PAGE_GUIDES } from "@/content/pageGuides";
import { READING_MINUTES, sections } from "@/components/overview/dataTop";
import { SectionNav } from "@/components/overview/SectionNav";
import { Threads } from "@/components/overview/Threads";
import { UsedToday } from "@/components/overview/UsedToday";

export const metadata: Metadata = {
  title: "AI at a glance",
  description:
    "A five-minute overview of AI: how it started, the milestones in machine learning, computer vision, CNNs, transformers and LLMs, and the models and tools used today.",
};

export default function OverviewPage() {
  return (
    <div className="overflow-x-clip pb-20">
      <OverviewHero />
      <div className="mx-auto max-w-[1600px] px-5 pt-6 sm:px-8">
        <PageGuide id="overview" {...PAGE_GUIDES.overview} className="" />
      </div>
      <SectionNav sections={sections} minutes={READING_MINUTES} />
      <HowItStarted />
      <LearningModes />
      <Threads />
      <InNumbers />
      <DataCompute />
      <CompareModels />
      <UsedToday />
      <HowItFits />
      <ApplicationsTeaser />
      <GoDeeper />
    </div>
  );
}
