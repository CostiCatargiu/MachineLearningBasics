// Learning objectives shown in each lesson's header ("In this lesson you will").
export const objectives: Record<string, string[]> = {
  "what-is-ml": [
    "Tell writing rules apart from learning from data",
    "Name the parts of the learning loop: data, model, loss, update",
    "Place machine learning and deep learning inside AI, and run a first model",
  ],
  "data-and-features": [
    "Describe a dataset as a matrix of features and a vector of labels",
    "Encode categories as one-hot vectors and standardize numbers",
    "Split data into training and test sets, and explain why",
  ],
  "linear-regression": [
    "Fit a line ŷ = w·x + b and read its residuals",
    "Compute the mean squared error and explain why errors are squared",
    "Derive and use the best-fit formula for one feature",
  ],
  "gradient-descent": [
    "Use the slope of the loss to decide which way to move a weight",
    "Apply the update rule w ← w − η · ∂L/∂w",
    "Recognize learning rates that are too small, good, or too large",
  ],
  "classic-classifiers": [
    "Classify with k-nearest neighbours, a support vector machine, a decision tree and a random forest, and compare their decision boundaries",
    "Group unlabelled data with k-means, step by step",
    "Turn text and images into bag-of-words vectors and know when classic models beat deep networks",
  ],
  "the-neuron": [
    "Compute a neuron's output from inputs, weights, bias and activation",
    "Read a decision boundary and see how the weights move it",
    "Compare sigmoid, tanh and ReLU",
  ],
  "loss-and-softmax": [
    "Choose a loss for regression and for classification",
    "Turn logits into probabilities with softmax",
    "Compute cross-entropy and keep softmax numerically stable",
  ],
  "multilayer-networks": [
    "Explain why one neuron can't solve XOR",
    "Write a two-layer network as matrix products and count its parameters",
    "Train a network live and watch curved boundaries appear",
  ],
  backpropagation: [
    "Apply the chain rule through a computational graph",
    "Compute every gradient of one neuron by hand",
    "Check gradients numerically",
  ],
  overfitting: [
    "Tell underfitting from overfitting with training and validation error",
    "Use L2 regularization, dropout and early stopping",
    "Explain why more data is the strongest cure",
  ],
  optimizers: [
    "Compare full-batch, mini-batch and stochastic gradient descent",
    "Explain how momentum, RMSProp and Adam change each step",
    "Choose a learning-rate schedule",
  ],
  convolutions: [
    "Slide a kernel over an image and compute a feature map",
    "Compute the output size from kernel size, padding and stride",
    "Explain why convolutions suit images better than dense layers",
  ],
  "filters-and-features": [
    "Apply classic filters: blur, sharpen, Sobel and Laplacian",
    "Explain how HOG, SIFT and Haar features describe images",
    "Contrast handcrafted features with features a CNN learns",
  ],
  "cnn-architectures": [
    "Count the channels and parameters of a convolutional layer",
    "Use pooling to shrink feature maps",
    "Follow the path from LeNet to ResNet and classify a digit you draw",
  ],
  "classification-metrics": [
    "Fill in a confusion matrix and see why accuracy can mislead",
    "Compute precision, recall and F1, and choose between them",
    "Move the decision threshold and read precision-recall and ROC curves",
  ],
  "object-detection": [
    "Describe a detection with a box, a class and a score",
    "Compute IoU and use anchors and sliding windows to search an image",
    "Remove duplicate detections with non-maximum suppression",
  ],
  "two-stage-detectors": [
    "Follow the path from R-CNN to Fast and Faster R-CNN",
    "Generate anchors and decode box offsets as a region proposal network does",
    "Explain RoI pooling, RoIAlign, feature pyramids and Mask R-CNN",
  ],
  "one-stage-detectors": [
    "Read YOLO's grid and output tensor, and find the cell responsible for an object",
    "Explain multi-scale predictions and how focal loss handles easy background",
    "Compare anchor-based, anchor-free and transformer detectors",
  ],
  "choosing-a-detector": [
    "Compare one-stage and two-stage detectors on speed, accuracy, small objects, memory and training effort",
    "Read speed-accuracy charts and a real-time budget in milliseconds",
    "Pick a detector for a concrete job, from a phone app to a medical scanner",
  ],
  "detection-metrics": [
    "Match predictions to ground-truth boxes and label them TP or FP",
    "Build a precision-recall curve and compute AP from ranked detections",
    "Compute mAP@0.5 and COCO mAP@[.5:.95], and read a detector's report",
  ],
  "yolo-family": [
    "Follow the YOLO family through its four eras, from YOLOv1 to YOLO26",
    "Explain anchors and box decoding, anchor-free heads, label assignment and NMS-free detection",
    "Compare YOLO versions on COCO and adapt a model to small objects in a real application",
  ],
  "small-object-detection": [
    "Explain with numbers why small objects are hard: few pixels, stride and downsampling, few positive anchor points, the IoU sensitivity of tiny boxes, and too little context",
    "Compare the main remedies (higher input resolution, a P2 level, tiling with SAHI, label assignment and loss weighting, augmentation, context and super-resolution) on accuracy, speed and memory",
    "Pick a strategy for a concrete job, such as drone footage or surveillance video, and evaluate it with AP on small objects",
  ],
  "oriented-object-detection": [
    "Explain why upright boxes fail on aerial images, with the share of background they include and what happens to NMS on objects parked side by side",
    "Describe an oriented box (center, size, angle or 4 corners), compute a rotated IoU, and see why the angle needs care in training (periodicity, ProbIoU)",
    "Run and train a YOLO-OBB model with Ultralytics, read its label format, and evaluate it on aerial data such as DOTA",
  ],
  "image-segmentation": [
    "Tell semantic, instance and panoptic segmentation apart and pick the right one for a task",
    "Explain how U-Net shrinks and grows an image, and how Mask R-CNN and YOLO-seg add a mask to each box",
    "Measure masks with IoU and the Dice score, and prompt a model such as SAM with a point or a box",
  ],
  "open-vocabulary-detection": [
    "Explain how CLIP puts images and text into one embedding space and classifies by cosine similarity",
    "Compare OWL-ViT, Grounding DINO and YOLO-World on speed, accuracy and how they use the text",
    "Run a zero-shot detector with Hugging Face or Ultralytics and know when to fine-tune a closed-set detector instead",
  ],
  embeddings: [
    "Turn text into tokens and one-hot vectors",
    "Look up embeddings and measure similarity with cosine similarity",
    "Explain word analogies as vector arithmetic",
  ],
  attention: [
    "Explain queries, keys and values",
    "Compute scaled dot-product attention by hand",
    "Describe how attention layers build a transformer",
  ],
  "how-llms-generate": [
    "Split text into tokens with byte-pair encoding",
    "Explain next-token prediction and the generation loop",
    "Control the output with temperature, top-k and top-p",
  ],
  "how-llms-are-trained": [
    "Describe pretraining, instruction tuning and RLHF",
    "Compute the next-token training loss",
    "Recognize hallucinations and ways to reduce them",
  ],
  "python-ml-toolbox": [
    "Work with arrays and tensors: shapes, dtypes, indexing, broadcasting and vectorized code",
    "Load, inspect and clean a table with pandas, and plot it with Matplotlib",
    "Train and evaluate a model with scikit-learn's fit, predict and pipelines",
  ],
  "deep-learning-frameworks": [
    "Say who built PyTorch, TensorFlow and Keras, and where each is used",
    "Read tensors, autograd and a training loop in PyTorch and in Keras",
    "Choose a framework, and move a model between them with ONNX",
  ],
  "opencv-image-processing": [
    "Load images and convert between BGR, RGB, gray and HSV",
    "Resize, rotate and warp images; blur, threshold and clean them with morphology",
    "Find edges, contours and keypoints, and build a small processing pipeline",
  ],
  "computer-vision-libraries": [
    "Pick the right library for each step of a vision project",
    "Prepare data with augmentation, and start from a pretrained model",
    "Know the tools for labelling, evaluation and fast deployment",
  ],
  datasets: [
    "Find datasets and judge them by fit, license, labels and upkeep",
    "Label data in the YOLO, COCO and VOC formats and measure labeller agreement",
    "Split by group to avoid leakage, and audit a dataset before training",
    "Plan, build and document a dataset of your own",
  ],
  transformers: [
    "Explain why a transformer needs positions, and compute the sine and cosine encoding",
    "Follow the shapes through one block and count the weights of a GPT",
    "Tell encoders, decoders and cross-attention apart, and train a small transformer",
  ],
  "vision-transformers": [
    "Turn a picture into patches, tokens and positions",
    "Read an attention map, and know what it does not prove",
    "Choose between a CNN and a vision transformer",
  ],
  gans: [
    "Explain how a generator learns from a discriminator, and compute both losses",
    "Recognise mode collapse and a judge that is too strong",
    "Write a complete GAN in NumPy and read one in PyTorch",
  ],
  "image-generation": [
    "Steer a generator with a label or a picture",
    "Measure generated pictures with the Fréchet distance",
    "Add noise, remove it step by step, and compare diffusion with GANs",
  ],
  "yolo-one-pass": [
    "Follow a photo through the backbone, neck and head of a real YOLO",
    "Compute a receptive field, and say what one cell really uses",
    "Turn the raw numbers of a cell into a box, a score and a class",
  ],
  "yolo-blocks": [
    "Explain Conv, residual, CSP, C2f and SPPF blocks, and count their weights",
    "Read the layer list of YOLOv8, YOLO11, YOLOv12 and YOLO26",
    "Write C2f and SPPF in PyTorch",
  ],
  "yolo-training": [
    "Describe one training step: assignment, three losses, gradient",
    "Explain why 1 − IoU can be stuck, and what GIoU, DIoU and CIoU add",
    "Read a side of a box from 16 probabilities, and train a small YOLO yourself",
  ],
  "yolo-features": [
    "Explain how filters grow out of random numbers",
    "Find out what a feature reacts to, and test whether it is needed",
    "Make and read an occlusion map without falling into its traps",
  ],
  "yolo-experiments": [
    "Stress test a detector with damaged pictures",
    "Plan a fair ablation and decide whether a difference is real",
    "Sort errors, report results honestly, and find the original papers",
  ],
  "one-vs-two-stage": [
    "Follow both kinds of detectors step by step, in use and in training",
    "Say what the second look improves, and what it costs",
    "Compare two detectors fairly, and choose one for a job with reasons",
  ],
};
