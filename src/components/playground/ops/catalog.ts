// The operations of the Image operations lab, grouped by topic. Plain data, so missions.ts can use the ids.

export type OpId =
  | "conv"
  | "padstride"
  | "kernels"
  | "gradient"
  | "median"
  | "pooling"
  | "featuremaps"
  | "receptive"
  | "canny"
  | "harris"
  | "hog"
  | "lbp"
  | "integral"
  | "sliding"
  | "histogram"
  | "threshold"
  | "morphology"
  | "resize";

export type GroupId = "conv" | "filters" | "pool" | "cnn" | "features" | "window" | "other";

export const GROUPS: { id: GroupId; label: string; short: string }[] = [
  { id: "conv", label: "Convolution basics", short: "Basics" },
  { id: "filters", label: "Filters as kernels", short: "Filters" },
  { id: "pool", label: "Pooling", short: "Pooling" },
  { id: "cnn", label: "Feature maps in a CNN", short: "CNN" },
  { id: "features", label: "Edges and features", short: "Features" },
  { id: "window", label: "Sliding windows", short: "Windows" },
  { id: "other", label: "Other image operations", short: "Other" },
];

export const OPS: { id: OpId; group: GroupId; label: string; blurb: string }[] = [
  { id: "conv", group: "conv", label: "The sliding dot product", blurb: "multiply and add under a moving window" },
  { id: "padstride", group: "conv", label: "Padding and stride", blurb: "the output size formula, live" },
  { id: "kernels", group: "filters", label: "Blur, sharpen, edges", blurb: "box, Gaussian, sharpen, Sobel, Laplacian, emboss and your own kernel" },
  { id: "gradient", group: "filters", label: "Gradient strength and direction", blurb: "Sobel x and y combined" },
  { id: "median", group: "filters", label: "Median filter", blurb: "sort and take the middle: not a convolution" },
  { id: "pooling", group: "pool", label: "Max and average pooling", blurb: "2 × 2 and 3 × 3 windows, global average pooling, stride-2 convolution" },
  { id: "featuremaps", group: "cnn", label: "Filters, ReLU, pooling", blurb: "one input, several feature maps" },
  { id: "receptive", group: "cnn", label: "Receptive field and cost", blurb: "what one value sees, and depthwise separable convolutions" },
  { id: "canny", group: "features", label: "Canny edges", blurb: "blur, gradient, thinning, two thresholds" },
  { id: "harris", group: "features", label: "Harris corners", blurb: "the structure tensor and its response" },
  { id: "hog", group: "features", label: "HOG", blurb: "9-bin histograms of gradient directions" },
  { id: "lbp", group: "features", label: "LBP texture codes", blurb: "8 comparisons, one byte" },
  { id: "integral", group: "features", label: "Integral image and Haar", blurb: "any rectangle sum from 4 lookups" },
  { id: "sliding", group: "window", label: "Sliding-window search", blurb: "a score per position, a heat map, an image pyramid and the cost" },
  { id: "histogram", group: "other", label: "Histogram equalization", blurb: "spread the brightness over 0 to 255" },
  { id: "threshold", group: "other", label: "Thresholds and Otsu", blurb: "fixed and automatic" },
  { id: "morphology", group: "other", label: "Morphology", blurb: "erode, dilate, open, close" },
  { id: "resize", group: "other", label: "Resizing and aliasing", blurb: "nearest and bilinear" },
];
