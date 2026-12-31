// Work and published accuracy of real detectors. Work: billions of multiplications for one picture of 800 x 800 pixels,
// counted layer by layer in torchvision 0.29 (weights do not matter for the count).

/** The steps of the slider for the number of proposals. */
export const STEPS = [10, 20, 50, 100, 200, 300, 500, 1000, 2000];

/** Parts whose work does not depend on the picture. */
export const FIXED = {
  fpn: { body: 52.1, neck: 36.2, first: 31.6 },
  retina: { body: 52.1, neck: 10.2, first: 89.2 },
  fcos: { body: 52.1, neck: 10.2, first: 65.9 },
  /** VGG-16 up to conv5_3 and the region proposal network, as in the 2015 paper. */
  vgg: { body: 195.7, first: 6.0 },
};
/** The second stage for one proposal, in millions. */
export const PER_BOX = { fpn: 14.4, vgg: 120 };
/** The mask branch of Mask R-CNN for one object, in millions. */
export const MASK = 481;
/** Boxes that the first stage scores: 3 per place on five maps. */
export const ANCHORS = { fpn: 159882, retina: 120087, fcos: 13343 };

/** Milliseconds on two CPU cores (PyTorch 2.16, best of 14 rounds, random weights). second: one value per entry of STEPS. */
export const CPU = {
  fpn: { body: 472.4, neck: 251.1, first: 207.4, second: [10.5, 12.2, 21.3, 33.6, 60.1, 87.3, 135.6, 253.4, 495.9], mask: [45.6, 454.7] },
  retina: { body: 475.3, neck: 69.4, first: 561.6 },
  fcos: { body: 480.8, neck: 69.8, first: 423.3 },
};

export type ToolModel = { id: string; name: string; short?: string; family: "one" | "two"; group: "same" | "v2" | "other"; ap: number; work: number; weights: number; note: string };
/** Values stored with the weights in torchvision (box AP on COCO val2017, and billions of multiplications). */
export const TOOLBOX: ToolModel[] = [
  { id: "faster", short: "Faster R-CNN", name: "Faster R-CNN, ResNet-50 FPN", family: "two", group: "same", ap: 37.0, work: 134.38, weights: 41.8, note: "The classic two-stage model: 1,000 proposals at test time, 26 epochs of training." },
  { id: "retina", short: "RetinaNet", name: "RetinaNet, ResNet-50 FPN", family: "one", group: "same", ap: 36.4, work: 151.54, weights: 34.0, note: "One stage with anchors and the focal loss, 26 epochs. Its head works on every place of five maps, which costs more than the second stage of Faster R-CNN." },
  { id: "fcos", short: "FCOS", name: "FCOS, ResNet-50 FPN", family: "one", group: "same", ap: 39.2, work: 128.21, weights: 32.3, note: "One stage without anchors, 26 epochs. The best and the lightest of the three." },
  { id: "faster2", short: "Faster R-CNN v2", name: "Faster R-CNN v2, ResNet-50 FPN", family: "two", group: "v2", ap: 46.7, work: 280.37, weights: 43.7, note: "The same idea with a larger head and a longer, stronger training: 9.7 points more." },
  { id: "retina2", short: "RetinaNet v2", name: "RetinaNet v2, ResNet-50 FPN", family: "one", group: "v2", ap: 41.5, work: 152.24, weights: 38.2, note: "The same idea, trained longer and better: 5.1 points more, for almost the same work." },
  { id: "mask", name: "Mask R-CNN, ResNet-50 FPN", family: "two", group: "other", ap: 37.9, work: 134.38, weights: 44.4, note: "Faster R-CNN with a mask branch. Learning masks also improves its boxes: 37.9 against 37.0." },
  { id: "mobile", name: "Faster R-CNN, MobileNetV3", family: "two", group: "other", ap: 32.8, work: 4.49, weights: 19.4, note: "Two stages can be light: 30 times less work than with ResNet-50, for 4.2 points." },
  { id: "mobile320", name: "Faster R-CNN, MobileNetV3, small pictures", family: "two", group: "other", ap: 22.8, work: 0.72, weights: 19.4, note: "The shorter side has only 320 pixels. Two stages, and still under one billion multiplications." },
  { id: "ssd", name: "SSD300, VGG-16", family: "one", group: "other", ap: 25.1, work: 34.86, weights: 35.6, note: "One stage from 2016, with pictures of 300 × 300. One stage alone does not make a model light." },
  { id: "ssdlite", name: "SSDLite320, MobileNetV3", family: "one", group: "other", ap: 21.3, work: 0.58, weights: 3.4, note: "A light one-stage model. It has 3.4 million weights, about six times fewer than the smallest two-stage model here." },
];
