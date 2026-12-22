import type { Metadata } from "next";
import { ApplicationsExplorer } from "@/components/applications/ApplicationsExplorer";
import { ApplicationsHero } from "@/components/applications/ApplicationsHero";
import { useCases } from "@/components/applications/data";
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
      <ApplicationsExplorer cards={cards} />
      <ProblemToModel />
      <HardParts />
    </div>
  );
}
