// Learning paths: a goal and the lessons that reach it, in course order.
// Plain data with no React, so server pages and client components can both read it.
// Mission ids come from src/components/playground/missions.ts; the time is the sum of the lesson minutes.

import { getLesson } from "./lessons";

export type PathStep = {
  /** Lesson slug from lessons.ts. */
  lesson: string;
  /** Playground missions to try after the lesson (ids from missions.ts). */
  missions?: string[];
  /** Why this lesson is in the path. */
  why: string;
};

export type LearningPath = {
  id: string;
  title: string;
  emoji: string;
  color: string;
  /** One line: what you can do at the end. */
  promise: string;
  forWho: string;
  /** Which course lessons the path leaves out, and why that is safe. */
  skipped: string;
  steps: PathStep[];
};

export const paths: LearningPath[] = [
  {
    id: "detect-objects",
    title: "Detect objects in images and video",
    emoji: "📦",
    color: "#fb923c",
    promise: "Understand how a detector finds every car and person in a frame, how to score it, and which one to pick.",
    forWho: "You want to build or judge a camera system: traffic, drones, quality checks, video analytics.",
    skipped:
      "It leaves out lessons 2, 5, 9 to 11 and 13, because the detection lessons only need the learning loop, a neuron, softmax, convolutions and a CNN. It also leaves out the language lessons and lessons 23 to 25 (rotated boxes, masks, zero-shot); take them from the course once you finish. The path “YOLO in depth” continues with lessons 39 to 44.",
    steps: [
      { lesson: "what-is-ml", why: "The learning loop of data, model, loss and update that every detector follows." },
      { lesson: "linear-regression", missions: ["house-prices-line"], why: "The loss: how a model measures its own error, here with the mean squared error." },
      { lesson: "gradient-descent", missions: ["descent-steps"], why: "How training lowers the loss. Detectors are trained the same way, only with more weights." },
      { lesson: "the-neuron", missions: ["spam-neuron"], why: "The building block of every network, and the sigmoid that turns a score into a confidence." },
      { lesson: "loss-and-softmax", missions: ["softmax-temperature"], why: "Softmax and cross-entropy: the class part of every detector's output and loss." },
      { lesson: "multilayer-networks", why: "Layers of neurons, which the convolution lessons build on." },
      { lesson: "convolutions", missions: ["ops-pad-stride"], why: "Kernels, padding and stride: the operation inside every detector backbone." },
      { lesson: "cnn-architectures", missions: ["ops-max-pool"], why: "Pooling, channels and ResNet: the backbones that detectors reuse." },
      { lesson: "classification-metrics", missions: ["rare-disease-precision"], why: "Precision and recall, which detection metrics are built on." },
      { lesson: "object-detection", missions: ["iou-score", "iou-nms-lesson"], why: "Boxes, IoU and non-maximum suppression: the language of every detector." },
      { lesson: "two-stage-detectors", why: "Region proposals, anchors and Faster R-CNN, the accurate family." },
      { lesson: "one-stage-detectors", why: "The YOLO grid, focal loss and DETR, the fast family." },
      { lesson: "choosing-a-detector", why: "Speed against accuracy with real numbers, to pick a detector for a job." },
      { lesson: "detection-metrics", missions: ["ap-eight-predictions", "grade-ap50"], why: "AP and mAP: how to compare two detectors fairly." },
      { lesson: "yolo-family", why: "The detector you will most likely run, and how its versions differ." },
      { lesson: "small-object-detection", missions: ["iou-after-shift"], why: "Far-away people and cars are tiny in the frame; this is how to find them." },
    ],
  },
  {
    id: "understand-llms",
    title: "Understand how LLMs work",
    emoji: "💬",
    color: "#34d399",
    promise: "Know what happens between your prompt and the answer: tokens, embeddings, attention, sampling and training.",
    forWho: "You use chat assistants and want to know what is inside, without the vision lessons.",
    skipped:
      "It leaves out lesson 2, lesson 5, lessons 9 to 25, lessons 30 to 34 and lessons 36 to 44. The language lessons need gradient descent, a neuron, softmax and layers. Where they mention backpropagation, Adam or ResNet, one sentence explains it and you can follow the link later.",
    steps: [
      { lesson: "what-is-ml", why: "Learning from examples instead of writing rules: an LLM is the largest example of it." },
      { lesson: "linear-regression", missions: ["house-prices-line"], why: "The smallest model, and the idea of a loss to make small." },
      { lesson: "gradient-descent", missions: ["descent-steps", "learning-rate-bowl"], why: "How every weight of an LLM is trained: small steps downhill on the loss." },
      { lesson: "the-neuron", missions: ["spam-neuron"], why: "Weights, bias and activation: the unit an LLM has billions of." },
      { lesson: "loss-and-softmax", missions: ["softmax-temperature"], why: "Softmax turns scores into next-token probabilities, and temperature reshapes them." },
      { lesson: "multilayer-networks", missions: ["xor-hidden-layer"], why: "Why stacking layers lets a network learn what one neuron cannot." },
      { lesson: "embeddings", missions: ["cheap-flights-cosine"], why: "How words become vectors that sit close when the meanings are close." },
      { lesson: "attention", why: "How each token looks at the others: the idea behind the transformer." },
      { lesson: "how-llms-generate", why: "Next-token prediction and sampling, one token at a time." },
      { lesson: "how-llms-are-trained", why: "Pretraining, fine-tuning and human feedback, and the limits that remain." },
      { lesson: "transformers", why: "The rest of the machine: positions, blocks and masks, with a small transformer you can watch." },
    ],
  },
  {
    id: "classic-ml",
    title: "Classic machine learning on tables of data",
    emoji: "🌳",
    color: "#7c5cff",
    promise: "Predict a number or a class from a spreadsheet, check the result honestly, and do it in Python.",
    forWho: "You work with tables: sales, sensors, customers, measurements, and want a model that works.",
    skipped:
      "It leaves out lessons 6 to 9 and 11 to 14 (neural networks, optimizers, vision), the detection, language, generative and YOLO lessons, and the deep learning tools of lessons 31 to 33. Trees, forests and k-NN need no network. The overfitting lesson mentions dropout for networks; its other ideas (validation data, early stopping, L2) apply to every model.",
    steps: [
      { lesson: "what-is-ml", why: "Rules against learning from data, and the learning loop." },
      { lesson: "data-and-features", why: "Rows, features and labels; one-hot categories, scaling and the train-test split." },
      { lesson: "linear-regression", missions: ["house-prices-line"], why: "The first model for a number, with residuals and the mean squared error." },
      { lesson: "gradient-descent", missions: ["descent-steps"], why: "How most models are fitted when no formula gives the answer." },
      { lesson: "classic-classifiers", missions: ["knn-fruits", "kmeans-1d"], why: "k-NN, SVM, trees, random forests and k-means: the models that win on tables." },
      { lesson: "overfitting", why: "Validation data and regularization, so a model does not just memorize the table." },
      { lesson: "classification-metrics", missions: ["rare-disease-precision"], why: "Precision, recall and F1, because accuracy can lie on rare classes." },
      { lesson: "python-ml-toolbox", why: "NumPy, pandas and scikit-learn: the same models in a few lines of real code." },
    ],
  },
  {
    id: "vision-basics",
    title: "Computer vision from pixels to CNNs",
    emoji: "👁️",
    color: "#fbbf24",
    promise: "See how an image becomes numbers, how filters find edges, and how a CNN learns to recognize what it sees.",
    forWho: "You are curious about how a phone recognizes faces or how a camera reads a sign.",
    skipped:
      "It leaves out lessons 2, 3, 5 and 9 to 11, the detection lessons (16 to 25), the language lessons (26 to 29), lessons 30 and 31, and lessons 33 to 44. The vision lessons need gradient descent, a neuron, softmax and layers. Backpropagation and batch normalization are named but not needed to follow the ideas.",
    steps: [
      { lesson: "what-is-ml", why: "The learning loop, and where deep learning fits in." },
      { lesson: "gradient-descent", missions: ["descent-steps"], why: "How the kernels of a CNN are learned: steps downhill on the loss." },
      { lesson: "the-neuron", missions: ["spam-neuron"], why: "Weights, bias and activation, the same parts a convolution layer uses." },
      { lesson: "loss-and-softmax", missions: ["softmax-temperature"], why: "Softmax picks one class out of many, as the last layer of a CNN does." },
      { lesson: "multilayer-networks", why: "Layers of neurons, and why a plain layer is too big for images." },
      { lesson: "convolutions", missions: ["ops-blur-speck", "ops-pad-stride"], why: "A small kernel slides over the image: blur, edges and the size of the output." },
      { lesson: "filters-and-features", missions: ["ops-median-speck", "sobel-then-canny", "ops-hog-cell"], why: "Handcrafted filters and features such as HOG, and why learned ones replaced them." },
      { lesson: "cnn-architectures", missions: ["ops-max-pool", "ops-receptive-field"], why: "Pooling, channels and depth, from LeNet to ResNet." },
      { lesson: "classification-metrics", missions: ["rare-disease-precision"], why: "How to tell whether the classifier is good: the confusion matrix, precision and recall." },
      { lesson: "opencv-image-processing", missions: ["shadow-threshold", "count-coins"], why: "The same operations on real photos with OpenCV, in your browser." },
    ],
  },
  {
    id: "generative-ai",
    title: "Understand generative AI",
    emoji: "🎨",
    color: "#e879f9",
    promise: "Know how a machine writes and draws: attention, transformers, GANs and diffusion, each with a small model you can watch.",
    forWho: "You use text and picture generators and want to know what happens inside.",
    skipped:
      "It leaves out lessons 2, 3, 5, 9 to 11, 13, 15 to 25, 29 to 34 and 39 to 44. The generative lessons need gradient descent, a neuron, softmax, convolutions and attention. Backpropagation is named, and one sentence explains it.",
    steps: [
      { lesson: "what-is-ml", why: "Learning from examples, the idea behind every generator." },
      { lesson: "gradient-descent", missions: ["descent-steps"], why: "How all of these models are trained." },
      { lesson: "the-neuron", missions: ["spam-neuron"], why: "The unit of every network, and the sigmoid that a GAN's judge uses." },
      { lesson: "loss-and-softmax", missions: ["softmax-temperature"], why: "Cross-entropy: the loss of language models and of both players in a GAN." },
      { lesson: "multilayer-networks", missions: ["xor-hidden-layer"], why: "Why layers can learn shapes that one neuron cannot." },
      { lesson: "convolutions", missions: ["blur-speck"], why: "How a network handles pictures." },
      { lesson: "cnn-architectures", why: "The judge of a GAN is a CNN like the one in this lesson." },
      { lesson: "embeddings", missions: ["cheap-flights-cosine"], why: "How words become vectors." },
      { lesson: "attention", why: "How tokens exchange information." },
      { lesson: "how-llms-generate", why: "Writing, one token at a time." },
      { lesson: "transformers", why: "Positions, blocks and cross-attention, which later lets words steer a picture." },
      { lesson: "vision-transformers", why: "The same machine reads pictures." },
      { lesson: "gans", why: "Two networks compete, and one of them learns to draw." },
      { lesson: "image-generation", why: "Requests, quality, and diffusion: from noise to a picture." },
    ],
  },
  {
    id: "yolo-in-depth",
    title: "YOLO in depth",
    emoji: "🩻",
    color: "#a3e635",
    promise: "Explain every part of a YOLO, from the first filter to the last box, and plan experiments with it.",
    forWho: "You write a thesis or a paper about detectors, or you want to change a YOLO and not only use it.",
    skipped:
      "It leaves out lessons 1 to 6, 8, 11, 13, 15 and 26 to 38. It assumes that you know what a neuron and gradient descent are; if not, start with lessons 1, 4 and 6.",
    steps: [
      { lesson: "loss-and-softmax", missions: ["softmax-temperature"], why: "Cross-entropy: two of the three losses of a YOLO." },
      { lesson: "backpropagation", why: "How the loss of one cell reaches the first filter." },
      { lesson: "overfitting", why: "Weight decay, batch normalisation and validation data, which every YOLO training uses." },
      { lesson: "convolutions", missions: ["ops-pad-stride"], why: "Window, stride and padding: the numbers in every layer list." },
      { lesson: "cnn-architectures", missions: ["ops-max-pool"], why: "Pooling, residual blocks and 1 × 1 layers, the parts of a backbone." },
      { lesson: "object-detection", missions: ["iou-score", "nms-by-hand"], why: "IoU and NMS, needed for the loss and for the result." },
      { lesson: "two-stage-detectors", why: "The other way to detect, and where anchors come from." },
      { lesson: "one-stage-detectors", why: "The first YOLO, cell by cell." },
      { lesson: "choosing-a-detector", why: "Time budgets, and how to read a chart of speed and accuracy." },
      { lesson: "detection-metrics", missions: ["ap-eight-predictions"], why: "AP and mAP, the numbers of every results table." },
      { lesson: "yolo-family", why: "Which version changed what, and two case studies." },
      { lesson: "small-object-detection", why: "The most common weak point, and what helps." },
      { lesson: "oriented-object-detection", why: "YOLO for objects seen from above." },
      { lesson: "image-segmentation", why: "YOLO that also cuts objects out." },
      { lesson: "open-vocabulary-detection", why: "YOLO that finds what you name in words." },
      { lesson: "yolo-one-pass", missions: ["yolo-low-threshold"], why: "A real YOLO, opened up in your browser." },
      { lesson: "yolo-blocks", missions: ["yolo-one-class"], why: "Every block, counted." },
      { lesson: "yolo-training", missions: ["yolo-iou-stuck"], why: "Watch one learn from random numbers." },
      { lesson: "yolo-features", why: "Where the features come from, and how to test them." },
      { lesson: "yolo-experiments", why: "Stress tests, ablations, honest tables and the original papers." },
      { lesson: "one-vs-two-stage", missions: ["two-lost-objects"], why: "YOLO against Faster R-CNN with equal chances, measured." },
    ],
  },
  {
    id: "python-tools",
    title: "Get practical with Python tools",
    emoji: "🧰",
    color: "#60a5fa",
    promise: "Go from the ideas to working code with NumPy, scikit-learn, PyTorch, Keras and OpenCV.",
    forWho: "You can write some Python and want to know which library does what, and how to use it.",
    skipped:
      "It leaves out lessons 3, 5, 8, 10 to 29 and 35 to 44, and keeps only the ideas the tool lessons build on: data as arrays, gradient descent, a neuron, softmax and the backpropagation that frameworks automate. The tool lessons name CNNs and detectors as examples; the links take you there if you want the details.",
    steps: [
      { lesson: "what-is-ml", why: "The learning loop that every library implements." },
      { lesson: "data-and-features", why: "A dataset as a matrix of features: the shape NumPy and pandas hold." },
      { lesson: "gradient-descent", missions: ["descent-steps", "train-a-neuron"], why: "The training loop you will write in PyTorch: predict, loss, gradient, step." },
      { lesson: "the-neuron", missions: ["spam-neuron"], why: "Weights and bias, the parameters a framework stores as tensors." },
      { lesson: "loss-and-softmax", missions: ["softmax-temperature"], why: "The losses you pick when you call a framework, and why softmax is often built in." },
      { lesson: "backpropagation", why: "The chain rule by hand, which autograd runs for you." },
      { lesson: "python-ml-toolbox", why: "NumPy shapes, pandas tables, Matplotlib plots and the fit-predict of scikit-learn." },
      { lesson: "deep-learning-frameworks", why: "The same model in PyTorch, TensorFlow and Keras, and how to choose." },
      { lesson: "opencv-image-processing", missions: ["shadow-threshold", "count-coins", "lane-lines"], why: "Read, filter, threshold and measure images with OpenCV." },
      { lesson: "computer-vision-libraries", why: "Which library to reach for at each step of a vision project." },
      { lesson: "datasets", why: "Where to find data, what its license allows, label formats, honest splits and quality checks." },
    ],
  },
  {
    id: "fast-track",
    title: "The fast track: the big ideas in a weekend",
    emoji: "⚡",
    color: "#22d3ee",
    promise: "One lesson for each big idea, from the learning loop to how a chat assistant writes, in under 4 hours of reading.",
    forWho: "You want the whole picture first and the details later.",
    skipped:
      "It keeps 11 of the 44 lessons: one for each big idea. It leaves out the classic classifiers, backpropagation, optimizers, most of the vision and detection lessons, the training of LLMs, the tools, the generative models and the inside of YOLO. When a kept lesson refers to a skipped one, it names it by number, so you can go back later.",
    steps: [
      { lesson: "what-is-ml", why: "Rules against learning from data." },
      { lesson: "gradient-descent", missions: ["descent-steps"], why: "How every model in the course is trained." },
      { lesson: "the-neuron", missions: ["spam-neuron"], why: "The unit every neural network is made of." },
      { lesson: "multilayer-networks", missions: ["xor-hidden-layer"], why: "Why depth lets a network draw curved boundaries." },
      { lesson: "overfitting", why: "The main trap of machine learning, and how to spot it with validation data." },
      { lesson: "convolutions", missions: ["blur-speck"], why: "How a network looks at an image." },
      { lesson: "cnn-architectures", why: "How convolution layers stack into a network that recognizes digits." },
      { lesson: "object-detection", missions: ["iou-score"], why: "From one label per image to a box around every object." },
      { lesson: "embeddings", missions: ["cheap-flights-cosine"], why: "How words become vectors." },
      { lesson: "attention", why: "The idea behind the transformer and GPT." },
      { lesson: "how-llms-generate", why: "How an LLM writes, one token at a time." },
    ],
  },
];

export function getPath(id: string) {
  return paths.find((p) => p.id === id);
}

/** Sum of the lesson minutes. */
export function pathMinutes(p: LearningPath) {
  return p.steps.reduce((a, s) => a + (getLesson(s.lesson)?.minutes ?? 0), 0);
}

export function pathMissions(p: LearningPath) {
  return p.steps.flatMap((s) => s.missions ?? []);
}

/** "3 h 35 min" or "50 min". */
export function formatMinutes(min: number) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h ? `${h} h${m ? ` ${m} min` : ""}` : `${m} min`;
}
