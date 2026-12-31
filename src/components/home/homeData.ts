export const moduleIcons: Record<string, string> = {
  foundations: "🧭",
  "neural-networks": "🧠",
  training: "🏋️",
  vision: "👁️",
  detection: "📦",
  sequences: "💬",
  tools: "🧰",
  generative: "🎨",
  yolo: "🩻",
};

/** What a learner can do after each module, completing the sentence "You will be able to ...". */
export const moduleOutcomes: Record<string, string> = {
  foundations: "explain what it means for a program to learn, and fit a line with gradient descent.",
  "neural-networks": "build a small network and follow how backpropagation trains it.",
  training: "spot overfitting, reduce it, and pick an optimizer such as Adam.",
  vision: "explain how convolutions and CNNs read images, and score a classifier.",
  detection: "read a detector's output: boxes, scores, IoU, NMS and mAP.",
  sequences: "explain embeddings and attention, and how an LLM writes one token at a time.",
  tools: "do the same work in NumPy, scikit-learn, PyTorch, Keras and OpenCV.",
  generative: "look inside a transformer, and explain how GANs and diffusion make new pictures.",
  yolo: "explain every part of a YOLO, watch one learn, and test what a real one needs to see.",
};
