// The guide of every interactive demo: what it is for, how to start, and ready-made examples that move its controls.
// The verbs of `steps` are explained in src/components/guide/runSteps.ts. Each `look` was checked against the demo;
// after a change to a demo, press its examples and compare. scripts/check-guides.mjs finds missing guides and bad steps.
import type { DemoGuideData } from "@/components/guide/types";

export const DEMO_GUIDES: Record<string, DemoGuideData> = {
  DatasetExplorer: {
    use: "See what a dataset is: rows are examples, columns are features, and one column is the label to predict.",
    start: "Read one row of the table, find its dot on the plot by hovering over it, then choose other axes.",
    examples: [
      {
        label: "Petals separate the species",
        steps: ["press Shuffle"],
        look: "With the two petal measurements, setosa stands far from the other two species. Shuffle only changes which flowers go to the test set (the hollow dots).",
      },
      {
        label: "Two overlapping features",
        steps: ["set Vertical axis = Sepal length", "set Horizontal axis = Sepal length", "set Vertical axis = Petal width"],
        look: "With sepal length on the horizontal axis, versicolor and virginica share the same range of lengths: this feature alone cannot tell them apart.",
      },
      {
        label: "Half the rows for testing",
        steps: ["set Train/test split = 50"],
        look: "20 flowers are left for training and 20 for testing. The test score gets more reliable, but the model learns from fewer examples.",
      },
    ],
  },
  LinearRegressionDemo: {
    use: "Understand what “best line” means: the one with the smallest total area of the pink squares.",
    start: "Drag a point and watch the line follow. Then switch to Manual and try to match it with the two sliders.",
    examples: [
      {
        label: "One outlier pulls the line",
        steps: ["press Best fit", "tap svg 0.85,0.8"],
        look: "One new point at the bottom right turns the line: the slope falls from 0.46 to 0.25 and the MSE rises from 0.355 to 1.85. Squaring makes far points pull hard.",
      },
      {
        label: "Try to beat the best line",
        steps: ["press Manual", "set Slope w = 0.46", "set Intercept b = 1.3"],
        look: "The sliders are now on the best line. Move either one a little: the MSE only goes up from 0.355.",
      },
      {
        label: "A flat line",
        steps: ["press Manual", "set Slope w = 0", "set Intercept b = 3"],
        look: "A line that ignores x has an MSE of 2.217, six times the best one. The squares show where it is wrong: at both ends.",
      },
    ],
  },
  GradientDescent: {
    use: "Feel how the learning rate decides whether training creeps, arrives or bounces.",
    start: "Set the learning rate, press Step a few times, and compare the weight w with the bottom of the curve.",
    examples: [
      {
        label: "Steps too small",
        steps: ["set Learning rate = 0.02", "press Step x12"],
        look: "After 12 steps the ball is still at w = −2.30, far from the bottom at 1. Nothing is wrong, it is just slow.",
      },
      {
        label: "A good rate",
        steps: ["set Learning rate = 0.6", "press Step x8"],
        look: "8 steps are enough: w = 0.997, almost exactly at the bottom. The steps shrink by themselves because the slope does.",
      },
      {
        label: "Overshooting",
        steps: ["set Learning rate = 1.8", "press Step x8"],
        look: "Every step jumps over the bottom and lands on the other side. It still gets closer, slowly. Set the rate above 2 and it moves away instead.",
      },
      {
        label: "Stuck in the wrong valley",
        steps: ["press Two valleys", "set Learning rate = 0.05", "set Starting point = 3", "press Step x20"],
        look: "The ball settles in the right valley at w ≈ 2.4, although the left one is deeper. The slope only knows the way down from where you are.",
      },
    ],
  },
  ClassifierPlayground: {
    use: "Compare how different classifiers cut the plane into two classes, on data you can edit.",
    start: "Pick a dataset and a model, read the training and test accuracy, then click the plot to add points of your own.",
    examples: [
      {
        label: "k = 1 learns the noise",
        steps: ["press Moons", "press k-NN", "set k, the number = 1", "check Show the 160 test points"],
        look: "Training accuracy is 100 %, test accuracy 89 %. The border bends around single points, and there is a small island for one of them.",
      },
      {
        label: "A line meets a circle",
        steps: ["press Circles", "press Linear SVM"],
        look: "No straight line can cut a circle out: 53 % in training and 51 % on the test points, about the same as guessing.",
      },
      {
        label: "A curve solves it",
        steps: ["press Circles", "press RBF SVM"],
        look: "Same data, with a border that can bend: 94 % on the test points.",
      },
      {
        label: "One tree or many",
        steps: ["press Moons", "press Random forest"],
        look: "25 trees vote. The border is made of steps, because each tree only asks about x or about y. Pale areas are close votes.",
      },
    ],
  },
  KMeansDemo: {
    use: "Watch an algorithm find groups without any labels.",
    start: "Press Step: points first choose their nearest centre, then the centres move to the middle of their points. Repeat.",
    examples: [
      {
        label: "Three clear groups",
        steps: ["press 3 blobs", "press Step x8"],
        look: "It stops after 2 rounds, when no point changes its centre. The curve of squared distances only goes down.",
      },
      {
        label: "Too few centres",
        steps: ["press 4 blobs", "set k, the number = 2", "press Step x10"],
        look: "Two centres for four groups: each one takes two groups. The elbow chart shows why 4 is better: the curve falls until k = 4, then stays flat.",
      },
      {
        label: "A photo in 4 colours",
        steps: ["press Image colours", "set k, the number = 4", "press Step x16"],
        look: "Every pixel is a point, with its colour as coordinates. The 4 centres are the 4 colours of the smaller palette.",
      },
    ],
  },
  BagOfWordsDemo: {
    use: "See how text becomes numbers that a classifier can use, and what gets lost on the way.",
    start: "Edit a sentence and watch its row of counts. Then type a message for the small spam filter at the bottom.",
    examples: [
      {
        label: "Word order is lost",
        steps: ["set Sentence 1 = the dog chased the cat", "set Sentence 3 = the cat chased the dog"],
        look: "Sentences 1 and 3 say opposite things, yet their similarity is 1.00: the counts are equal, and the order is gone.",
      },
      {
        label: "Drop the common words",
        steps: ["press Remove stop words"],
        look: "Without words such as “the” and “on”, the similarity of sentences 1 and 2 falls from 0.75 to 0.33. Only the words with meaning are compared.",
      },
      {
        label: "A normal message",
        steps: ["set Your message = see you at lunch tomorrow"],
        look: "The filter knows lunch and tomorrow from normal messages, so the verdict is ham. It never saw “see”, so it ignores it.",
      },
    ],
  },
  NeuronPlayground: {
    use: "See a single neuron as a classifier: two weights turn its border, the bias moves it.",
    start: "Move one slider at a time. Try to reach 100 % accuracy.",
    examples: [
      {
        label: "A border that works",
        steps: ["set w₁ = 1.5", "set w₂ = 1.5", "set b (bias) = 0"],
        look: "Both weights count the same, so the border runs diagonally between the two groups: 100 %.",
      },
      {
        label: "Only the hours studied",
        steps: ["set w₁ = 2", "set w₂ = 0", "set b (bias) = 0"],
        look: "With w₂ = 0 the neuron ignores sleep and the border is vertical. 96 %: the hours studied explain almost everything here.",
      },
      {
        label: "Move only the bias",
        steps: ["set w₁ = 1.5", "set w₂ = 1.5", "set b (bias) = 2"],
        look: "Same direction, but the bias pushed the border into the purple group: 94 %. The bias moves the line without turning it.",
      },
    ],
  },
  ActivationExplorer: {
    use: "Compare activation functions, and see where each one lets a neuron learn.",
    start: "Pick a function and hover over the plot. The dashed line is the slope, which training uses.",
    examples: [
      {
        label: "Sigmoid goes flat",
        steps: ["press sigmoid"],
        look: "Far to the left and right the curve is flat, so the slope is close to 0 and the neuron hardly learns there. Its best slope is only 0.25, at z = 0.",
      },
      {
        label: "ReLU keeps its slope",
        steps: ["press ReLU"],
        look: "For every positive z the slope is 1, so the signal passes back unchanged. For negative z it is 0.",
      },
      {
        label: "Step has nothing to learn from",
        steps: ["press step"],
        look: "The slope is 0 everywhere, so gradient descent gets no hint. This is why networks with step functions could not be trained this way.",
      },
    ],
  },
  SoftmaxDemo: {
    use: "See how raw scores become probabilities, and how the loss punishes a wrong answer.",
    start: "Move one logit and watch all probabilities change. Click a class to make it the true one.",
    examples: [
      {
        label: "Confident and right",
        steps: ["press Make it confident and right"],
        look: "Cat gets 99.2 %, and the loss is 0.008. Being sure and right costs almost nothing.",
      },
      {
        label: "Confident and wrong",
        steps: ["press Confident and wrong"],
        look: "The model gives dog 98.5 % while the answer is cat: the loss is 6.5. Cross-entropy punishes confident mistakes most.",
      },
      {
        label: "A low temperature",
        steps: ["set Temperature T = 0.3"],
        look: "The same scores, but cat rises from 63.8 % to 96.4 %. A low temperature makes the winner take almost everything.",
      },
      {
        label: "A high temperature",
        steps: ["set Temperature T = 5"],
        look: "Now cat has 32.8 % and fish 18.0 %. A high temperature makes the classes nearly equal, but the order stays the same.",
      },
    ],
  },
  NetworkPlayground: {
    use: "Train a small neural network and watch its border take shape.",
    start: "Pick a dataset, press Play, and watch the colours and the loss. If it gets stuck, add neurons or a layer.",
    examples: [
      {
        label: "A circle, 4 neurons",
        steps: ["press Circle", "press ▶ Play", "wait 6000"],
        look: "In a few seconds the border closes around the inner class, and almost every dot is on the right colour.",
      },
      {
        label: "XOR with no hidden layer",
        steps: ["press XOR", "press Remove a hidden layer", "press ▶ Play", "wait 4000"],
        look: "Without a hidden layer the border is one straight line, so XOR stays unsolved however long you wait.",
      },
      {
        label: "A spiral needs more",
        steps: ["press Spiral", "press Add a hidden layer", "press More neurons in layer 1 x4", "press More neurons in layer 2 x4", "press ▶ Play", "wait 6000"],
        look: "Two layers of 8 neurons bend the border around both arms. It takes longer: watch the loss fall in stages.",
      },
    ],
  },
  BackpropStepper: {
    use: "Follow the numbers of one training step: forward to the loss, then backward to every weight.",
    start: "Press Next step and read the sentence under the graph. Change an input or a weight and go again.",
    examples: [
      {
        label: "The whole pass",
        steps: ["press Next step x11"],
        look: "5 steps forward give the loss 0.054, then the slopes travel back. In the end w₁ grows from 0.500 to 0.541, against its gradient of −0.082.",
      },
      {
        label: "A saturated neuron",
        steps: ["set w₁ = 6", "set y (target) = 0", "press Next step x11"],
        look: "The neuron says 0.999 and the answer is 0: very wrong. Still, w₁ moves only from 6.000 to 5.999, because the sigmoid is flat here.",
      },
      {
        label: "Only the forward pass",
        steps: ["press Next step x5"],
        look: "The prediction is 0.769, the target 1, so the loss is 0.054. This is all a network does when you use it: the backward half is only for training.",
      },
    ],
  },
  OverfittingDemo: {
    use: "Recognize underfitting and overfitting from two numbers: the training and the validation error.",
    start: "Raise the degree one step at a time. Stop when the validation error starts to rise.",
    examples: [
      {
        label: "Too simple",
        steps: ["set Polynomial degree = 1"],
        look: "A straight line misses the shape: both errors are high (0.149 and 0.126). More data would not help, a more flexible model would.",
      },
      {
        label: "Too flexible",
        steps: ["set Polynomial degree = 12"],
        look: "The curve runs through nearly every training point (0.004) but swings between them: the validation error is 1.40, over 300 times larger.",
      },
      {
        label: "Rescued by L2",
        steps: ["set Polynomial degree = 12", "set L2 strength = 3"],
        look: "Same degree, with a small penalty on large weights: the validation error falls from 1.40 to 0.052.",
      },
    ],
  },
  OptimizerRace: {
    use: "Compare four optimizers on the same hill, from the same start.",
    start: "Press Play and watch both the map and the loss chart. Click the map to start somewhere else.",
    examples: [
      {
        label: "A long valley",
        steps: ["press Long valley", "press Step x60"],
        look: "RMSProp (step 47) and momentum (step 60) reach the star. SGD is quick into the valley, then crawls along its flat floor.",
      },
      {
        label: "Too large a step",
        steps: ["press Long valley", "set Learning rate = -0.2", "press Step x30"],
        look: "With a rate of 0.63, plain SGD jumps from wall to wall and flies off: diverged. The other three stay under control.",
      },
      {
        label: "Two minima",
        steps: ["press Two minima", "press Step x60"],
        look: "Only momentum gets to the deeper well: its speed carries it over the ridge. The other three stop in the shallow one.",
      },
    ],
  },
  ConvolutionDemo: {
    use: "See what a convolution computes, one window at a time.",
    start: "Press Step and read the sum under the grids. Then click pixels or kernel numbers to change them.",
    examples: [
      {
        label: "Vertical edges",
        steps: ["press Square", "press Vertical edges", "press Show all"],
        look: "Positive on the left side of the square, negative on the right, 0 inside: this kernel answers only where brightness changes from left to right.",
      },
      {
        label: "Horizontal edges",
        steps: ["press Square", "press Horizontal edges", "press Show all"],
        look: "The same square, but now the top edge is positive and the bottom one negative. The left and right sides are gone.",
      },
      {
        label: "Blur a digit",
        steps: ["press Digit 7", "press Blur", "press Show all"],
        look: "Each output is the mean of 9 pixels, so the sharp strokes of the 7 turn into soft values between 0 and 0.8.",
      },
    ],
  },
  FilterPlayground: {
    use: "Try the classic image filters and see what each one keeps or removes.",
    start: "Pick a kernel and compare the two pictures. Click a pixel to see the 9 products behind it.",
    examples: [
      {
        label: "Find the edges",
        steps: ["press Gradient magnitude"],
        look: "Outlines light up in every direction, and flat areas turn black. This is Sobel x and Sobel y combined.",
      },
      {
        label: "Median against specks",
        steps: ["press Salt and pepper + median"],
        look: "The specks are gone and the edges are still sharp: the median ignores a single extreme pixel.",
      },
      {
        label: "Blur against specks",
        steps: ["press Salt and pepper + Gaussian"],
        look: "The specks are smeared into grey blots, and the edges are soft. An average lets every outlier in.",
      },
      {
        label: "Vertical edges only",
        steps: ["press Sobel x"],
        look: "Vertical edges are strong, horizontal ones disappear. Look at the square: its top and bottom are missing.",
      },
    ],
  },
  HogDemo: {
    use: "See how a shape can be described by the directions of its edges, as detectors did before CNNs.",
    start: "Click a cell on the image and read its histogram: each bar is an edge direction.",
    examples: [
      {
        label: "Dim the light",
        steps: ["set Lighting = 0.3"],
        look: "The votes of the cell fall from 28 to 8.4, although the shape is the same. Raw votes depend on the light.",
      },
      {
        label: "Dim it, then normalize",
        steps: ["set Lighting = 0.3", "check Normalize each cell"],
        look: "Divided by its length, the histogram has about the same bars as in full light. That is why HOG normalizes.",
      },
      {
        label: "Bigger cells",
        steps: ["set Cell size = 16"],
        look: "Cells of 16 × 16 pixels give a much rougher figure: fewer numbers, less detail.",
      },
    ],
  },
  LbpDemo: {
    use: "See a texture code that does not care how bright the photo is.",
    start: "Click a pixel and compare it with its 8 neighbours: as bright or brighter gives 1, darker gives 0.",
    examples: [
      {
        label: "A brighter image",
        steps: ["set Brightness = 30"],
        look: "All grey values went up by 30, and 0 of the 900 codes changed. Only the comparisons count.",
      },
      {
        label: "Less contrast",
        steps: ["set Contrast = 0.5"],
        look: "The stripes are weaker (140 and 100 instead of 160 and 80), but the code of the pixel is still 199.",
      },
      {
        label: "Look at a dot",
        steps: ["tap svg 0.3,0.8"],
        look: "Here all neighbours are equal to the centre, so all 8 bits are 1: code 255, a flat spot.",
      },
    ],
  },
  IntegralImageDemo: {
    use: "Add up any rectangle of pixels with 4 look-ups, the trick behind fast face detection.",
    start: "Drag across the left grid. Compare the long sum with the short one on the right.",
    examples: [
      {
        label: "2 pixels",
        steps: ["press 2 pixels"],
        look: "For 2 pixels the direct sum needs 1 addition and the table 3. For tiny areas the trick does not pay.",
      },
      {
        label: "The whole image",
        steps: ["press Whole image"],
        look: "48 pixels: 47 additions one by one, still only 3 with the table. The cost does not depend on the size.",
      },
      {
        label: "Other numbers",
        steps: ["press New numbers"],
        look: "New numbers, and both ways still give the same answer, 57 for this rectangle.",
      },
    ],
  },
  PoolingDemo: {
    use: "See how a feature map shrinks and which numbers survive.",
    start: "Press Step, then compare Max with Average on the same window.",
    examples: [
      {
        label: "Keep the largest",
        steps: ["press Max", "press Show all"],
        look: "Every 2 × 2 block keeps its largest number. 8 × 8 becomes 4 × 4: a quarter of the values, the strongest ones.",
      },
      {
        label: "Keep the average",
        steps: ["press Average", "press Show all"],
        look: "The same blocks, now averaged. The first one gives 5 instead of 9: strong answers are diluted by their neighbours.",
      },
      {
        label: "Overlapping windows",
        steps: ["press 3×3", "press 1", "press Show all"],
        look: "3 × 3 windows that move by 1 give 6 × 6. A strong number now shows up in several outputs, so there are many 9s.",
      },
    ],
  },
  DigitClassifier: {
    use: "Let a small CNN read your handwriting, and look inside its layers.",
    start: "Draw a digit that fills most of the black box. The bars show the probability of each digit.",
    examples: [
      {
        label: "Read a handwritten digit",
        steps: ["press Try an example"],
        look: "A real handwritten digit it never trained on. Look at the maps of layer 1: some respond to horizontal strokes, others to vertical ones.",
      },
    ],
  },
  SeparableConvDemo: {
    use: "See why networks for phones split a convolution in two steps.",
    start: "Change the kernel size and the number of channels, and read the ratio at the bottom.",
    examples: [
      {
        label: "A typical layer",
        steps: ["press 3 × 3", "set Input channels = 256", "set Output channels = 256"],
        look: "With 256 channels in and out, the separable layer needs 8.7 times fewer multiplications for the same output size.",
      },
      {
        label: "A large kernel",
        steps: ["press 7 × 7"],
        look: "With a 7 × 7 kernel the saving grows to 27.8 times: large kernels gain most.",
      },
      {
        label: "Only one output channel",
        steps: ["set Output channels = 1"],
        look: "With one output channel there is nothing to share, and the separable layer even costs a little more (ratio 1.11).",
      },
    ],
  },
  ConfusionMatrixDemo: {
    use: "Learn to read precision and recall, and choose a threshold on purpose.",
    start: "Drag the threshold. Watch which images change side and what happens to the two scores.",
    examples: [
      {
        label: "Miss no cat",
        steps: ["set Threshold t = 0.3"],
        look: "At 0.30 all 20 cats are found (recall 1.00), and 7 other animals are flagged too (precision 0.74). Good when a miss is expensive.",
      },
      {
        label: "Raise no false alarm",
        steps: ["set Threshold t = 0.8"],
        look: "At 0.80 no other animal is flagged (precision 1.00), but only 2 of the 20 cats are found (recall 0.10).",
      },
      {
        label: "Accuracy misleads",
        steps: ["press Rare positives", "press Always say no"],
        look: "Only 4 of 40 images are cats, and the model always says no. Accuracy is 90 %, and it finds none of them. Look at recall.",
      },
    ],
  },
  IouNmsDemo: {
    use: "Learn how the overlap of two boxes is measured, and how duplicates are removed with it.",
    start: "Drag the pink box over the green one and watch the IoU. Then open tab 2 and press Step.",
    examples: [
      {
        label: "A box inside a box",
        steps: ["press Inside"],
        look: "The small box lies completely inside the object, yet its IoU is only 0.25: it misses three quarters of the area.",
      },
      {
        label: "Two boxes that touch",
        steps: ["press Touching"],
        look: "The boxes share an edge but no area, so the IoU is 0. Being close does not count.",
      },
      {
        label: "Remove the duplicates",
        steps: ["press 2. Non-maximum suppression", "press Show result"],
        look: "13 boxes become 3, one per car, in 3 rounds. Each round keeps the best box left and removes those that overlap it too much.",
      },
    ],
  },
  DetectorPipelines: {
    use: "See the difference between a detector that looks twice and one that looks once.",
    start: "Press Step and compare the two sides at each stage.",
    examples: [
      {
        label: "Run both to the end",
        steps: ["press Step x5"],
        look: "Both find the same 3 objects. The two-stage detector ran its second part on 16 regions, the one-stage detector made a single pass and finished after step 3.",
      },
      {
        label: "Stop at the proposals",
        steps: ["press Step x2"],
        look: "At step 2 the left side only has 16 places worth a look, without names. The right side already has boxes and classes for every cell.",
      },
    ],
  },
  AnchorsDemo: {
    use: "See how a detector turns thousands of fixed boxes into training examples.",
    start: "Click a place in the image and pick one of its 9 anchors in the table.",
    examples: [
      {
        label: "Move the anchor onto the car",
        steps: ["press ▶ Apply the ideal offsets"],
        look: "Four small offsets move and stretch the anchor onto the car: the IoU grows from 0.83 to 1.00. The network learns to predict these four numbers.",
      },
      {
        label: "Every positive anchor",
        steps: ["press Show all positive anchors"],
        look: "Only 7 of the 3,024 anchors are positive, 2,831 are background. This imbalance is why sampling and the focal loss exist.",
      },
      {
        label: "Stricter labels",
        steps: ["set Positive if = 0.85", "press Show all positive anchors"],
        look: "With the limit at 0.85 no anchor is good enough by itself. The best one of each object stays positive anyway, so no object is left out.",
      },
    ],
  },
  RoiAlignDemo: {
    use: "See why rounding a region to whole cells hurts, and how RoIAlign avoids it.",
    start: "Drag the region and compare the dashed line (where it really is) with the amber one (rounded).",
    examples: [
      {
        label: "Rounding moves the region",
        steps: ["press Lesson example"],
        look: "Left, the region is rounded to whole cells: the red area is gained or lost. Right, RoIAlign samples at the exact position.",
      },
      {
        label: "On the grid",
        steps: ["press On the grid"],
        look: "When the region already lies on the grid, rounding changes nothing: IoU 1.00. This is the lucky case.",
      },
      {
        label: "A small region",
        steps: ["press Small region"],
        look: "For a small object rounding is a disaster: the rounded region has an IoU of only 0.40 with the real one.",
      },
    ],
  },
  YoloGridDemo: {
    use: "Follow how YOLO goes from a grid of cells to a few final boxes.",
    start: "Click through the four stages from left to right, then click a cell to read its numbers.",
    examples: [
      {
        label: "From grid to answer",
        steps: ["press 4. NMS"],
        look: "98 boxes shrink to 5 above the threshold and to 4 after NMS. Look at the dog: it is called person, because the two share one cell, and a cell has one class.",
      },
      {
        label: "A finer grid",
        steps: ["set Grid size = 13", "press 4. NMS"],
        look: "With 13 × 13 cells the person and the dog fall into different cells, and both get the right label. The price: 5,070 numbers instead of 1,470.",
      },
      {
        label: "Every box it predicts",
        steps: ["press 2. All boxes"],
        look: "All 98 boxes at once. Most are faint, because most cells hold no object and say so.",
      },
    ],
  },
  MultiScaleDemo: {
    use: "See why detectors predict on several feature maps at once.",
    start: "Pick an object, then switch the levels on and off and read the table.",
    examples: [
      {
        label: "A person on a coarse map",
        steps: ["press small person", "press stride 32"],
        look: "At stride 32 the person is half a cell wide. The best anchor there has an IoU of 0.03, so this level cannot find it.",
      },
      {
        label: "The person comes closer",
        steps: ["press small person", "set Size of = 2.5", "press stride 8"],
        look: "2.5 times larger, the person moves to stride 16, where the 64-pixel anchors now fit best (IoU 0.72).",
      },
      {
        label: "The large car",
        steps: ["press large car", "press stride 32"],
        look: "The large car fits the coarse map best (IoU 0.78). On the fine map its anchors are far too small (0.05).",
      },
    ],
  },
  FocalLossDemo: {
    use: "See how the focal loss stops easy background from drowning the few real objects.",
    start: "Move γ and compare the two bars at the bottom: who makes up the loss?",
    examples: [
      {
        label: "Plain cross-entropy",
        steps: ["press γ = 0, α = 0.5"],
        look: "With γ = 0 both losses behave the same: 90 % of the loss comes from background the network already gets right.",
      },
      {
        label: "Stronger focus",
        steps: ["set γ = 5"],
        look: "With γ = 5 the easy examples almost vanish: under 1 % of the loss. Too much of this, and the network stops learning from them at all.",
      },
      {
        label: "Ten times more background",
        steps: ["set Easy background examples = 5"],
        look: "With 100,000 easy boxes, cross-entropy is 99 % background. The focal loss resists longer, but here it reaches 77 % too.",
      },
    ],
  },
  SpeedAccuracyExplorer: {
    use: "Compare detectors by the two numbers that matter in practice: how good and how fast.",
    start: "Hover over a dot. Up is more accurate, right is faster, and the dashed line is live video.",
    examples: [
      {
        label: "The first R-CNN",
        steps: ["press R-CNN"],
        look: "58.5 % mAP at 13 seconds per image: it ran a CNN on about 2,000 regions, one by one.",
      },
      {
        label: "Fast enough for video",
        steps: ["press YOLOv2"],
        look: "76.8 % mAP at 67 images per second, 871 times as fast as R-CNN and more accurate.",
      },
      {
        label: "The COCO results",
        steps: ["press COCO: AP"],
        look: "A harder dataset and a stricter score. Do not compare these numbers with the VOC tab: the same model scores lower here.",
      },
    ],
  },
  RealTimeBudgetDemo: {
    use: "Check whether a detector keeps up with a camera, before you build it.",
    start: "Choose the camera rate, then enter the times you measured for each stage.",
    examples: [
      {
        label: "A two-stage model",
        steps: ["press Example: Two-stage model"],
        look: "60 ms for the model alone, with 33 ms per frame available: 20 of 30 frames per second are skipped.",
      },
      {
        label: "A crowded scene",
        steps: ["set Objects in the scene = 100"],
        look: "The model did not change, but NMS on 100 objects takes 50 ms. A detector can be fast in tests and slow in a crowd.",
      },
      {
        label: "The same crowd, no NMS",
        steps: ["set Objects in the scene = 100", "press One-to-one head"],
        look: "A head with one box per object needs no NMS: 15 ms again, and the crowd no longer matters.",
      },
      {
        label: "A small board",
        steps: ["press Example: Small model on an embedded board"],
        look: "38 ms is only a little over the 33 ms budget, and still every second frame is lost. Try running the stages in parallel.",
      },
    ],
  },
  DetectorChooser: {
    use: "Get a first idea of which detector to test for your job, with the reasons.",
    start: "Pick the example job closest to yours, then change the answers that differ.",
    examples: [
      {
        label: "Emergency braking",
        steps: ["press Emergency braking camera"],
        look: "Live video on a small board: the YOLO family leads with +10. Read the reasons next to the points.",
      },
      {
        label: "Medical images",
        steps: ["press Medical images, offline"],
        look: "Offline, few images and masks needed: Mask R-CNN comes first (+6), just before YOLO (+5). A close result means: test both.",
      },
      {
        label: "Drone traffic",
        steps: ["press Drone traffic monitoring"],
        look: "YOLO again, but look at the second reason: small objects need a larger input or an extra level.",
      },
    ],
  },
  ApCalculatorDemo: {
    use: "Compute the score that every detection paper reports, box by box.",
    start: "Press Step to judge the boxes from the highest score down. Watch the curve grow on the right.",
    examples: [
      {
        label: "Grade every box",
        steps: ["press Show all"],
        look: "All 6 cars are found, with 4 false alarms: AP 0.90. Box 4 lies on a real car but is wrong anyway, because the car was already taken.",
      },
      {
        label: "Ask for tighter boxes",
        steps: ["set IoU threshold = 0.75", "press Show all"],
        look: "The same boxes, asked for an IoU of 0.75: only 4 still count, and AP drops to 0.57. The detector finds cars but draws loose boxes.",
      },
      {
        label: "The person class",
        steps: ["press Person", "press Show all"],
        look: "The first three boxes are right, so AP is 1.00. The two false alarms come after them and cost nothing.",
      },
    ],
  },
  TaskAlignedDemo: {
    use: "See how modern YOLO versions choose which points learn from which object.",
    start: "Hover over the coloured squares, then change α, β and k and watch the ringed points move.",
    examples: [
      {
        label: "Trust the box less",
        steps: ["press β = 1"],
        look: "With β = 1 more points count as good: the 10 positives of the small object are worth 6.4 instead of 2.1.",
      },
      {
        label: "Fewer teachers",
        steps: ["set k (positives = 3"],
        look: "Only 3 points teach each object: 1.6 for the small one, 2.9 for the large one. Fast, but little signal.",
      },
      {
        label: "More teachers",
        steps: ["set k (positives = 20"],
        look: "The large object now has 20 teachers. The small one has only 16 points in all, and the extra ones add almost nothing (2.12).",
      },
    ],
  },
  MosaicDemo: {
    use: "See how four images become one training image, with labels that stay correct.",
    start: "Drag the centre point and watch the boxes at the seams.",
    examples: [
      {
        label: "Move the seam",
        steps: ["set Centre x = 90", "set Centre y = 230"],
        look: "The seam moved: 5 boxes stay whole, 1 is cut (dashed) and 4 are dropped because too little of them is left.",
      },
      {
        label: "Four other scenes",
        steps: ["press Shuffle"],
        look: "Other scenes at other sizes. 6 of the 10 boxes are cut: the network learns to recognize objects it sees only in part.",
      },
    ],
  },
  YoloTimelineExplorer: {
    use: "Find your way through ten years of YOLO versions.",
    start: "Read the timeline from the top, or go straight to Compare with two versions you know.",
    examples: [
      {
        label: "The COCO charts",
        steps: ["press COCO charts"],
        look: "Left: accuracy grows year after year. Right: newer small models are better at about the same size.",
      },
      {
        label: "Two versions side by side",
        steps: ["press Compare two versions"],
        look: "YOLOv8 next to YOLO26. Change either list to compare the version you use with the one you consider.",
      },
      {
        label: "The newest era",
        steps: ["press Attention and end-to-end"],
        look: "The latest versions bring attention into the network and drop NMS at the end.",
      },
    ],
  },
  ShrinkingObjectDemo: {
    use: "See what is left of a small object after each layer of a network.",
    start: "Make the car smaller and follow it through the strides 8, 16 and 32.",
    examples: [
      {
        label: "A tiny car",
        steps: ["set Car size = 16"],
        look: "At stride 32 the car is half a cell wide, and no prediction point falls inside it. That level cannot see it.",
      },
      {
        label: "Then resize the frame",
        steps: ["set Car size = 48", "press Resized to 640"],
        look: "The car was 48 pixels wide in the camera frame. After resizing to 640 it is 16, and stride 32 loses it. The camera saw it, the network does not.",
      },
      {
        label: "The same error on a small box",
        steps: ["set Car size = 16", "set Predicted box shifted = 4"],
        look: "An error of 4 pixels gives an IoU of 0.60 here, and 0.94 on a 128-pixel box. Small objects forgive nothing.",
      },
    ],
  },
  TilingDemo: {
    use: "See how cutting a large image into tiles finds small objects, and what it costs.",
    start: "Choose a tile size and an overlap. Read the number of objects found and the time per frame.",
    examples: [
      {
        label: "No overlap",
        steps: ["set Overlap = 0"],
        look: "Without overlap, 4 objects are cut by a tile edge and lost: 41 of 52 instead of 45.",
      },
      {
        label: "Smaller tiles",
        steps: ["press 320"],
        look: "Tiles of 320 pixels find all 52 objects, with 33 runs per frame: 264 ms instead of 72.",
      },
      {
        label: "Merge the duplicates",
        steps: ["press After merging"],
        look: "21 duplicates shrink to 1. Tiles that overlap see the same object twice, so merging is part of the method.",
      },
    ],
  },
  SmallObjectStrategyDemo: {
    use: "Find out what to try first when your detector misses small objects.",
    start: "Pick an example job or answer the questions. The first card is the first thing to test.",
    examples: [
      {
        label: "Search and rescue drone",
        steps: ["press Drone search and rescue"],
        look: "In a 4K frame resized to 640 the person is 1.7 pixels wide. Tiling comes first, although it is slow on a drone.",
      },
      {
        label: "Counting ships",
        steps: ["press Satellite ship counting"],
        look: "The same tiny size, but there is no hurry: tiling gets +7, because offline work can afford one run per tile.",
      },
      {
        label: "Circuit boards",
        steps: ["press PCB defect inspection"],
        look: "Tiling first again. In third place come augmentation tricks, because there are few labelled images.",
      },
    ],
  },
  OrientedBoxDemo: {
    use: "See what an oriented box saves compared with an upright one, and how it is written in a label file.",
    start: "Turn the angle slider and compare the solid box with the dashed one.",
    examples: [
      {
        label: "Turn it to 45°",
        steps: ["set Angle = 45"],
        look: "At 45° the upright box is worst: 68 % of it is background.",
      },
      {
        label: "Lay it flat",
        steps: ["set Angle = 0"],
        look: "At 0° both boxes are the same, with no background at all. Oriented boxes only help when objects are turned.",
      },
      {
        label: "A plane",
        steps: ["press Plane"],
        look: "The same box, now around a plane. The numbers are equal, but wings and tail leave empty corners even in an oriented box.",
      },
    ],
  },
  RotatedNmsDemo: {
    use: "See why upright boxes lose ships that lie side by side.",
    start: "Choose a box type, press Run NMS, and count the ships that are left.",
    examples: [
      {
        label: "Upright boxes",
        steps: ["press Upright boxes", "press Run NMS"],
        look: "Only 3 of 6 ships survive. The upright boxes of neighbours overlap by more than 0.5, so NMS takes them for duplicates.",
      },
      {
        label: "Rotated boxes",
        steps: ["press Rotated boxes", "press Run NMS"],
        look: "All 6 ships are found: the rotated boxes of neighbours do not overlap at all.",
      },
      {
        label: "Upright, higher limit",
        steps: ["press Upright boxes", "set IoU threshold = 0.6", "press Run NMS"],
        look: "A limit of 0.6 saves all 6 as well, but only just: the neighbours overlap by 0.594. A denser harbour would break it again.",
      },
    ],
  },
  AerialObbDemo: {
    use: "Compare upright and oriented labels on a view from above.",
    start: "Switch the box type, then hover over a box to read its label line.",
    examples: [
      {
        label: "Oriented boxes",
        steps: ["press Oriented boxes"],
        look: "Background inside the boxes falls from 69.9 % to 41.7 %. Vehicles and ships gain most, tanks gain nothing because they are round.",
      },
      {
        label: "Upright boxes",
        steps: ["press Upright boxes"],
        look: "69.9 % of the area inside these boxes is not object. Look at the ships: their boxes cover each other.",
      },
    ],
  },
  SegmentationTypesDemo: {
    use: "Tell apart the four answers a vision model can give about the same scene.",
    start: "Go through the buttons from left to right and hover over the two cars each time.",
    examples: [
      {
        label: "Semantic",
        steps: ["press Semantic"],
        look: "Every pixel has a class, but the two cars are one region: you cannot count them.",
      },
      {
        label: "Instance",
        steps: ["press Instance"],
        look: "Every car and every person has its own colour. Road and sky get no label.",
      },
      {
        label: "Panoptic",
        steps: ["press Panoptic"],
        look: "Both at once: every pixel has a class, and cars and people also have a number.",
      },
    ],
  },
  MaskMetricsDemo: {
    use: "Learn how masks are graded, and why pixel accuracy hides mistakes.",
    start: "Paint on the grid with the mouse and watch the three scores.",
    examples: [
      {
        label: "One column off",
        steps: ["press Shifted"],
        look: "One column off costs a lot in IoU (0.667), little in Dice (0.800) and almost nothing in accuracy (93.1 %).",
      },
      {
        label: "A small object missed",
        steps: ["press Small object missed"],
        look: "The object is missed completely: IoU 0, Dice 0. Pixel accuracy still says 95.1 %, because most pixels are background.",
      },
      {
        label: "Too big",
        steps: ["press Too big"],
        look: "Every pixel of the object is found, but 24 extra ones bring the IoU down to 0.51.",
      },
    ],
  },
  PromptSegmentDemo: {
    use: "Try how you guide a segmentation model with clicks instead of labels.",
    start: "Click an object and compare the three candidate masks. Fix a mistake with a not-object point.",
    examples: [
      {
        label: "A tolerant mask grows",
        steps: ["set Colour tolerance = 90", "press medium"],
        look: "With a higher tolerance the mask grows from the blue shirt to the trousers: 719 to 1,208 pixels. Both can be what you meant.",
      },
      {
        label: "Another object",
        steps: ["press Clear", "tap svg 0.68,0.8"],
        look: "One click on the ball. The medium mask covers most of the ball but misses its dark edge; the large one spills over the floor and gets a score of 0.06.",
      },
      {
        label: "The large candidate",
        steps: ["press large"],
        look: "The large candidate takes shirt and trousers together. A single click is ambiguous, so the model offers several answers.",
      },
    ],
  },
  ClipMatchDemo: {
    use: "See how images are matched with words, so new classes need no training.",
    start: "Click an image, then add or remove prompts and watch its probabilities.",
    examples: [
      {
        label: "Give it the right word",
        steps: ["press + truck"],
        look: "The truck image went to car with 91 % because truck was not on the list. With the right word it moves to truck: 71 %.",
      },
      {
        label: "A word it does not know",
        steps: ["press + forklift"],
        look: "The toy encoder has never seen this word, so it matches nothing. The real CLIP knows almost any word.",
      },
      {
        label: "A high temperature",
        steps: ["set Temperature = 1"],
        look: "At temperature 1 car leads with only 29 %. The order is the same, the confidence is gone.",
      },
    ],
  },
  OpenVocabDetectDemo: {
    use: "Try a detector that finds what you type.",
    start: "Type class names separated by commas, or pick a ready-made list. Then move the score threshold.",
    examples: [
      {
        label: "One wider word",
        steps: ["press bag"],
        look: "One word finds both the backpack (0.78) and the suitcase (0.70), but no longer tells them apart.",
      },
      {
        label: "Something not in the scene",
        steps: ["press cat"],
        look: "There is no cat, yet the dog is reported as cat with 0.64. The detector picks the best of the words you give it, so add “dog” as well.",
      },
      {
        label: "An unknown word",
        steps: ["press umbrella"],
        look: "Nothing is found, because the toy encoder does not know the word. No error, just an empty answer: check your prompts.",
      },
    ],
  },
  EmbeddingExplorer: {
    use: "See words as points: similar meanings lie close together.",
    start: "Click a word for its nearest neighbours. Under the map, change the words in king − man + woman and see where you land.",
    examples: [
      {
        label: "Neighbours of king",
        steps: ["press king"],
        look: "The closest words are prince (0.93), man and boy. Look at its largest numbers to see why: living, royal, male.",
      },
      {
        label: "Neighbours of Paris",
        steps: ["press Places", "press Paris"],
        look: "First come other capitals (Berlin, Bucharest, Rome), then France and Germany. Nobody sorted them: the numbers did.",
      },
      {
        label: "Only the verbs",
        steps: ["press Verbs"],
        look: "Walk and run, swim and swam lie close. Even the step from present to past goes in about the same direction.",
      },
    ],
  },
  AttentionDemo: {
    use: "See which words a word looks at when a transformer reads a sentence.",
    start: "Hover over a word in the top row. Thicker lines mean more attention.",
    examples: [
      {
        label: "Who is it?",
        steps: ["press Who is it?"],
        look: "“it” looks at “animal” with 93 %, not at the street: this head has learned what the pronoun stands for.",
      },
      {
        label: "What does he mean?",
        steps: ["press Maria gave", "press Show attention for he"],
        look: "“he” looks at “Ion” with 94 %, although Maria comes first in the sentence.",
      },
      {
        label: "The previous word",
        steps: ["press Previous word"],
        look: "Another head with another job: every word looks at the one before it. A transformer runs many such heads at once.",
      },
    ],
  },
  AttentionMath: {
    use: "Follow the attention formula with real numbers, one line at a time.",
    start: "Drag the query q towards a key and watch that key's score and weight grow.",
    examples: [
      {
        label: "Make \"cat\" win",
        steps: ["press Make token 2 most relevant"],
        look: "The query now points the same way as k₂. Its weight is 0.97, so the output lands almost exactly on the value of “cat”.",
      },
    ],
  },
  TokenizerDemo: {
    use: "See how a language model cuts text into pieces before it reads it.",
    start: "Move the slider from 0 upwards and watch letters join into words. Then type your own text.",
    examples: [
      {
        label: "No merges",
        steps: ["set Number of merges = 0"],
        look: "50 characters, 50 tokens: every letter on its own.",
      },
      {
        label: "All 300 merges",
        steps: ["set Number of merges = 300"],
        look: "The same sentence needs only 13 tokens: “machine” and “learning” are now one piece each.",
      },
      {
        label: "Letters it has not seen",
        steps: ["press Grüße"],
        look: "16 characters need 21 tokens. Letters it did not learn fall apart into bytes, so some languages cost more tokens.",
      },
    ],
  },
  NextTokenDemo: {
    use: "Watch a tiny language model write, and see how the settings change its style.",
    start: "Press Next token a few times and read the bars. Then change the temperature.",
    examples: [
      {
        label: "Always the likeliest",
        steps: ["press Greedy"],
        look: "Always taking the likeliest word ends in a loop: “The cat is happy.” again and again.",
      },
      {
        label: "A cold model",
        steps: ["set Temperature = 0.2", "press Generate 20"],
        look: "At 0.2 it takes safe words and writes correct, rather plain sentences.",
      },
      {
        label: "A hot model",
        steps: ["set Temperature = 2", "press Generate 20"],
        look: "At 2.0 unlikely words get a chance, and the sentences fall apart.",
      },
    ],
  },
  LlmTrainingStages: {
    use: "See what each training stage adds to a language model.",
    start: "Keep one prompt and go through the three stages from left to right.",
    examples: [
      {
        label: "A base model",
        steps: ["press After pretraining", "press What is the capital of Atlantis?"],
        look: "It does not answer. It continues with more quiz questions, because that is how such a page would go on.",
      },
      {
        label: "After examples",
        steps: ["press After instruction tuning", "press What is the capital of Atlantis?"],
        look: "Now it answers, with an invented capital, a date and a king. It learned the form of an answer, not when to doubt.",
      },
      {
        label: "After feedback",
        steps: ["press After RLHF", "press What is the capital of Atlantis?"],
        look: "It says that Atlantis is a legend. People ranked honest answers higher, and the model learned from that.",
      },
    ],
  },
  TensorShapesDemo: {
    use: "Get used to shapes, the cause of most errors in deep learning code.",
    start: "Pick an object and read its shape aloud: images, rows, columns, channels.",
    examples: [
      {
        label: "A batch of images",
        steps: ["press Batch of images"],
        look: "The shape gets a fourth number in front: (2, 4, 5, 3) means 2 images of 4 rows, 5 columns and 3 channels.",
      },
      {
        label: "Floats take more room",
        steps: ["press Color image", "press float32"],
        look: "The same 60 numbers take 240 bytes instead of 60. Networks need decimals, and pay for them with memory.",
      },
      {
        label: "Pick one channel",
        steps: ["press Color image", "press x[:, :, 0]"],
        look: "Fixing the last axis takes the red channel: the shape goes from (4, 5, 3) to (4, 5).",
      },
    ],
  },
  BroadcastingDemo: {
    use: "See when NumPy stretches an array by itself, and when it refuses.",
    start: "Pick two shapes and read the table from the right: equal or 1 is fine, anything else is an error.",
    examples: [
      {
        label: "A column meets a row",
        steps: ["press (3, 1) + (1, 4)"],
        look: "A column of 3 and a row of 4 give a full 3 × 4 table: both are stretched.",
      },
      {
        label: "An error",
        steps: ["press (3, 4) + (3,)"],
        look: "4 columns meet 3 numbers, and neither is 1. NumPy raises an error instead of guessing that you meant the rows.",
      },
      {
        label: "The same, repaired",
        steps: ["press (3, 4) + (3, 1)"],
        look: "As a column, (3, 1), the same numbers fit: one per row, stretched over 4 columns.",
      },
    ],
  },
  FrameworkCompare: {
    use: "Read the same task in PyTorch, Keras and NumPy side by side.",
    start: "Pick a task you know in one library and find it in the others. Equal colours do the same job.",
    examples: [
      {
        label: "Compute gradients",
        steps: ["press Gradients"],
        look: "All three get 20. PyTorch and TensorFlow work the slope out by themselves, in NumPy you write it by hand.",
      },
      {
        label: "Train a model",
        steps: ["press Train"],
        look: "PyTorch shows the five steps of training, Keras hides them behind fit().",
      },
      {
        label: "Define a model",
        steps: ["press Define a model"],
        look: "The same network, 784 to 128 to 10, three times. In NumPy you see the weights that the libraries create for you.",
      },
    ],
  },
  TrainingLoopDemo: {
    use: "Learn the five lines that every PyTorch training loop repeats.",
    start: "Press Step and watch which line runs and which number changes.",
    examples: [
      {
        label: "One full iteration",
        steps: ["press Whole iteration"],
        look: "After one round the line has moved from y = 0 to y = 0.55x + 0.19. The best line is 2.12x + 1.00.",
      },
      {
        label: "Forget to clear the gradients",
        steps: ["check Forget zero_grad", "press Whole iteration x20"],
        look: "After 20 rounds the loss is still 4.6. Old gradients pile up, and the line swings around the answer instead of settling.",
      },
      {
        label: "Too large a rate",
        steps: ["set Learning rate = 0.9", "press Whole iteration x12"],
        look: "With a rate of 0.9 every step overshoots more than the last: after 12 rounds the loss is almost 5,000.",
      },
      {
        label: "Train to the end",
        steps: ["press Whole iteration x40"],
        look: "After 40 rounds the line is on the best one and the loss is 0.140, the lowest this data allows.",
      },
    ],
  },
  ColorSpaceDemo: {
    use: "Learn to select objects by colour, whatever the light.",
    start: "Click a fruit in the photo, then widen or narrow the range until only it is left.",
    examples: [
      {
        label: "Select the green",
        steps: ["set Hue H = 60"],
        look: "Hue 60 is green in OpenCV, and only the green fruit stays. Note the scale: 0 to 179, not 0 to 360.",
      },
      {
        label: "A loose range",
        steps: ["set Hue H = 15", "set Hue tolerance = 40"],
        look: "A range of ±40 around orange lets in the red, orange, yellow, green and pink fruits. Too wide is as useless as too narrow.",
      },
      {
        label: "Lose the shadows",
        steps: ["set Minimum value = 200"],
        look: "Asking for bright pixels only cuts off the dark side of the red fruits. The hue was right, the limit on V was not.",
      },
    ],
  },
  MorphologyDemo: {
    use: "Clean up a black-and-white mask: remove specks, fill holes, draw outlines.",
    start: "Pick an operation and compare the two grids. Press Step to watch the kernel move.",
    examples: [
      {
        label: "Remove the specks",
        steps: ["press Open"],
        look: "Open deletes the single specks, the thin line and the bridge: 172 white pixels become 149. The big shapes keep their size.",
      },
      {
        label: "Fill the holes",
        steps: ["press Close"],
        look: "Close fills the small holes: 38 pixels turn white. It also joins shapes that almost touch, which you may not want.",
      },
      {
        label: "Draw the outline",
        steps: ["press Gradient", "press ellipse"],
        look: "Dilation minus erosion leaves a band along every outline.",
      },
    ],
  },
  GeometryDemo: {
    use: "Straighten a photo of a page, as scanner apps do.",
    start: "Drag the four coloured corners onto the corners of the sheet, in order.",
    examples: [
      {
        label: "Straighten the page",
        steps: ["press Snap to the paper"],
        look: "With the corners in place, the page on the right is straight and readable. The matrix below holds the whole correction in 9 numbers.",
      },
    ],
  },
  OpenCvLab: {
    use: "Build a small image-processing pipeline and take its Python code with you.",
    start: "Start from a ready-made one, click a step to see its result, then change or remove steps.",
    examples: [
      {
        label: "Count the objects",
        steps: ["press Count the objects"],
        look: "12 objects found: 9 coins and 3 other shapes. Click step 3 to see the black-and-white picture they come from.",
      },
      {
        label: "The same with one threshold",
        steps: ["press Otsu only"],
        look: "With a single threshold for the whole photo only 10 are found: the two in the dark corner at the bottom left are lost.",
      },
      {
        label: "Read a document",
        steps: ["press Scan the text"],
        look: "The shadow on the paper disappears, because each area gets its own threshold.",
      },
    ],
  },
  CvStackExplorer: {
    use: "Find the library for your computer vision task, with install command and example.",
    start: "Pick your task first, then the stage you are at. Open an example to see typical code.",
    examples: [
      {
        label: "Read text in images",
        steps: ["press 🔤 Reading text"],
        look: "5 libraries for reading text, among them Tesseract for printed pages and EasyOCR for photos.",
      },
      {
        label: "Run on a phone",
        steps: ["press 📱 Deployment"],
        look: "9 libraries that take a trained model to a phone or a small board.",
      },
      {
        label: "Label the data",
        steps: ["press 📦 Object detection", "press 1 Collect"],
        look: "4 tools for drawing and storing the labels of a detection project.",
      },
    ],
  },
  AugmentationDemo: {
    use: "See which changes give useful extra training images, and which ones ruin the label.",
    start: "Tick one transform at a time and read the note under the pictures.",
    examples: [
      {
        label: "A flip that breaks the label",
        steps: ["press Digit 6", "check Vertical flip"],
        look: "Flipped both ways, the 6 has become a 9, and the label still says 6. The network would learn a mistake.",
      },
      {
        label: "Forget to move the box",
        steps: ["check Horizontal flip", "check Show the box"],
        look: "The car moved, the dashed red box did not. If you flip the image and forget the box, every label is wrong.",
      },
      {
        label: "Mirrored text",
        steps: ["press Sign with text", "check Horizontal flip"],
        look: "Mirrored letters are not letters any more. For text, leave flips out.",
      },
    ],
  },
  AnnotationFormatDemo: {
    use: "Compare the three common label formats and learn to spot a wrong file.",
    start: "Drag the box and watch the three files change. Then pick a mistake.",
    examples: [
      {
        label: "Forgot to normalise",
        steps: ["press Forgot to normalise"],
        look: "The YOLO file holds pixels instead of fractions, so the boxes land far outside the image: IoU 0.",
      },
      {
        label: "Corners read as a size",
        steps: ["press Used corners"],
        look: "Corners read as width and height: every box grows down and to the right, with an IoU of 0.16 at best.",
      },
      {
        label: "Centre read as a corner",
        steps: ["press Centre read"],
        look: "The centre is taken for the top-left corner, so every box slides by half its size. The file is fine, the reader is wrong.",
      },
    ],
  },
  SplitLeakageDemo: {
    use: "See how a random split can report a perfect score for a useless model.",
    start: "Compare the two test scores with the grey “new clips” number under each.",
    examples: [
      {
        label: "The trap",
        steps: ["press Train and test frames"],
        look: "The random split reports 100 %, the split by clip 51 %. On new clips both get about 50 %, so only the second one told the truth.",
      },
      {
        label: "Judge on new clips",
        steps: ["press New clips"],
        look: "90 new clips, never seen: about half the frames are wrong for both models. The random split had promised 100 %.",
      },
      {
        label: "Half the frames for testing",
        steps: ["set Test share = 0.5"],
        look: "More test data does not help: the random split still says 100 %, because its test frames have twins in training.",
      },
    ],
  },
  LabelNoiseDemo: {
    use: "See what wrong labels and rare classes do to a model and to its score.",
    start: "Raise the share of wrong labels, then try to repair the damage with a larger k.",
    examples: [
      {
        label: "Wrong labels, k = 1",
        steps: ["set Wrong labels = 0.3", "set Neighbours k = 1"],
        look: "With 30 % wrong labels and k = 1 the model believes every mistake: accuracy falls from 84.8 % to 68.8 %, and islands appear.",
      },
      {
        label: "Wrong labels, k = 15",
        steps: ["set Wrong labels = 0.3", "set Neighbours k = 15"],
        look: "The same wrong labels, but 15 neighbours vote: 85.5 %. The mistakes are outvoted.",
      },
      {
        label: "A rare class",
        steps: ["set Share of the rare class = 0.05"],
        look: "Accuracy is 94.3 %, yet only 3 of 20 rare cases are found. Always saying “common” would score 95 %.",
      },
    ],
  },
  TinyTransformerDemo: {
    use: "Watch where a transformer looks before it writes, and see why it needs positions.",
    start: "Press Write one digit a few times and follow the thickest arc.",
    examples: [
      {
        label: "Reverse a number",
        steps: ["press Reverse", "check Position information", "set Six digits = 725183", "press Write all"],
        look: "All six are right. Click the written digits one by one: the thick arc jumps to the last input digit, then to the one before it, and so on.",
      },
      {
        label: "Reverse without positions",
        steps: ["press Reverse", "uncheck Position information", "set Six digits = 725183", "press Write all", "press Test this model"],
        look: "It writes digits from the input, but not in the right order. Of 200 random numbers it reverses about 1 % or fewer correctly: without positions it sees a bag of digits.",
      },
      {
        label: "Sort without positions",
        steps: ["press Sort", "uncheck Position information", "set Six digits = 744121", "press Write all", "press Test this model"],
        look: "Sorting works without positions, close to 100 %. It only matters which digits there are, not where they stand.",
      },
    ],
  },
  PatchTokensDemo: {
    use: "See what the patch size costs a vision transformer.",
    start: "Click the photo to pick a patch, then change the patch size.",
    examples: [
      {
        label: "The standard: 16 × 16",
        steps: ["press Dog walk", "press 16 × 16", "press 224"],
        look: "196 patches and one class token make 197 tokens. Each head compares 38,809 pairs.",
      },
      {
        label: "Half the patch side",
        steps: ["press 8 × 8", "press 224"],
        look: "Four times as many patches, 784, but about 16 times as many scores: 616,225 per head.",
      },
      {
        label: "A larger picture",
        steps: ["press Bus stop", "press 16 × 16", "press 448"],
        look: "Twice the side has the same cost as half the patch: 785 tokens. This is why large pictures are expensive.",
      },
    ],
  },
  VitDigitDemo: {
    use: "See which pieces of a picture a vision transformer uses for its answer.",
    start: "Press Next example, or draw a digit in the black box.",
    examples: [
      {
        label: "Where does it look?",
        steps: ["uncheck Shuffle the patches", "check Position information", "press block 2"],
        look: "The yellow patches follow the strokes. The empty corners stay mostly dark, although nobody told the model where the digit is.",
      },
      {
        label: "Shuffled patches",
        steps: ["check Position information", "check Shuffle the patches"],
        look: "All pieces are still there, but every piece has a wrong position. On 1,500 test digits the model falls from 97.5 % to about 18 %.",
      },
      {
        label: "A model without positions",
        steps: ["uncheck Position information", "check Shuffle the patches"],
        look: "Tick and untick Shuffle the patches: the percentages do not move at all. This model sees a bag of patches and gets 74.4 % right.",
      },
    ],
  },
  GanPlayground: {
    use: "Watch two networks learn from each other, and see how the training can fail.",
    start: "Press Train. The orange points are the fakes; they should cover all eight blue groups.",
    examples: [
      {
        label: "A balanced game",
        steps: ["press eight groups", "set Generator steps = 1", "set Discriminator steps = 1", "set Generator learning rate = 2", "set Discriminator learning rate = 2", "press Start again", "press Train"],
        look: "After a slow start the fakes spread over the ring. From about 1,500 rounds on, 7 or 8 groups are covered, and the discriminator's loss stays a little below 0.69.",
      },
      {
        label: "Mode collapse",
        steps: ["press eight groups", "set Generator steps = 5", "set Discriminator steps = 1", "set Generator learning rate = 2", "set Discriminator learning rate = 2", "press Start again", "press Train"],
        look: "The generator learns five times for each step of the judge. All fakes crowd into one or two places and jump when the judge catches up.",
      },
      {
        label: "A judge that is too strong",
        steps: ["press eight groups", "set Generator steps = 1", "set Discriminator steps = 3", "set Generator learning rate = 1", "set Discriminator learning rate = 4", "press Start again", "press Train"],
        look: "The discriminator's loss drops far below 0.69 and the generator's loss is high. The fakes get stuck on a few groups.",
      },
    ],
  },
  DigitGeneratorDemo: {
    use: "Order a digit from a trained generator and see what the noise decides.",
    start: "Pick a digit, then press New noise a few times.",
    examples: [
      {
        label: "One noise, ten digits",
        steps: ["press Digit 7", "press New noise"],
        look: "The same 16 random numbers give all ten digits a similar style: the slant and the thickness of the strokes.",
      },
      {
        label: "Half way between two",
        steps: ["press Digit 4", "set From this noise = 0.5"],
        look: "The picture in the middle is a proper 4 as well, not two pictures on top of each other. Nearby noise gives nearby pictures.",
      },
      {
        label: "Check 200 of them",
        steps: ["press Generate 200"],
        look: "Give it a few seconds. The CNN reads about 97 % of the generated digits as the digit that was ordered.",
      },
    ],
  },
  DiffusionDemo: {
    use: "See how data becomes noise, and how small steps lead back.",
    start: "Press Play to add noise. Then choose Remove noise and press Play again.",
    examples: [
      {
        label: "Destroy the data",
        steps: ["press Add noise", "press eight groups", "set Steps of noise added = 20"],
        look: "Half way through, a point is half data and half noise. The groups can no longer be told apart.",
      },
      {
        label: "New points in 40 steps",
        steps: ["press Remove noise", "press eight groups", "press 40", "set Steps of noise removed = 40"],
        look: "All 8 groups are covered. Move the slider back and follow a yellow line: it decides for a group early and only sharpens later.",
      },
      {
        label: "Everything in one step",
        steps: ["press Remove noise", "press eight groups", "press 1", "set Steps of noise removed = 1"],
        look: "All points land in the middle, where there is no data. One big step can only give the average of everything.",
      },
    ],
  },
  YoloXrayDemo: {
    use: "See what happens between a photo and its boxes, stage by stage, in a published YOLO.",
    start: "Press Start the network, then Play the pass.",
    examples: [
      {
        label: "Edges first",
        steps: ["begin Start the network", "press Sidewalk", "wait 600", "press Backbone Stem"],
        look: "The first maps still look like the photo. Click several of them: some light up at edges, others at bright or dark areas.",
      },
      {
        label: "What one deep cell sees",
        steps: ["begin Start the network", "press Sidewalk", "wait 600", "press Backbone Stage 4", "press Show what one cell sees"],
        look: "The blue cell is 16 pixels wide, but it depends on 186 (dashed). Most of its influence comes from the green square, about 87 pixels.",
      },
      {
        label: "The end of the pass",
        steps: ["begin Start the network", "press Bus stop", "wait 600", "press Answer Boxes"],
        look: "14 boxes from a single pass. The time is the same for a photo with one object or with fifty.",
      },
    ],
  },
  YoloCellDemo: {
    use: "Ask any cell of a real YOLO what it says, and check the arithmetic from its numbers to its box.",
    start: "Press Start the network, then click the photo.",
    examples: [
      {
        label: "A cell that is sure",
        steps: ["begin Start the network", "press Sidewalk", "wait 600", "press Strongest cell"],
        look: "A cell of P5, the coarse grid, because the person is large. Object and class are both close to 1, and the box fits.",
      },
      {
        label: "A cell in the background",
        steps: ["begin Start the network", "press Sidewalk", "wait 600", "press P4", "press A background cell"],
        look: "“There is an object” is 0.00. The cell still gives a box and a class, because it always must. They mean nothing.",
      },
      {
        label: "Small objects on the fine grid",
        steps: ["begin Start the network", "press Bus stop", "wait 600", "press P3", "wait 200"],
        look: "On the 52 × 52 grid only small people and things light up in yellow. Large objects are left to P4 and P5.",
      },
    ],
  },
  YoloFunnelDemo: {
    use: "Turn the 3,549 raw answers of one pass into a clean list of boxes.",
    start: "Press Start the network, then Next step twice.",
    examples: [
      {
        label: "A busy street",
        steps: ["begin Start the network", "press Bus stop", "wait 600", "set Lowest score = 0.3", "set Largest overlap = 0.45"],
        look: "3,549 answers, 94 with a score of at least 0.3, 14 boxes in the end.",
      },
      {
        label: "Threshold too low",
        steps: ["begin Start the network", "press Bus stop", "wait 600", "set Lowest score = 0.05", "press 3. One box"],
        look: "Many more boxes stay. Some are real objects the network was unsure about, others are wrong. The threshold is a choice between misses and false alarms.",
      },
      {
        label: "NMS that never removes",
        steps: ["begin Start the network", "press Sidewalk", "wait 600", "set Lowest score = 0.3", "set Largest overlap = 0.95"],
        look: "With a limit of 0.95 almost nothing counts as a double, so each person keeps a whole bundle of boxes.",
      },
    ],
  },
  YoloBlocksDemo: {
    use: "Compare the building blocks of YOLO: what flows where, and how many weights it costs.",
    start: "Pick a block and read the numbers on the arrows.",
    examples: [
      {
        label: "The block of YOLOv8",
        steps: ["press C2f", "set Maps, in and out = 7", "set Residual blocks inside = 2"],
        look: "197,632 weights, a third of the 590,848 of four plain layers. This is exactly layer 6 of YOLOv8n.",
      },
      {
        label: "The older CSP block",
        steps: ["press CSP block", "set Maps, in and out = 7", "set Residual blocks inside = 2"],
        look: "115,712 weights. Only the end of the chain reaches the join; C2f also keeps the results in between.",
      },
      {
        label: "Context without weights",
        steps: ["press SPPF", "set Maps, in and out = 8"],
        look: "164,608 weights, all in the two 1 × 1 convolutions. The three poolings that see 13 cells are free.",
      },
    ],
  },
  YoloAnatomyDemo: {
    use: "Look up every layer of four published YOLO versions: what it reads, what it gives, what it costs.",
    start: "Click the layer with the longest bar.",
    examples: [
      {
        label: "The head of YOLOv8n",
        steps: ["press YOLOv8", "press n", "press Layer 22"],
        look: "The head holds 897,664 of 3,157,200 weights, 28 %. It reads the layers 15, 18 and 21: the maps P3, P4 and P5.",
      },
      {
        label: "The slimmer head of YOLO11",
        steps: ["press YOLO11", "press n", "press Layer 23"],
        look: "Only 464,912 weights, 18 %. YOLO11 uses cheaper convolutions in the class branch.",
      },
      {
        label: "A larger picture",
        steps: ["press YOLO26", "press n", "set Side of the picture = 1280"],
        look: "The weights do not change, but the predictions grow from 8,400 to 33,600, and with them the work.",
      },
    ],
  },
  MiniYoloTrainDemo: {
    use: "Watch a YOLO learn from nothing: its losses, its boxes and its filters.",
    start: "Press Train and give it about a minute.",
    examples: [
      {
        label: "A complete training",
        steps: ["press up to four", "press Train"],
        look: "First the yellow loss falls: “where is something?” comes first. Then the boxes tighten, and last the classes become right. At the end more than 60 of 66 shapes are found.",
      },
      {
        label: "One cell per shape",
        steps: ["press only one", "press Train"],
        look: "It learns more slowly and finds fewer shapes, but almost every box is right: there are hardly any doubles.",
      },
      {
        label: "Why NMS is needed",
        steps: ["press up to four", "uncheck Remove double boxes", "press Train"],
        look: "After a few hundred steps several boxes lie on each shape, because up to four cells were taught to find it.",
      },
    ],
  },
  BoxLossDemo: {
    use: "See where each box loss pushes a prediction, and when plain IoU gives up.",
    start: "Press No overlap, choose IoU, then Let it learn. Then try GIoU.",
    examples: [
      {
        label: "IoU is stuck",
        steps: ["press No overlap", "press IoU", "press Let it learn"],
        look: "Nothing moves. The boxes do not touch, so the IoU is 0 here and everywhere nearby: no slope, no learning.",
      },
      {
        label: "CIoU finds the way",
        steps: ["press No overlap", "press CIoU", "press Let it learn"],
        look: "The distance of the centres pulls the box over. After about 180 steps it fits.",
      },
      {
        label: "Only the shape is wrong",
        steps: ["press Right place, wrong shape", "press CIoU", "press Let it learn"],
        look: "The centre does not move. The grey curve (IoU) and the orange one (DIoU) are the same here; the shape term makes CIoU faster.",
      },
    ],
  },
  DflDemo: {
    use: "See how a YOLO can say “the side is probably here” instead of one hard number.",
    start: "Press Train and watch the probability move to the true side.",
    examples: [
      {
        label: "A sharp edge",
        steps: ["press sharp", "set True distance = 4.3", "press Train"],
        look: "Two bars remain, at 4 and 5. Their average is the true distance.",
      },
      {
        label: "A blurred edge",
        steps: ["press blurred", "set True distance = 7", "press Train"],
        look: "A wide hill. The average is right, and the width shows that the network is not sure.",
      },
      {
        label: "One of two places",
        steps: ["press one of two places", "set True distance = 6", "press Train"],
        look: "Two hills with nothing in between. The average lies where no side ever was: a limit of this method.",
      },
    ],
  },
  FeatureBirthDemo: {
    use: "Compare the same network at seven moments of its training, on a picture you change yourself.",
    start: "Press Play the training, then drag a shape.",
    examples: [
      {
        label: "Before the training",
        steps: ["begin Play the training", "press 0", "press Layer 1"],
        look: "The filters are coloured noise. The maps react to everything a little, and nothing is found.",
      },
      {
        label: "After 6,000 steps",
        steps: ["begin Play the training", "press 6,000", "press Layer 1"],
        look: "Smooth edges and colour borders. Each map of layer 1 shows only one side of the shapes.",
      },
      {
        label: "The deepest layer",
        steps: ["begin Play the training", "press 6,000", "press Layer 4"],
        look: "Few bright cells, each on one shape. Drag the triangle over the edge of a cell and see the bright spot jump.",
      },
    ],
  },
  FeatureHuntDemo: {
    use: "Find out what a learned feature reacts to, and whether the network needs it.",
    start: "Press Search 240 pictures.",
    examples: [
      {
        label: "A triangle specialist",
        steps: ["begin Search 240 pictures", "press 3", "press Feature 3"],
        look: "All nine strongest pieces show the right side of a triangle. Nobody asked for such a feature.",
      },
      {
        label: "Switch off one feature",
        steps: ["begin Search 240 pictures", "press 3", "press Feature 3", "press Only feature"],
        look: "Almost nothing changes. The work is shared between several features, so one can fail.",
      },
      {
        label: "Switch off all triangle features",
        steps: ["begin Search 240 pictures", "press 3", "press Feature 3", "press All 8 triangle"],
        look: "Triangles fall from 56 to 23 of 58. Circles and squares are found as before.",
      },
    ],
  },
  YoloLookDemo: {
    use: "Map which parts of a photo a detection depends on, for a real YOLO.",
    start: "Press Start the network, pick an object, and press Cover the photo piece by piece.",
    examples: [
      {
        label: "A large person",
        steps: ["begin Start the network", "press Sidewalk", "wait 600", "press medium", "press Cover the photo"],
        look: "The score falls from 0.94 to 0.66 at worst, when head and shoulders are covered. A large object can lose a part and is still found.",
      },
      {
        label: "A larger cover",
        steps: ["begin Start the network", "press Sidewalk", "wait 600", "press large", "press Cover the photo"],
        look: "Now more of the person disappears at once, and the bright area grows. The result depends on the size of the cover, so always report it.",
      },
      {
        label: "In the kitchen",
        steps: ["begin Start the network", "press Kitchen", "wait 600", "press medium", "press Cover the photo"],
        look: "Compare the share inside and outside the box. What lies around an object can matter too.",
      },
    ],
  },
  YoloStressDemo: {
    use: "Measure how a real YOLO reacts to darkness, fog, blur, noise and distance.",
    start: "Press Start the network and move the Strength slider.",
    examples: [
      {
        label: "A dark street",
        steps: ["begin Start the network", "press Bus stop", "wait 600", "press Darker", "set Strength = 3"],
        look: "Only 20 % of the light is left, and 13 of 14 objects are still found. This network was trained with changed colours and brightness.",
      },
      {
        label: "Farther away",
        steps: ["begin Start the network", "press Bus stop", "wait 600", "press Farther away", "set Strength = 2"],
        look: "Half the size, and many people are lost. Small objects are the weak point of a small network.",
      },
      {
        label: "The whole curve",
        steps: ["begin Start the network", "press Measure all five"],
        look: "Darkness hurts least, noise most: at strength 4 nothing is found in noise, but 60 % in the dark.",
      },
    ],
  },
  TwoWaysDemo: {
    use: "See on one picture what a second stage changes: the boxes, the work and the time.",
    start: "Go through the four stages from left to right. Then drag a shape and watch both results.",
    examples: [
      {
        label: "The same picture, two results",
        steps: ["press Mixed sizes", "set Proposals = 20", "press 4. Result"],
        look: "Both find all 6 shapes. One stage gives the triangle a second, wrong box. The boxes of two stages fit better: 0.94 against 0.90.",
      },
      {
        label: "Small shapes",
        steps: ["press Small shapes", "set Proposals = 20", "press 4. Result"],
        look: "One stage misses one of 7 tiny shapes, two stages find all of them, with tighter boxes.",
      },
      {
        label: "Too few proposals",
        steps: ["press Crowd", "set Proposals = 3", "press 4. Result"],
        look: "Two stages find only 3 of 10. The boxes are excellent, but nothing was sent for the other seven shapes.",
      },
      {
        label: "From guess to answer",
        steps: ["press Crowd", "set Proposals = 20", "press 3. Second look"],
        look: "Coloured boxes were moved onto a shape. Grey dashed ones were called background and are dropped.",
      },
      {
        label: "What does it cost?",
        steps: ["press Mixed sizes", "set Proposals = 50", "press Measure the time", "wait 2500"],
        look: "One stage always takes the same time. The violet part grows with the proposals, up to the number that the first stage finds.",
      },
    ],
  },
  SecondLookDemo: {
    use: "Understand what RoIAlign and the second stage do with a single proposal.",
    start: "Drag the dashed box, or pull its round corner. Everything else reacts at once.",
    examples: [
      {
        label: "One look is enough",
        steps: ["press Shifted"],
        look: "The proposal is off by 4 pixels in both directions, IoU 0.62. After one look it is 0.98.",
      },
      {
        label: "Two looks",
        steps: ["press Only a part", "press Look again"],
        look: "The proposal holds half a circle. The first look brings the IoU from 0.56 to 0.88, the second one to 0.98.",
      },
      {
        label: "Below the limit",
        steps: ["press Shifted too far"],
        look: "With an IoU of 0.37, this box counted as background in training. So the network drops it, although a triangle is in it.",
      },
      {
        label: "Nothing there",
        steps: ["press Empty place"],
        look: "Background with a probability of 1.00. This answer lets the first stage be generous.",
      },
    ],
  },
  DetectorCostDemo: {
    use: "Find out which part of a real detector costs most, and when the second stage matters.",
    start: "Move the slider for the proposals and watch the violet parts.",
    examples: [
      {
        label: "The usual setting",
        steps: ["press Multiplications", "press no object", "set Proposals = 7"],
        look: "1,000 proposals: the second look is only 11 % of the work. RetinaNet, with one stage, needs more in total.",
      },
      {
        label: "The old heavy head",
        steps: ["press Multiplications", "press no object", "set Proposals = 8"],
        look: "2,000 proposals: with VGG-16 the second look is now the largest part. The newer head does the same job for an eighth.",
      },
      {
        label: "Masks for a crowd",
        steps: ["press Multiplications", "press 100 objects", "set Proposals = 7"],
        look: "The pink part appears: 48 billion multiplications, more than three times the second look.",
      },
      {
        label: "In milliseconds",
        steps: ["press Time on two", "press no object", "set Proposals = 7"],
        look: "In time, the second look grows to 21 %. Cutting out and reading 1,000 small pieces is less efficient than one large pass.",
      },
    ],
  },
  FairTestDemo: {
    use: "Separate what the second look brings from what the extra work brings.",
    start: "Click a column. The green model has the same work as the violet one.",
    examples: [
      {
        label: "Is an object found at all?",
        steps: ["press How exact", "press 0.5"],
        look: "96.0, 97.0 and 97.4 %: nearly the same. To find objects, a second look is no better than the same work in one stage.",
      },
      {
        label: "Is the box exact?",
        steps: ["press How exact", "press 0.9"],
        look: "53.3 % for one stage, 66.1 % with more work, 84.7 % with two stages. The exact boxes come from the second look.",
      },
      {
        label: "Small objects",
        steps: ["press Size", "press IoU 0.75", "press 5 to 9"],
        look: "69.8, 78.6 and 89.7 %. For a box of 5 to 9 pixels, an error of one pixel already costs a lot of IoU.",
      },
      {
        label: "How many proposals?",
        steps: ["press Number of proposals", "press IoU 0.75", "press 10,"],
        look: "10 proposals are as good as 50. These pictures hold at most 10 objects, so more proposals find nothing new.",
      },
    ],
  },
  SameToolboxDemo: {
    use: "Compare published detectors without comparing different toolboxes.",
    start: "Start with the first view, then click the points.",
    examples: [
      {
        label: "Equal chances",
        steps: ["press Same backbone", "press FCOS"],
        look: "One-stage FCOS is best and lightest here, one-stage RetinaNet is last. The two-stage model lies between them.",
      },
      {
        label: "The recipe counts more",
        steps: ["press Same model", "press Faster R-CNN v2"],
        look: "Nearly 10 points more for Faster R-CNN, with the same backbone. Its larger head also doubles the work.",
      },
      {
        label: "Light models",
        steps: ["press All ten", "press Faster R-CNN, MobileNetV3, small"],
        look: "A two-stage model with 0.7 billion multiplications. Two stages do not have to be heavy; the backbone and the picture size decide.",
      },
    ],
  },
};
