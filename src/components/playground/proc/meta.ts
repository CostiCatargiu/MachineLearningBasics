// Names of the procedures: plain data, so lesson pages (server components) and the search can read it without loading the lab.
import type { GroupId } from "./types";

export type ProcMeta = {
  group: GroupId;
  name: string;
  /** What it does, in one plain sentence. */
  line: string;
  /** Slug of the lesson that explains it. */
  lesson: string;
  /** Other words people search for. */
  words: string;
};

export const PROC_META: Record<string, ProcMeta> = {
  "convolution": { group: "cnn", name: "Convolution", line: "Slide a small grid of weights over the image; at each stop, multiply and add.", lesson: "convolutions", words: "kernel filter stride padding feature map conv2d edge" },
  "batch-norm": { group: "cnn", name: "Batch normalization", line: "Give the values of one channel mean 0 and spread 1, then let the network rescale them.", lesson: "overfitting", words: "batchnorm normalization standardize scale mean variance" },
  "pooling": { group: "cnn", name: "Max and average pooling", line: "Shrink a feature map: keep one number per window, the largest or the mean.", lesson: "cnn-architectures", words: "max pooling average pooling downsample" },
  "sliding-window": { group: "detect", name: "Sliding-window search", line: "Score a window at every position, and keep the positions that score high.", lesson: "object-detection", words: "window search template matching brute force" },
  "region-proposals": { group: "detect", name: "Region proposals", line: "Merge similar neighbouring regions again and again; every region ever made is a guess at an object.", lesson: "two-stage-detectors", words: "selective search roi rpn r-cnn" },
  "iou": { group: "detect", name: "IoU, intersection over union", line: "How well two boxes agree: the shared area divided by the area they cover together.", lesson: "object-detection", words: "intersection over union jaccard overlap box" },
  "anchor-matching": { group: "detect", name: "Matching anchors to objects", line: "Decide which candidate boxes learn “object”, which learn “background” and which are left out.", lesson: "two-stage-detectors", words: "anchors label assignment positive negative rpn" },
  "box-decoding": { group: "detect", name: "Decoding a box", line: "Turn the four numbers a network predicts into a box in pixels.", lesson: "two-stage-detectors", words: "offsets tx ty tw th regression bounding box" },
  "roi-pooling": { group: "detect", name: "RoI pooling and RoIAlign", line: "Cut a proposal out of the feature map and turn it into a grid of fixed size.", lesson: "two-stage-detectors", words: "roi align roialign bilinear mask r-cnn" },
  "nms": { group: "detect", name: "Non-maximum suppression (NMS)", line: "Keep the best box of each object and remove the others that overlap it.", lesson: "object-detection", words: "non-maximum suppression duplicates soft-nms" },
  "two-stage-pass": { group: "detect", name: "Two stages, from start to end", line: "Propose places, look at each one again, correct the boxes and keep one per object.", lesson: "one-vs-two-stage", words: "two-stage faster r-cnn proposals second stage refine region pipeline one-stage" },
  "roi-sampling": { group: "detect", name: "Choosing what the second stage learns", line: "Draw a small, balanced set of boxes out of many proposals that are mostly background.", lesson: "one-vs-two-stage", words: "class imbalance sampling positives negatives roi faster r-cnn training hard negative mining" },
  "average-precision": { group: "detect", name: "Average precision (AP)", line: "One number for a detector: the area under its precision-recall curve.", lesson: "detection-metrics", words: "map ap precision recall curve coco" },
  "yolo-assign": { group: "yolo", name: "Which cell learns which object", line: "Before a YOLO can learn, every cell of its grid must know what it should have said.", lesson: "yolo-training", words: "yolo label assignment positives cells grid target simota tal" },
  "sppf": { group: "yolo", name: "SPPF: wide context for free", line: "Three max poolings in a row let a cell see 13 cells without a single weight.", lesson: "yolo-blocks", words: "yolo sppf spp pooling receptive field context backbone" },
  "ciou": { group: "yolo", name: "CIoU, the box loss", line: "Overlap, distance and shape in one number that also works when the boxes do not touch.", lesson: "yolo-training", words: "yolo ciou diou giou iou loss box regression" },
  "dfl": { group: "yolo", name: "Distribution focal loss (DFL)", line: "A side of a box as a small set of probabilities, trained on the two nearest distances.", lesson: "yolo-training", words: "yolo dfl distribution focal loss box side bins" },
  "knn": { group: "classify", name: "k nearest neighbours", line: "Find the k most similar known examples and let them vote.", lesson: "classic-classifiers", words: "knn k nn nearest neighbours neighbors distance vote" },
  "logistic-regression": { group: "classify", name: "Logistic regression", line: "A weighted sum pushed through a sigmoid: the probability of class 1, with a straight border.", lesson: "the-neuron", words: "sigmoid classifier linear neuron probability" },
  "svm": { group: "classify", name: "Support vector machine", line: "Of all the lines that separate two classes, take the one with the widest empty street.", lesson: "classic-classifiers", words: "support vector machine margin hinge" },
  "tree-split": { group: "classify", name: "Splitting a decision tree", line: "Try every question of the form “is this feature above t?” and keep the one that separates the classes best.", lesson: "classic-classifiers", words: "decision tree gini random forest xgboost" },
  "naive-bayes": { group: "classify", name: "Naive Bayes for text", line: "Every word is a small piece of evidence; multiply them all and see which class wins.", lesson: "classic-classifiers", words: "spam text bag of words bayes" },
  "softmax": { group: "classify", name: "Softmax and cross-entropy", line: "Turn raw scores into probabilities, then measure how surprised the model is by the right answer.", lesson: "loss-and-softmax", words: "cross-entropy loss logits probabilities" },
  "metrics": { group: "classify", name: "Confusion matrix, precision, recall, F1", line: "Turn scores into yes or no with a threshold, count the four kinds of answers, and grade the model.", lesson: "classification-metrics", words: "confusion matrix precision recall f1 threshold accuracy" },
  "gradient-descent": { group: "train", name: "Gradient descent", line: "Feel the slope of the loss, take a step downhill, repeat.", lesson: "gradient-descent", words: "learning rate optimizer sgd" },
  "backpropagation": { group: "train", name: "Backpropagation", line: "Go forward to get the loss, then backward, multiplying slopes, to learn how each weight changes it.", lesson: "backpropagation", words: "chain rule gradient backward autograd" },
  "k-fold": { group: "train", name: "k-fold cross-validation", line: "Let every example be the test once, and average the scores.", lesson: "overfitting", words: "cross-validation split validation" },
  "k-means": { group: "train", name: "k-means clustering", line: "Find groups without labels: assign every point to its nearest centre, move the centres, repeat.", lesson: "classic-classifiers", words: "clustering centroids unsupervised groups" },
  "bpe": { group: "llm", name: "Byte-pair encoding (BPE)", line: "Glue the most frequent pair of neighbours together, again and again, until words fall into useful pieces.", lesson: "how-llms-generate", words: "tokenizer token tokens merges vocabulary subword" },
  "positional-encoding": { group: "llm", name: "Positional encoding", line: "Give every position its own vector, like four clocks that run at different speeds.", lesson: "transformers", words: "position sine cosine transformer order rope" },
  "self-attention": { group: "llm", name: "Self-attention", line: "Every word asks all words what they know, and mixes the answers into its own vector.", lesson: "attention", words: "transformer query key value causal mask softmax context gpt" },
  "sampling": { group: "llm", name: "Choosing the next word", line: "Turn scores into probabilities, cut the tail, then draw: temperature, top-k and top-p.", lesson: "how-llms-generate", words: "temperature top-k top-p nucleus sampling greedy decoding next token" },
  "beam-search": { group: "llm", name: "Beam search", line: "Keep the few best beginnings of a sentence instead of only the best next word.", lesson: "how-llms-generate", words: "beam greedy decoding translation sequence" },
  "lm-loss": { group: "llm", name: "Loss and perplexity", line: "Grade a language model by how surprised it is by a real text.", lesson: "how-llms-are-trained", words: "perplexity cross entropy language model evaluation pretraining" },
  "vector-search": { group: "llm", name: "Vector search (RAG)", line: "Turn texts into vectors and return the ones that point the same way as the question.", lesson: "embeddings", words: "rag retrieval semantic search cosine similarity embedding nearest vector database" },
  "patch-embedding": { group: "gen", name: "Patches to tokens (ViT)", line: "Cut a picture into squares and turn each one into a vector, so a transformer can read it.", lesson: "vision-transformers", words: "vit vision transformer patch token embedding image" },
  "gan-step": { group: "gen", name: "One training round of a GAN", line: "First the judge learns, then the generator learns through the judge.", lesson: "gans", words: "gan generator discriminator adversarial generative loss" },
  "diffusion-step": { group: "gen", name: "Diffusion: add noise, guess it", line: "Mix a picture with noise, let a network guess the noise, and take it away again.", lesson: "image-generation", words: "diffusion noise denoise ddpm stable diffusion generative" },
};

/** The procedures explained in one lesson. */
export const proceduresForLesson = (slug: string) => Object.entries(PROC_META).filter(([, m]) => m.lesson === slug).map(([id, m]) => ({ id, ...m }));
