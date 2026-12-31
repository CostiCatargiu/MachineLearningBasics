// What each lab is for, what to look for, and examples that load straight into it. The three steps are in labs.ts.
import type { DetPreset } from "./DetectionLab";
import type { LivePreset } from "./LiveDetector";
import type { OpsPreset } from "./OpsLab";
import type { ImagePreset } from "./ImageLab";
import type { TeachPreset } from "./teach/TeachLab";
import type { TabId } from "./missions";

export type LabTarget =
  | { tab: "ops"; preset: Omit<OpsPreset, "n"> }
  | { tab: "images"; preset: Omit<ImagePreset, "n"> }
  | { tab: "detection"; preset: Omit<DetPreset, "n"> }
  | { tab: "live"; preset: Omit<LivePreset, "n"> }
  | { tab: "python"; example: string }
  | { tab: "gallery"; demo: string }
  | { tab: "teach"; preset: Omit<TeachPreset, "n"> }
  | { tab: "fix"; case: string }
  | { tab: "proc"; proc: string };

export type LabExample = { label: string; look: string; to: LabTarget };
export type LabGuide = { use: string; look: string; examples: LabExample[] };

export const LAB_GUIDES: Record<TabId, LabGuide> = {
  proc: {
    use: "Learn the algorithms you will be asked to explain: watch each one run line by line, then predict its next step.",
    look: "The highlighted line of Python, the picture and the variables always show the same moment.",
    examples: [],
  },
  teach: {
    use: "Feel how little data a model needs when it starts from a trained network, and what goes wrong when the data is poor.",
    look: "The score on kept-back pictures, and then the score in a new place. They can be very different.",
    examples: [
      { label: "Four kinds of fruit", look: "24 pictures of each fruit, all in one kitchen. Press Test 120 new pictures: nearly perfect in the kitchen, clearly weaker in a place it has never seen.", to: { tab: "teach", preset: { set: "fruit", per: 24 } } },
      { label: "Three places instead of one", look: "The same number of pictures, but from three places. Test 120 new pictures: the score in a new place is higher than in the first example.", to: { tab: "teach", preset: { set: "fruit", per: 24, places: 3 } } },
      { label: "Only four pictures each", look: "All training pictures are right. Press Test 120 new pictures: in a new place about half of the answers are wrong. Then raise Pictures per class and train again.", to: { tab: "teach", preset: { set: "fruit", per: 4 } } },
      { label: "A trap", look: "100 % on the kept-back pictures. Now press Places exchanged: it calls the cat a dog, because it learned the kitchen and not the cat.", to: { tab: "teach", preset: { set: "trap", per: 12 } } },
      { label: "Learning rate too high", look: "The loss jumps up instead of falling. Set the learning rate back to 0.02 and train again.", to: { tab: "teach", preset: { set: "hands", per: 12, rate: 6 } } },
    ],
  },
  fix: {
    use: "Practise the most useful skill on the job: finding out why a model fails, from its curves, tables and mistakes.",
    look: "Compare what is good with what is bad. The gap between the two numbers of the complaint is the best first hint.",
    examples: [
      { label: "A first case", look: "Open Loss curves. One line reaches almost 0, the other stops at 0.74. What does such a gap mean?", to: { tab: "fix", case: "perfect-student" } },
      { label: "98 % and still useless", look: "Open the confusion matrix and read the second row: how many frauds were found?", to: { tab: "fix", case: "proud-guard" } },
      { label: "Look at the pictures", look: "Open Pictures labelled 1 and look for a roof.", to: { tab: "fix", case: "missing-sevens" } },
      { label: "Too good to be true", look: "Open Six patients and compare the last two columns.", to: { tab: "fix", case: "too-good" } },
    ],
  },
  ops: {
    use: "See what an image operation does to the numbers of a few pixels, before you use it on a photo.",
    look: "The window on the left, one number on the right, and the sum that connects them.",
    examples: [
      { label: "A median removes a speck", look: "The window holds eight 2s and one 9. The median is exactly 2, while the mean would be 25 / 9 ≈ 2.78.", to: { tab: "ops", preset: { op: "median", choice: "speck", pos: 4 } } },
      { label: "Max pooling", look: "Step through the four blocks: 6, 2, 2 and 8 stay, the strongest answer of each block.", to: { tab: "ops", preset: { op: "pooling", choice: "max2", pos: 0 } } },
      { label: "What one value sees", look: "Step through the layers and watch one output cell depend on more and more pixels: 3, 5, 6, then 10.", to: { tab: "ops", preset: { op: "receptive" } } },
      { label: "Search with a window", look: "Every position of the window gets a score. The brightest cell of the heat map is the best match.", to: { tab: "ops", preset: { op: "sliding", choice: "stride1", pos: 0 } } },
    ],
  },
  images: {
    use: "Try the classic operations of OpenCV on a photo and take the Python code with you.",
    look: "Compare input and output at the edges and in flat areas: that is where an operation helps or hurts.",
    examples: [
      { label: "Clean a noisy portrait", look: "The black and white specks are gone, and the outline of the face is still sharp. Switch to Gaussian blur to see the difference.", to: { tab: "images", preset: { sample: "portrait", filter: { op: "median", noise: "salt", amount: 8 } } } },
      { label: "Count the coins", look: "It finds 10 objects, not 12: one threshold for the whole photo loses the two in the dark corner.", to: { tab: "images", preset: { recipe: "coins" } } },
      { label: "Scan a page", look: "Follow the steps: find the paper, take its 4 corners, straighten it, then remove the shadow.", to: { tab: "images", preset: { recipe: "scan" } } },
      { label: "Lane lines on a road", look: "Canny finds all edges, a mask keeps only the road ahead, and the last step turns the pixels into straight lines.", to: { tab: "images", preset: { recipe: "lanes" } } },
    ],
  },
  detection: {
    use: "Practise what happens after a detector looks at an image: fit boxes, remove duplicates, grade, and write labels.",
    look: "Switch between upright and oriented boxes. On the harbour the difference decides whether ships are found.",
    examples: [
      { label: "Fit a box to a ship", look: "79 % of the upright box around this ship is water, because a box that cannot turn has to stretch.", to: { tab: "detection", preset: { tool: "draw", scene: "harbor", drawMode: "upright", object: 1 } } },
      { label: "NMS deletes ships", look: "7 of the 18 objects are missing: the upright boxes of neighbours overlap, so NMS takes them for duplicates.", to: { tab: "detection", preset: { tool: "nms", scene: "harbor", nms: { type: "upright", iouThr: 0.5, scoreThr: 0.25 } } } },
      { label: "Oriented boxes save them", look: "The same harbour with boxes that turn: all 18 objects stay, and the duplicates still go.", to: { tab: "detection", preset: { tool: "nms", scene: "harbor", nms: { type: "oriented", iouThr: 0.5, scoreThr: 0.25 } } } },
      { label: "Grade a detector", look: "AP50 is 0.833 with upright boxes and 1.000 with oriented ones on this car park.", to: { tab: "detection", preset: { tool: "metrics", scene: "parking", nms: { iouThr: 0.5, scoreThr: 0.25 } } } },
    ],
  },
  live: {
    use: "Run a real detector on your own photo or camera and see how its settings change the result.",
    look: "Move the score threshold first: low finds more and makes more mistakes, high shows only the sure ones.",
    examples: [
      { label: "See the raw boxes", look: "Load the detector, then look at the dashed boxes: several per person. NMS keeps the best one of each group.", to: { tab: "live", preset: { sample: "street-bus", showRaw: true } } },
      { label: "Accept doubtful objects", look: "Load the detector. At a score of 0.10 more objects appear, and some of them are wrong.", to: { tab: "live", preset: { sample: "kitchen", scoreThr: 0.1 } } },
      { label: "Only the sure ones", look: "Load the detector. At 0.70 only a few objects are left, but you can trust them.", to: { tab: "live", preset: { sample: "kitchen", scoreThr: 0.7 } } },
    ],
  },
  python: {
    use: "Read, run and change short programs, without installing anything.",
    look: "The line “Try this” above each program: one small change that teaches the most.",
    examples: [
      { label: "Six classifiers, real data", look: "Press Run. The simple linear model wins with 98 % on this medical table, before the forest.", to: { tab: "python", example: "compare-classifiers" } },
      { label: "A network learns XOR", look: "Press Run and watch the loss fall. A single neuron could never solve this one.", to: { tab: "python", example: "xor-network" } },
      { label: "Choose a threshold", look: "Press Run. When a miss costs 50 times more than an alarm, the cheapest threshold is 0.39, not 0.5.", to: { tab: "python", example: "choose-threshold" } },
      { label: "A small spam filter", look: "Press Run. The number after each word shows how far it pushes the message towards spam.", to: { tab: "python", example: "spam-pipeline" } },
    ],
  },
  gallery: {
    use: "Find a demo or an animation again without searching through the lessons.",
    look: "Every interactive demo has example buttons under its title. Press one, and it sets the controls for you.",
    examples: [
      { label: "Draw a digit", look: "Draw in the black box, or press the example. The bars show what the network believes.", to: { tab: "gallery", demo: "DigitClassifier" } },
      { label: "Train a network live", look: "Press the example with the circle and watch the border close around the dots.", to: { tab: "gallery", demo: "NetworkPlayground" } },
      { label: "Race four optimizers", look: "Press the example with two minima: only momentum gets out of the wrong one.", to: { tab: "gallery", demo: "OptimizerRace" } },
      { label: "Let a model write", look: "Try the cold model, then the hot one, and compare the sentences.", to: { tab: "gallery", demo: "NextTokenDemo" } },
    ],
  },
};
