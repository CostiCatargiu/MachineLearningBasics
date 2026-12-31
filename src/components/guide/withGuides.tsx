import type { ComponentType } from "react";
import { DEMO_GUIDES } from "@/content/demoGuides";
import { DemoGuideProvider } from "./DemoGuide";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyComponent = ComponentType<any>;

/** Gives every demo its guide. Runs on the server, so a lesson page carries only the guides of its own demos. */
export function withGuides<T extends Record<string, AnyComponent>>(demos: T): T {
  const out: Record<string, AnyComponent> = {};
  for (const [id, Demo] of Object.entries(demos)) {
    const guide = DEMO_GUIDES[id];
    const Guided = (props: Record<string, unknown>) =>
      guide ? (
        <DemoGuideProvider guide={guide}>
          <Demo {...props} />
        </DemoGuideProvider>
      ) : (
        <Demo {...props} />
      );
    Guided.displayName = `Guided(${id})`;
    out[id] = Guided;
  }
  return out as T;
}
