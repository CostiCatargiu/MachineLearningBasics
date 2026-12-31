// The "How to use this page" guide of every page: what it is for, how to start, what to look for, and examples to open.
// Plain data. The /guide page lists all of them.

export type PageExample = {
  label: string;
  /** What you will see there. */
  see: string;
} & (
  | { href: string }
  /** Moves the page's own controls (see runSteps.ts), then scrolls to an element. */
  | { steps: string[]; goto: string }
);

export type PageGuideData = {
  title: string;
  icon: string;
  href: string;
  /** What the page is for. */
  use: string;
  steps: [string, string, string];
  /** What to look for while you read. */
  look: string;
  examples: PageExample[];
};

/** A guide that is shown on many pages (every lesson, every test), so it can be hidden on all of them at once. */
export type GuideId = "course" | "lesson" | "test" | "paths" | "overview" | "applications" | "history" | "glossary";

export const PAGE_GUIDES: Record<Exclude<GuideId, "lesson">, PageGuideData> = {
  course: {
    title: "Course",
    icon: "🎓",
    href: "/lessons",
    use: "The whole course in order: 9 modules, from the first line through points to the inside of a YOLO.",
    steps: ["New to this? Open lesson 1 and go on in order.", "In a hurry? Read the module summaries and start where it gets new for you.", "Finish a module with its test. It tells you which lesson to read again."],
    look: "The small labels under a lesson show what is inside: demos, code to run, exercises. The green tick appears when you mark it as complete.",
    examples: [
      { label: "Start from zero", see: "Lesson 1: what learning from data means, with an animation of the whole loop.", href: "/lessons/what-is-ml" },
      { label: "I already know the basics", see: "Lesson 12: how a computer looks at an image, with a kernel you can edit.", href: "/lessons/convolutions" },
      { label: "Only the chatbots, please", see: "Lesson 28: a tiny model writes text one word at a time.", href: "/lessons/how-llms-generate" },
      { label: "Test what I know", see: "12 questions on the first module, with links to what you missed.", href: "/lessons/module/foundations/test" },
    ],
  },
  test: {
    title: "Module tests",
    icon: "✅",
    href: "/lessons/module/foundations/test",
    use: "Find out what you remember from a module, and which lessons to open again.",
    steps: ["Answer every question. Nothing is revealed until the end.", "Press the button at the bottom to see your score.", "Open the link under each wrong answer, read that part, and try again."],
    look: "You pass with 70 %. The list of missed lessons is worth more than the score: it is your reading plan.",
    examples: [],
  },
  paths: {
    title: "Learning paths",
    icon: "🧭",
    href: "/paths",
    use: "A shorter route through the course for one goal, without the lessons you do not need.",
    steps: ["Pick the goal closest to yours.", "Press See the steps: every lesson says why it is on the path.", "Come back here any time. The bar shows how far you are."],
    look: "“What it skips” on a path's page tells you what you leave out, and why that is safe.",
    examples: [
      { label: "Find objects in video", see: "16 lessons, from the learning loop to small objects, with missions in between.", href: "/paths/detect-objects" },
      { label: "Understand how LLMs work", see: "The lessons from a single neuron to a chatbot, nothing else.", href: "/paths/understand-llms" },
    ],
  },
  overview: {
    title: "AI at a glance",
    icon: "🗺️",
    href: "/overview",
    use: "The big picture in 8 minutes: how the pieces of AI came about and how they fit together. No formulas.",
    steps: ["Read from top to bottom once, without stopping at names you do not know.", "Use the bar at the top to jump between the eight parts.", "Follow a lesson link when something makes you curious."],
    look: "The same story repeats: more data and faster chips let an old idea work. Watch for it in every chart.",
    examples: [
      { label: "Three kinds of learning", see: "One picture that sorts supervised, unsupervised and reinforcement learning.", href: "/overview#learning" },
      { label: "Which model for which task?", see: "A table from your task to the model family that people use for it.", href: "/overview#which-model" },
      { label: "How fast did it improve?", see: "Image recognition with 12 times fewer errors in a few years.", href: "/overview#chart-imagenet" },
      { label: "What do people use today?", see: "The current detectors, language models and tools, by name.", href: "/overview#today" },
    ],
  },
  applications: {
    title: "AI in the real world",
    icon: "🏭",
    href: "/applications",
    use: "See where these methods work today, and what makes each case hard. Good for project ideas.",
    steps: ["Find your industry in the rows of the map, or a technology in the columns.", "Press a filled cell to jump to its card.", "On the card, read what goes in, what comes out and the main challenge."],
    look: "Compare “goes in” and “comes out” between cards. Very different products often turn out to be the same task.",
    examples: [
      { label: "Only object detection", see: "The map and the cards keep only the systems that find objects in images.", steps: ["press Detect"], goto: "#matrix" },
      { label: "Only healthcare", see: "Scans, cell counts, doctors' notes and patient risk, with what makes them hard.", steps: ["press 🩺 Healthcare"], goto: "#use-cases" },
      { label: "Catch card fraud", see: "One case in detail: rare events, and thieves who adapt.", href: "/applications#uc-fraud-scoring" },
      { label: "I have data. What now?", see: "Start from your input and output, and find the kind of model.", href: "/applications#problem-to-model" },
    ],
  },
  history: {
    title: "History of AI",
    icon: "🕰️",
    href: "/history",
    use: "Understand why today's methods look the way they do: which ideas failed, waited, and came back.",
    steps: ["Start with the 10 turning points. They tell the story in two minutes.", "Press one to jump to it on the timeline.", "Then follow a single topic, such as Computer vision, from the first era to the last."],
    look: "The gap between an idea and its success: neural networks waited from 1958 to 2012 for enough data and speed.",
    examples: [
      { label: "Only computer vision", see: "The timeline from hand-made features to today's detectors, nothing else.", steps: ["press Computer vision"], goto: "#era-ml" },
      { label: "Only the turning points", see: "The few events that changed the direction of the field.", steps: ["press Turning points"], goto: "#era-birth" },
      { label: "The year it all changed", see: "2012: AlexNet wins ImageNet, and deep learning takes over.", href: "/history#alexnet" },
      { label: "Where chatbots come from", see: "2017: the transformer, the network inside every language model.", href: "/history#transformer" },
    ],
  },
  glossary: {
    title: "Glossary",
    icon: "📖",
    href: "/glossary",
    use: "Look up a word in plain language, and jump to the lesson that explains it in full.",
    steps: ["Press a letter, or Ctrl K to search from any page.", "Read the definition: one or two sentences, no other jargon.", "Open the lesson link for the picture and the example."],
    look: "Words with a dotted line in the lessons come from here. Hover over them and you do not have to leave the page.",
    examples: [
      { label: "Overfitting", see: "The word you will meet most often, and lesson 10 behind it.", href: "/glossary#overfitting" },
      { label: "IoU", see: "Three letters behind every detector.", href: "/glossary#iou" },
      { label: "Embedding", see: "How a word becomes a list of numbers.", href: "/glossary#embedding" },
      { label: "Data leakage", see: "The mistake that makes a bad model look perfect.", href: "/glossary#data-leakage" },
    ],
  },
};
