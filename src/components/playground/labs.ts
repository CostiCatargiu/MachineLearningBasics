// The labs of the Playground: names, one line on what each is for, an example and three steps on how to use it.
import type { TabId } from "./missions";
import { examples } from "./python/examples";

export type Lab = {
  id: TabId;
  name: string;
  /** For the tab strip. */
  short: string;
  icon: string;
  /** What the lab is for, in one line. */
  line: string;
  /** One concrete thing to try, for the hub card. */
  example: string;
  steps: [string, string, string];
};

export const LABS: Lab[] = [
  {
    id: "proc",
    name: "Procedures",
    short: "Procedures",
    icon: "🧭",
    line: "The core algorithms of machine learning, step by step: picture, Python line and variables side by side.",
    example: "Run NMS and guess which box goes next.",
    steps: [
      "Pick a procedure, then press one of the Try this examples to see a result worth explaining.",
      "Press Play, or step with Next and the arrow keys. The highlighted line of Python is the one that runs.",
      "Switch to Predict: the run stops before the key steps and asks you what happens. All right means mastered.",
    ],
  },
  {
    id: "teach",
    name: "Train your own",
    short: "Train your own",
    icon: "🎥",
    line: "Show your camera two or three objects and train a model that tells them apart, in a minute.",
    example: "Teach it your cup and your keys, then show them again.",
    steps: [
      "Choose your camera, your photos or a ready-made set. For your own objects, record about 12 pictures of each, from several sides.",
      "Press Train the model and watch the loss fall. The pictures with a dashed frame are kept back to check it.",
      "Show it something new. The warm colours mark the places that speak for its answer.",
    ],
  },
  {
    id: "fix",
    name: "Fix the model",
    short: "Fix the model",
    icon: "🩺",
    line: "Twelve models are broken. Read the clues, name the fault and pick the repair that works.",
    example: "Find out why a detector with 97.9 % accuracy misses the fraud.",
    steps: [
      "Pick a case and read the complaint with its two numbers.",
      "Open clues: loss curves, confusion matrices, pictures, tables. Some of them show that nothing is wrong there.",
      "Name the fault, then choose a repair. You see the score that this repair really gave. Fewer attempts earn more stars.",
    ],
  },
  {
    id: "ops",
    name: "Image operations",
    short: "Operations",
    icon: "🔢",
    line: "Step through convolution, pooling and features on a grid of numbers, then on a photo.",
    example: "Step a 3 × 3 blur over the pixels and watch 190 become 110.",
    steps: [
      "Pick an operation in the list.",
      "Press Next or Play to move the window, and read the arithmetic under the grids.",
      "Open The idea for the formula and the Python code. The same operation on a real photo is at the bottom.",
    ],
  },
  {
    id: "images",
    name: "Image lab",
    short: "Image lab",
    icon: "🖼️",
    line: "Apply one OpenCV operation to a photo, or chain several, with the Python code.",
    example: "Clean salt-and-pepper noise with a median filter.",
    steps: [
      "Pick a sample photo or upload your own. Your photo stays in your browser.",
      "In Filters, choose one operation and move its sliders. In Pipeline, pick a recipe that chains several steps.",
      "Copy the Python code under the result to run the same thing with OpenCV.",
    ],
  },
  {
    id: "detection",
    name: "Detection lab",
    short: "Detection",
    icon: "🎯",
    line: "What happens after a detector looks: IoU, NMS, AP50 and label files.",
    example: "Turn a box to fit a ship and watch the IoU rise.",
    steps: [
      "Pick a scene.",
      "Go through the tools from 1 to 4: fit a box, remove duplicates, grade the detector, write the labels.",
      "Switch between upright boxes and oriented boxes (they can turn, used for aerial images) to see where they differ.",
    ],
  },
  {
    id: "live",
    name: "Live detector",
    short: "Live",
    icon: "📷",
    line: "A real YOLOX model (nano, tiny or s) finds 80 kinds of objects in a photo or your camera.",
    example: "Lower the score threshold and count the extra boxes.",
    steps: [
      "Press Load the detector. It downloads about 18 MB the first time; your browser keeps it.",
      "Pick a sample photo, upload your own, or use the camera.",
      "Move the score and NMS thresholds and see which boxes stay. The strip at the bottom shows each step from photo to boxes.",
    ],
  },
  {
    id: "python",
    name: "Python examples",
    short: "Python",
    icon: "🐍",
    line: `${examples.length} runnable examples. Change a number and run again.`,
    example: "Compute the IoU of two boxes with NumPy.",
    steps: [
      "Pick an example from the list, or search for one.",
      "Press Run. The code runs in your browser.",
      "Try the change suggested under the code. For PyTorch or a GPU, download the cell as a notebook and open it in Colab.",
    ],
  },
  {
    id: "gallery",
    name: "All lesson demos",
    short: "Demos",
    icon: "🗂️",
    line: "Every demo, animation and diagram of the course, by lesson.",
    example: "Open the pooling demo and slide its window.",
    steps: [
      "Search by a word or a lesson number, or filter by kind and topic.",
      "Open a demo. It shows next to the list, without the lesson around it.",
      "Use Previous and Next to move through the list, or open the demo in its lesson.",
    ],
  },
];

export const LAB_BY_ID = Object.fromEntries(LABS.map((l) => [l.id, l])) as Record<TabId, Lab>;
