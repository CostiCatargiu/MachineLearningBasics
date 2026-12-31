export type DemoExample = {
  /** 2 to 5 words on the chip. */
  label: string;
  /** What the example does to the controls; see runSteps.ts for the verbs. */
  steps: string[];
  /** What to look for in the result, checked against the demo. */
  look: string;
};

export type DemoGuideData = {
  /** What the demo is for: the question it answers. */
  use: string;
  /** How to start, in one or two sentences. */
  start: string;
  examples: DemoExample[];
};
