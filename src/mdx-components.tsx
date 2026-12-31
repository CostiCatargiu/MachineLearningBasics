import { pageHref } from "@/lib/site";
import type { MDXComponents } from "mdx/types";
import { Callout, ColabButton, Figure, YouTube } from "@/components/content/Blocks";
import { Quiz } from "@/components/content/Quiz";
import { Tex } from "@/components/content/Tex";
import { Term } from "@/components/content/Term";
import { Step, Steps } from "@/components/content/Steps";
import { Card, Cards, Column, Columns, KeyIdeas, Reference, TableFrame } from "@/components/content/Layout";
import { UseCase, UseCases } from "@/components/content/UseCases";
import { Analogy, Compare, InShort } from "@/components/content/Explain";
import { CodeBlock } from "@/components/content/CodeBlock";
import * as Diagrams from "@/components/diagrams";
import { withGuides } from "@/components/guide/withGuides";
import { CodeCell } from "@/components/python/CodeCell";
import { Exercise, Hint, Solution, Starter, Tests } from "@/components/exercises/Exercise";
import { NeuronPlayground } from "@/components/demos/NeuronPlayground";
import { ActivationExplorer } from "@/components/demos/ActivationExplorer";
import { GradientDescent } from "@/components/demos/GradientDescent";
import { ConvolutionDemo } from "@/components/demos/ConvolutionDemo";
import { LinearRegressionDemo } from "@/components/demos/LinearRegressionDemo";
import { DatasetExplorer } from "@/components/demos/DatasetExplorer";
import { OverfittingDemo } from "@/components/demos/OverfittingDemo";
import { SoftmaxDemo } from "@/components/demos/SoftmaxDemo";
import { NetworkPlayground } from "@/components/demos/NetworkPlayground";
import { BackpropStepper } from "@/components/demos/BackpropStepper";
import { OptimizerRace } from "@/components/demos/OptimizerRace";
import { PoolingDemo } from "@/components/demos/PoolingDemo";
import { DigitClassifier } from "@/components/demos/DigitClassifier";
import { EmbeddingExplorer } from "@/components/demos/EmbeddingExplorer";
import { AttentionDemo } from "@/components/demos/AttentionDemo";
import { AttentionMath } from "@/components/demos/AttentionMath";
import { FilterPlayground } from "@/components/demos/FilterPlayground";
import { HogDemo } from "@/components/demos/HogDemo";
import { IouNmsDemo } from "@/components/demos/IouNmsDemo";
import { DetectorPipelines } from "@/components/demos/DetectorPipelines";
import { TokenizerDemo } from "@/components/demos/TokenizerDemo";
import { NextTokenDemo } from "@/components/demos/NextTokenDemo";
import { LlmTrainingStages } from "@/components/demos/LlmTrainingStages";
import { ConfusionMatrixDemo } from "@/components/demos/ConfusionMatrixDemo";
import { ApCalculatorDemo } from "@/components/demos/ApCalculatorDemo";
import { AnchorsDemo } from "@/components/demos/AnchorsDemo";
import { RoiAlignDemo } from "@/components/demos/RoiAlignDemo";
import { YoloGridDemo } from "@/components/demos/YoloGridDemo";
import { FocalLossDemo } from "@/components/demos/FocalLossDemo";
import { MultiScaleDemo } from "@/components/demos/MultiScaleDemo";
import { TensorShapesDemo } from "@/components/demos/TensorShapesDemo";
import { BroadcastingDemo } from "@/components/demos/BroadcastingDemo";
import { FrameworkCompare } from "@/components/demos/FrameworkCompare";
import { TrainingLoopDemo } from "@/components/demos/TrainingLoopDemo";
import { OpenCvLab } from "@/components/demos/OpenCvLab";
import { ColorSpaceDemo } from "@/components/demos/ColorSpaceDemo";
import { MorphologyDemo } from "@/components/demos/MorphologyDemo";
import { GeometryDemo } from "@/components/demos/GeometryDemo";
import { AugmentationDemo } from "@/components/demos/AugmentationDemo";
import { AnnotationFormatDemo } from "@/components/demos/AnnotationFormatDemo";
import { SplitLeakageDemo } from "@/components/demos/SplitLeakageDemo";
import { LabelNoiseDemo } from "@/components/demos/LabelNoiseDemo";
import { CvStackExplorer } from "@/components/demos/CvStackExplorer";
import { YoloTimelineExplorer } from "@/components/demos/YoloTimelineExplorer";
import { TaskAlignedDemo } from "@/components/demos/TaskAlignedDemo";
import { IntegralImageDemo } from "@/components/demos/IntegralImageDemo";
import { LbpDemo } from "@/components/demos/LbpDemo";
import { SeparableConvDemo } from "@/components/demos/SeparableConvDemo";
import { ClassifierPlayground } from "@/components/demos/ClassifierPlayground";
import { KMeansDemo } from "@/components/demos/KMeansDemo";
import { BagOfWordsDemo } from "@/components/demos/BagOfWordsDemo";
import { DetectorChooser } from "@/components/demos/DetectorChooser";
import { SpeedAccuracyExplorer } from "@/components/demos/SpeedAccuracyExplorer";
import { RealTimeBudgetDemo } from "@/components/demos/RealTimeBudgetDemo";
import { MosaicDemo } from "@/components/demos/MosaicDemo";
import { ShrinkingObjectDemo } from "@/components/demos/ShrinkingObjectDemo";
import { TilingDemo } from "@/components/demos/TilingDemo";
import { SmallObjectStrategyDemo } from "@/components/demos/SmallObjectStrategyDemo";
import { OrientedBoxDemo } from "@/components/demos/OrientedBoxDemo";
import { RotatedNmsDemo } from "@/components/demos/RotatedNmsDemo";
import { AerialObbDemo } from "@/components/demos/AerialObbDemo";
import { SegmentationTypesDemo } from "@/components/demos/SegmentationTypesDemo";
import { PromptSegmentDemo } from "@/components/demos/PromptSegmentDemo";
import { MaskMetricsDemo } from "@/components/demos/MaskMetricsDemo";
import { ClipMatchDemo } from "@/components/demos/ClipMatchDemo";
import { OpenVocabDetectDemo } from "@/components/demos/OpenVocabDetectDemo";
import { TinyTransformerDemo } from "@/components/demos/TinyTransformerDemo";
import { PatchTokensDemo } from "@/components/demos/PatchTokensDemo";
import { VitDigitDemo } from "@/components/demos/VitDigitDemo";
import { GanPlayground } from "@/components/demos/GanPlayground";
import { DigitGeneratorDemo } from "@/components/demos/DigitGeneratorDemo";
import { DiffusionDemo } from "@/components/demos/DiffusionDemo";
import { YoloXrayDemo } from "@/components/demos/YoloXrayDemo";
import { YoloCellDemo } from "@/components/demos/YoloCellDemo";
import { YoloFunnelDemo } from "@/components/demos/YoloFunnelDemo";
import { YoloBlocksDemo } from "@/components/demos/YoloBlocksDemo";
import { YoloAnatomyDemo } from "@/components/demos/YoloAnatomyDemo";
import { MiniYoloTrainDemo } from "@/components/demos/MiniYoloTrainDemo";
import { BoxLossDemo } from "@/components/demos/BoxLossDemo";
import { DflDemo } from "@/components/demos/DflDemo";
import { FeatureBirthDemo } from "@/components/demos/FeatureBirthDemo";
import { FeatureHuntDemo } from "@/components/demos/FeatureHuntDemo";
import { YoloLookDemo } from "@/components/demos/YoloLookDemo";
import { YoloStressDemo } from "@/components/demos/YoloStressDemo";
import { TwoWaysDemo } from "@/components/demos/TwoWaysDemo";
import { SecondLookDemo } from "@/components/demos/SecondLookDemo";
import { DetectorCostDemo } from "@/components/demos/DetectorCostDemo";
import { FairTestDemo } from "@/components/demos/FairTestDemo";
import { SameToolboxDemo } from "@/components/demos/SameToolboxDemo";

// The interactive demos. Each gets its guide from src/content/demoGuides.ts.
const demos = {
  NeuronPlayground,
  ActivationExplorer,
  GradientDescent,
  ConvolutionDemo,
  LinearRegressionDemo,
  DatasetExplorer,
  OverfittingDemo,
  SoftmaxDemo,
  NetworkPlayground,
  BackpropStepper,
  OptimizerRace,
  PoolingDemo,
  DigitClassifier,
  EmbeddingExplorer,
  AttentionDemo,
  AttentionMath,
  FilterPlayground,
  HogDemo,
  IouNmsDemo,
  DetectorPipelines,
  TokenizerDemo,
  NextTokenDemo,
  LlmTrainingStages,
  ConfusionMatrixDemo,
  ApCalculatorDemo,
  AnchorsDemo,
  RoiAlignDemo,
  YoloGridDemo,
  FocalLossDemo,
  MultiScaleDemo,
  TensorShapesDemo,
  BroadcastingDemo,
  FrameworkCompare,
  TrainingLoopDemo,
  OpenCvLab,
  ColorSpaceDemo,
  MorphologyDemo,
  GeometryDemo,
  AugmentationDemo,
  AnnotationFormatDemo,
  SplitLeakageDemo,
  LabelNoiseDemo,
  CvStackExplorer,
  YoloTimelineExplorer,
  TaskAlignedDemo,
  IntegralImageDemo,
  LbpDemo,
  SeparableConvDemo,
  ClassifierPlayground,
  KMeansDemo,
  BagOfWordsDemo,
  DetectorChooser,
  SpeedAccuracyExplorer,
  RealTimeBudgetDemo,
  MosaicDemo,
  ShrinkingObjectDemo,
  TilingDemo,
  SmallObjectStrategyDemo,
  OrientedBoxDemo,
  RotatedNmsDemo,
  AerialObbDemo,
  SegmentationTypesDemo,
  PromptSegmentDemo,
  MaskMetricsDemo,
  ClipMatchDemo,
  OpenVocabDetectDemo,
  TinyTransformerDemo,
  PatchTokensDemo,
  VitDigitDemo,
  GanPlayground,
  DigitGeneratorDemo,
  DiffusionDemo,
  YoloXrayDemo,
  YoloCellDemo,
  YoloFunnelDemo,
  YoloBlocksDemo,
  YoloAnatomyDemo,
  MiniYoloTrainDemo,
  BoxLossDemo,
  DflDemo,
  FeatureBirthDemo,
  FeatureHuntDemo,
  YoloLookDemo,
  YoloStressDemo,
  TwoWaysDemo,
  SecondLookDemo,
  DetectorCostDemo,
  FairTestDemo,
  SameToolboxDemo,
};

// Every component listed here can be used in any lesson .mdx file without importing it.
const components = {
  Callout,
  ColabButton,
  Figure,
  YouTube,
  Quiz,
  Tex,
  Term,
  Steps,
  Step,
  Cards,
  Card,
  Columns,
  Column,
  KeyIdeas,
  Reference,
  UseCases,
  UseCase,
  Analogy,
  Compare,
  InShort,
  ...Diagrams,
  CodeCell,
  Exercise,
  Starter,
  Tests,
  Hint,
  Solution,
  ...withGuides(demos),
  a: ({ href = "", ...props }) =>
    href.startsWith("http") ? <a href={href} target="_blank" rel="noopener noreferrer" {...props} /> : <a href={pageHref(href)} {...props} />,
  pre: CodeBlock,
  table: TableFrame,
} satisfies MDXComponents;

export function useMDXComponents(): MDXComponents {
  return components;
}
