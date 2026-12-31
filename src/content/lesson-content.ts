import type { ComponentType } from "react";
import WhatIsMl from "./lessons/what-is-ml.mdx";
import DataAndFeatures from "./lessons/data-and-features.mdx";
import LinearRegression from "./lessons/linear-regression.mdx";
import GradientDescent from "./lessons/gradient-descent.mdx";
import ClassicClassifiers from "./lessons/classic-classifiers.mdx";
import TheNeuron from "./lessons/the-neuron.mdx";
import LossAndSoftmax from "./lessons/loss-and-softmax.mdx";
import MultilayerNetworks from "./lessons/multilayer-networks.mdx";
import Backpropagation from "./lessons/backpropagation.mdx";
import Overfitting from "./lessons/overfitting.mdx";
import Optimizers from "./lessons/optimizers.mdx";
import Convolutions from "./lessons/convolutions.mdx";
import FiltersAndFeatures from "./lessons/filters-and-features.mdx";
import CnnArchitectures from "./lessons/cnn-architectures.mdx";
import ClassificationMetrics from "./lessons/classification-metrics.mdx";
import ObjectDetection from "./lessons/object-detection.mdx";
import TwoStageDetectors from "./lessons/two-stage-detectors.mdx";
import OneStageDetectors from "./lessons/one-stage-detectors.mdx";
import ChoosingADetector from "./lessons/choosing-a-detector.mdx";
import DetectionMetrics from "./lessons/detection-metrics.mdx";
import YoloFamily from "./lessons/yolo-family.mdx";
import SmallObjectDetection from "./lessons/small-object-detection.mdx";
import OrientedObjectDetection from "./lessons/oriented-object-detection.mdx";
import ImageSegmentation from "./lessons/image-segmentation.mdx";
import OpenVocabularyDetection from "./lessons/open-vocabulary-detection.mdx";
import Embeddings from "./lessons/embeddings.mdx";
import Attention from "./lessons/attention.mdx";
import HowLlmsGenerate from "./lessons/how-llms-generate.mdx";
import HowLlmsAreTrained from "./lessons/how-llms-are-trained.mdx";
import PythonMlToolbox from "./lessons/python-ml-toolbox.mdx";
import DeepLearningFrameworks from "./lessons/deep-learning-frameworks.mdx";
import OpencvImageProcessing from "./lessons/opencv-image-processing.mdx";
import ComputerVisionLibraries from "./lessons/computer-vision-libraries.mdx";
import Datasets from "./lessons/datasets.mdx";
import Transformers from "./lessons/transformers.mdx";
import VisionTransformers from "./lessons/vision-transformers.mdx";
import Gans from "./lessons/gans.mdx";
import ImageGeneration from "./lessons/image-generation.mdx";
import YoloOnePass from "./lessons/yolo-one-pass.mdx";
import YoloBlocks from "./lessons/yolo-blocks.mdx";
import YoloTraining from "./lessons/yolo-training.mdx";
import YoloFeatures from "./lessons/yolo-features.mdx";
import YoloExperiments from "./lessons/yolo-experiments.mdx";
import OneVsTwoStage from "./lessons/one-vs-two-stage.mdx";

// Static imports keep every lesson's interactive components in the page's module graph.
// When you add a lesson, import its .mdx file here too.
export const lessonContent: Record<string, ComponentType | undefined> = {
  "what-is-ml": WhatIsMl,
  "data-and-features": DataAndFeatures,
  "linear-regression": LinearRegression,
  "gradient-descent": GradientDescent,
  "classic-classifiers": ClassicClassifiers,
  "the-neuron": TheNeuron,
  "loss-and-softmax": LossAndSoftmax,
  "multilayer-networks": MultilayerNetworks,
  backpropagation: Backpropagation,
  overfitting: Overfitting,
  optimizers: Optimizers,
  convolutions: Convolutions,
  "filters-and-features": FiltersAndFeatures,
  "cnn-architectures": CnnArchitectures,
  "classification-metrics": ClassificationMetrics,
  "object-detection": ObjectDetection,
  "two-stage-detectors": TwoStageDetectors,
  "one-stage-detectors": OneStageDetectors,
  "choosing-a-detector": ChoosingADetector,
  "detection-metrics": DetectionMetrics,
  "yolo-family": YoloFamily,
  "small-object-detection": SmallObjectDetection,
  "oriented-object-detection": OrientedObjectDetection,
  "image-segmentation": ImageSegmentation,
  "open-vocabulary-detection": OpenVocabularyDetection,
  embeddings: Embeddings,
  attention: Attention,
  "how-llms-generate": HowLlmsGenerate,
  "how-llms-are-trained": HowLlmsAreTrained,
  "python-ml-toolbox": PythonMlToolbox,
  "deep-learning-frameworks": DeepLearningFrameworks,
  "opencv-image-processing": OpencvImageProcessing,
  "computer-vision-libraries": ComputerVisionLibraries,
  datasets: Datasets,
  transformers: Transformers,
  "vision-transformers": VisionTransformers,
  gans: Gans,
  "image-generation": ImageGeneration,
  "yolo-one-pass": YoloOnePass,
  "yolo-blocks": YoloBlocks,
  "yolo-training": YoloTraining,
  "yolo-features": YoloFeatures,
  "yolo-experiments": YoloExperiments,
  "one-vs-two-stage": OneVsTwoStage,
};
