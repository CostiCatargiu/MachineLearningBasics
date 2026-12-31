import type { Metadata } from "next";
import { ApplicationsExplorer } from "@/components/applications/ApplicationsExplorer";
import { ApplicationsHero } from "@/components/applications/ApplicationsHero";
import { useCases } from "@/components/applications/data";
import { PageGuide } from "@/components/guide/PageGuide";
import { PAGE_GUIDES } from "@/content/pageGuides";
import { HardParts } from "@/components/applications/HardParts";
import { ProblemToModel } from "@/components/applications/ProblemToModel";
import { UseCaseCard } from "@/components/applications/UseCaseCard";

export const metadata: Metadata = {
  title: "AI in the real world",
  description:
    "Where computer vision, deep learning, transformers and language models are used today: use cases in eleven industries, what goes in and comes out, the main challenge, and the lessons that explain them.",
};

export default function ApplicationsPage() {
  const cards = Object.fromEntries(useCases.map((u) => [u.id, <UseCaseCard key={u.id} u={u} />]));
  return (
    <div className="overflow-x-clip pb-20">
      <ApplicationsHero />
      <div className="mx-auto max-w-[1600px] px-5 pt-6 sm:px-8">
        <PageGuide id="applications" {...PAGE_GUIDES.applications} className="" />
      </div>
      <ApplicationsExplorer cards={cards} />
      <ProblemToModel />
      <HardParts />
    </div>
  );
}
