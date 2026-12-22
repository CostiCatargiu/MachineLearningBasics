import { CourseRoadmap } from "@/components/home/CourseRoadmap";
import { DemoSection } from "@/components/home/DemoSection";
import { Extras } from "@/components/home/Extras";
import { FinalCta } from "@/components/home/FinalCta";
import { HomeFaq } from "@/components/home/HomeFaq";
import { HomeHero } from "@/components/home/HomeHero";
import { LessonAnatomy } from "@/components/home/LessonAnatomy";
import { OverviewTeaser } from "@/components/home/OverviewTeaser";
import { StatsBand } from "@/components/home/StatsBand";
import { WhereToStart } from "@/components/home/WhereToStart";

export default function Home() {
  return (
    <div className="overflow-x-clip">
      <HomeHero />
      <StatsBand />
      <OverviewTeaser />
      <CourseRoadmap />
      <LessonAnatomy />
      <DemoSection />
      <WhereToStart />
      <Extras />
      <HomeFaq />
      <FinalCta />
    </div>
  );
}
