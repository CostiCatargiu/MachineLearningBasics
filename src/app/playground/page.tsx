import type { Metadata } from "next";
import { PlaygroundTabs } from "./PlaygroundTabs";

export const metadata: Metadata = { title: "Playground" };

export default function PlaygroundPage() {
  return (
    <div className="pg-compact mx-auto max-w-[1400px] px-4 pt-3 pb-12 sm:px-7">
      <PlaygroundTabs />
    </div>
  );
}
