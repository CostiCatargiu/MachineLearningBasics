export type Lesson = {
  slug: string;
  title: string;
  summary: string;
  minutes: number;
  level: "Beginner" | "Intermediate";
  tags: string[];
  emoji: string;
  module: string;
  /** Position in the course, starting at 1. Computed from the order below. */
  week: number;
};

export type Module = {
  id: string;
  title: string;
  summary: string;
  color: string;
};

export const modules: Module[] = [
  { id: "foundations", title: "Foundations", summary: "What learning from data means, the first model trained with gradient descent, and the classic classifiers: k-NN, SVM, random forests and k-means.", color: "#7c5cff" },
  { id: "neural-networks", title: "Neural networks", summary: "From one neuron to deep networks, and how backpropagation trains them.", color: "#22d3ee" },
  { id: "training", title: "Training in practice", summary: "Why models overfit, how to stop it, and the optimizers used in real training.", color: "#f472b6" },
  {
    id: "vision",
    title: "Computer vision",
    summary: "Filters and features, CNN architectures, and how to measure a classifier with precision, recall and F1.",
    color: "#fbbf24",
  },
  {
    id: "detection",
    title: "Detection and segmentation",
    summary: "Finding every object: two-stage and one-stage detectors, how AP and mAP measure them, small objects, rotated boxes for aerial images, pixel masks with segmentation, and zero-shot detectors you prompt with words.",
    color: "#fb923c",
  },
  {
    id: "sequences",
    title: "Language models",
    summary: "Words as vectors, attention, and how large language models generate text and are trained.",
    color: "#34d399",
  },
  {
    id: "tools",
    title: "Tools and libraries",
    summary: "The libraries behind real projects: NumPy and scikit-learn, PyTorch, TensorFlow and Keras, OpenCV, the computer vision toolkit, and the datasets everything is trained on.",
    color: "#60a5fa",
  },
];

// The order here is the course order, and it sets the lesson numbers.
// To add a lesson: create src/content/lessons/<slug>.mdx, add an entry below,
// and import the file in src/content/lesson-content.ts.
const course: Omit<Lesson, "week">[] = [
  {
    slug: "what-is-ml",
    title: "What is machine learning?",
    summary: "From rules to data: how a program learns a function from examples, and where deep learning fits in.",
    minutes: 10,
    level: "Beginner",
    tags: ["intro", "concepts"],
    emoji: "🧭",
    module: "foundations",
  },
  {
    slug: "data-and-features",
    title: "Data, features and labels",
    summary: "Turning the world into numbers: feature vectors, datasets as matrices, and why we split train and test data.",
    minutes: 15,
    level: "Beginner",
    tags: ["data", "vectors", "numpy"],
    emoji: "📊",
    module: "foundations",
  },
  {
    slug: "linear-regression",
    title: "Linear regression",
    summary: "The simplest model: a line through the data. Drag points and watch the best fit and the error change.",
    minutes: 20,
    level: "Beginner",
    tags: ["regression", "loss", "interactive"],
    emoji: "📈",
    module: "foundations",
  },
  {
    slug: "gradient-descent",
    title: "Gradient descent",
    summary: "How a model learns: follow the slope of the loss downhill. Try learning rates that converge and ones that explode.",
    minutes: 20,
    level: "Beginner",
    tags: ["math", "optimization", "interactive"],
    emoji: "⛰️",
    module: "foundations",
  },
  {
    slug: "classic-classifiers",
    title: "Classic classifiers: k-NN, SVM, trees, forests, k-means and bag of words",
    summary: "The models that ran machine learning before deep networks, and still win on tables of data: nearest neighbours, support vector machines, decision trees and random forests, k-means clustering and bag of words.",
    minutes: 35,
    level: "Beginner",
    tags: ["svm", "random forest", "k-means", "interactive"],
    emoji: "🌳",
    module: "foundations",
  },
  {
    slug: "the-neuron",
    title: "The artificial neuron",
    summary: "Weights, bias and an activation function. Move the sliders and watch the decision boundary change.",
    minutes: 15,
    level: "Beginner",
    tags: ["math", "interactive", "python"],
    emoji: "🧠",
    module: "neural-networks",
  },
  {
    slug: "loss-and-softmax",
    title: "Loss functions and softmax",
    summary: "How to score a prediction: squared error, cross-entropy, and softmax for choosing between many classes.",
    minutes: 20,
    level: "Beginner",
    tags: ["loss", "probability", "classification"],
    emoji: "🎯",
    module: "neural-networks",
  },
  {
    slug: "multilayer-networks",
    title: "Multi-layer networks",
    summary: "Stack neurons in layers to draw curved boundaries. Train a network live in the playground.",
    minutes: 25,
    level: "Beginner",
    tags: ["mlp", "deep learning", "interactive"],
    emoji: "🕸️",
    module: "neural-networks",
  },
  {
    slug: "backpropagation",
    title: "Backpropagation",
    summary: "The chain rule, one node at a time: step through the forward and backward pass of a small network.",
    minutes: 25,
    level: "Intermediate",
    tags: ["chain rule", "gradients", "interactive"],
    emoji: "🔁",
    module: "neural-networks",
  },
  {
    slug: "overfitting",
    title: "Overfitting and regularization",
    summary: "When a model memorizes instead of learning. Validation data, early stopping, L2 and dropout.",
    minutes: 20,
    level: "Beginner",
    tags: ["generalization", "regularization", "interactive"],
    emoji: "🎭",
    module: "training",
  },
  {
    slug: "optimizers",
    title: "Optimizers: momentum and Adam",
    summary: "Race SGD, momentum and Adam across a loss surface and see why modern training uses adaptive steps.",
    minutes: 20,
    level: "Intermediate",
    tags: ["optimization", "adam", "interactive"],
    emoji: "🏎️",
    module: "training",
  },
  {
    slug: "convolutions",
    title: "Convolutions",
    summary: "Slide a 3×3 kernel over an image, step by step, and see how edge detectors and blurs are built.",
    minutes: 20,
    level: "Beginner",
    tags: ["cnn", "vision", "interactive"],
    emoji: "🖼️",
    module: "vision",
  },
  {
    slug: "filters-and-features",
    title: "Filters and features: handcrafted vs learned",
    summary: "Classic image filters, the handcrafted features of classic computer vision (HOG, SIFT, Haar), and why learned CNN filters replaced them.",
    minutes: 25,
    level: "Beginner",
    tags: ["vision", "filters", "hog", "interactive"],
    emoji: "🔍",
    module: "vision",
  },
  {
    slug: "cnn-architectures",
    title: "CNN architectures",
    summary: "Pooling, channels and stacking layers: from LeNet to ResNet. Draw a digit and watch a network classify it.",
    minutes: 25,
    level: "Intermediate",
    tags: ["cnn", "pooling", "interactive"],
    emoji: "🏗️",
    module: "vision",
  },
  {
    slug: "classification-metrics",
    title: "Measuring a model: precision, recall and F1",
    summary: "Accuracy can lie. The confusion matrix, precision, recall, F1, and the curves that show the trade-off as you move the threshold.",
    minutes: 25,
    level: "Beginner",
    tags: ["metrics", "evaluation", "interactive"],
    emoji: "📏",
    module: "vision",
  },
  {
    slug: "object-detection",
    title: "Object detection: boxes, IoU and NMS",
    summary: "From classifying an image to finding every object in it: bounding boxes, IoU, sliding windows, anchors and non-maximum suppression.",
    minutes: 25,
    level: "Intermediate",
    tags: ["vision", "detection", "iou", "interactive"],
    emoji: "📦",
    module: "detection",
  },
  {
    slug: "two-stage-detectors",
    title: "Two-stage detectors: from R-CNN to Faster R-CNN",
    summary: "First propose regions, then classify them. Region proposal networks, anchors, RoI pooling and RoIAlign, feature pyramids and Mask R-CNN.",
    minutes: 30,
    level: "Intermediate",
    tags: ["detection", "faster r-cnn", "rpn", "interactive"],
    emoji: "🔎",
    module: "detection",
  },
  {
    slug: "one-stage-detectors",
    title: "One-stage detectors: YOLO, SSD and RetinaNet",
    summary: "Detect everything in one pass: the YOLO grid, multi-scale predictions, focal loss, anchor-free detectors and DETR.",
    minutes: 30,
    level: "Intermediate",
    tags: ["detection", "yolo", "focal loss", "interactive"],
    emoji: "⚡",
    module: "detection",
  },
  {
    slug: "choosing-a-detector",
    title: "One-stage or two-stage? Choosing a detector",
    summary: "Speed against accuracy, small objects, hardware and data: the two families side by side, with real numbers, pros and cons, and a guide to pick the right detector for a job.",
    minutes: 25,
    level: "Intermediate",
    tags: ["detection", "comparison", "real-time", "interactive"],
    emoji: "⚖️",
    module: "detection",
  },
  {
    slug: "detection-metrics",
    title: "Evaluating detectors: precision-recall, AP and mAP",
    summary: "Match predictions to objects, rank them by score, and compute the precision-recall curve, AP and mAP step by step, the way COCO does.",
    minutes: 30,
    level: "Intermediate",
    tags: ["detection", "metrics", "map", "interactive"],
    emoji: "🏁",
    module: "detection",
  },
  {
    slug: "yolo-family",
    title: "The YOLO family: from YOLOv1 to YOLO26",
    summary: "Ten years of the most used real-time detector: four eras, the ideas each version added, how they compare on COCO, and how to adapt a YOLO model to small objects.",
    minutes: 35,
    level: "Intermediate",
    tags: ["detection", "yolo", "real-time", "interactive"],
    emoji: "🚀",
    module: "detection",
  },
  {
    slug: "small-object-detection",
    title: "Small object detection: why tiny targets are hard and how to find them",
    summary: "Why a 15-pixel person vanishes inside a detector, and the methods that bring it back: higher resolution, extra pyramid levels, tiling with SAHI, better label assignment, augmentation and context, with what each one costs.",
    minutes: 35,
    level: "Intermediate",
    tags: ["detection", "small objects", "sahi", "drones", "interactive"],
    emoji: "🔬",
    module: "detection",
  },
  {
    slug: "oriented-object-detection",
    title: "Oriented boxes and aerial detection: YOLO-OBB and DOTA",
    summary: "Ships, planes and cars seen from above lie at any angle, and an upright box wastes most of its area on background. Rotated boxes, how YOLO-OBB predicts the angle, rotated IoU and NMS, the DOTA dataset, and training your own model with Ultralytics.",
    minutes: 30,
    level: "Intermediate",
    tags: ["detection", "obb", "aerial", "ultralytics", "interactive"],
    emoji: "🛰️",
    module: "detection",
  },
  {
    slug: "image-segmentation",
    title: "Image segmentation: U-Net, Mask R-CNN, YOLO-seg and SAM",
    summary: "From boxes to pixels: semantic, instance and panoptic segmentation, the encoder-decoder idea of U-Net, mask heads, and promptable models such as Segment Anything.",
    minutes: 30,
    level: "Intermediate",
    tags: ["segmentation", "masks", "sam", "interactive"],
    emoji: "🧩",
    module: "detection",
  },
  {
    slug: "open-vocabulary-detection",
    title: "Zero-shot detection: CLIP, OWL-ViT, Grounding DINO and YOLO-World",
    summary: "Detect objects you never trained on by typing their names: how text and image embeddings meet, the main open-vocabulary detectors, and how to run them with Hugging Face and Ultralytics.",
    minutes: 30,
    level: "Intermediate",
    tags: ["detection", "zero-shot", "clip", "hugging face", "interactive"],
    emoji: "🔎",
    module: "detection",
  },
  {
    slug: "embeddings",
    title: "Words as vectors: embeddings",
    summary: "How text becomes numbers: tokens, one-hot vectors and embeddings where similar words sit close together.",
    minutes: 20,
    level: "Beginner",
    tags: ["nlp", "vectors", "interactive"],
    emoji: "🔤",
    module: "sequences",
  },
  {
    slug: "attention",
    title: "Attention and transformers",
    summary: "Each word looks at the others and decides what matters. The idea behind GPT, explained with a live heatmap.",
    minutes: 25,
    level: "Intermediate",
    tags: ["transformers", "attention", "interactive"],
    emoji: "✨",
    module: "sequences",
  },
  {
    slug: "how-llms-generate",
    title: "How LLMs generate text",
    summary: "Tokens, next-token prediction and sampling: watch a small language model write, one token at a time.",
    minutes: 25,
    level: "Beginner",
    tags: ["llm", "tokens", "sampling", "interactive"],
    emoji: "💬",
    module: "sequences",
  },
  {
    slug: "how-llms-are-trained",
    title: "How LLMs are trained",
    summary: "Pretraining on huge amounts of text, fine-tuning into an assistant, learning from human feedback, and the limits that remain.",
    minutes: 20,
    level: "Beginner",
    tags: ["llm", "pretraining", "rlhf"],
    emoji: "🏋️",
    module: "sequences",
  },
  {
    slug: "python-ml-toolbox",
    title: "The Python toolbox: NumPy, pandas, Matplotlib and scikit-learn",
    summary: "Arrays and tensors, shapes and broadcasting, tables with pandas, plots with Matplotlib, and the fit-predict workflow of scikit-learn.",
    minutes: 30,
    level: "Beginner",
    tags: ["numpy", "tensors", "scikit-learn", "interactive"],
    emoji: "🧰",
    module: "tools",
  },
  {
    slug: "deep-learning-frameworks",
    title: "Deep learning frameworks: PyTorch, TensorFlow and Keras",
    summary: "Who built them and why, how tensors, autograd and training loops look in each, the same model written three ways, and how to choose.",
    minutes: 30,
    level: "Intermediate",
    tags: ["pytorch", "tensorflow", "keras", "interactive"],
    emoji: "🔥",
    module: "tools",
  },
  {
    slug: "opencv-image-processing",
    title: "Image processing with OpenCV",
    summary: "Read, convert, resize and warp images; blur, threshold and clean them up; find edges, contours and features. Runs right here in your browser.",
    minutes: 35,
    level: "Beginner",
    tags: ["opencv", "image processing", "interactive"],
    emoji: "🖼️",
    module: "tools",
  },
  {
    slug: "computer-vision-libraries",
    title: "The computer vision toolkit",
    summary: "Which library does what in a vision project: image I/O, augmentation, pretrained models, detection, labelling, evaluation and deployment.",
    minutes: 25,
    level: "Intermediate",
    tags: ["libraries", "torchvision", "onnx", "interactive"],
    emoji: "🗺️",
    module: "tools",
  },
  {
    slug: "datasets",
    title: "Datasets: finding, building and checking them",
    summary: "Kinds of datasets and labels, where to find them, what their licenses allow, label formats and tools, honest splits, quality checks, and a plan to build your own.",
    minutes: 35,
    level: "Beginner",
    tags: ["datasets", "labelling", "licenses", "interactive"],
    emoji: "🗃️",
    module: "tools",
  },
];

export const lessons: Lesson[] = course.map((l, i) => ({ ...l, week: i + 1 }));

export function getLesson(slug: string) {
  return lessons.find((l) => l.slug === slug);
}

export function lessonNumber(slug: string) {
  return lessons.findIndex((l) => l.slug === slug) + 1;
}

export function getNeighbours(slug: string) {
  const i = lessons.findIndex((l) => l.slug === slug);
  return {
    prev: i > 0 ? lessons[i - 1] : undefined,
    next: i >= 0 && i < lessons.length - 1 ? lessons[i + 1] : undefined,
  };
}

export function getModule(id: string) {
  return modules.find((m) => m.id === id);
}

export function lessonsOf(moduleId: string) {
  return lessons.filter((l) => l.module === moduleId);
}
