# Writing lessons

This guide is for anyone adding or editing lessons. Lessons are MDX files in `src/content/lessons/`: Markdown plus math, plus the interactive components listed below.

## Audience and style

The site is open to everyone: self-learners, professionals, and students in a class. Assume a curious beginner who remembers school algebra and nothing about machine learning. Don't assume a classroom: write "you", not "students", and don't refer to weeks, semesters, teachers or homework. Refer to other lessons by number and title ("lesson 4, Gradient descent"). Every idea comes with intuition first, then a picture or demo, then the math, then code.

- Plain English, short sentences, one idea per sentence. Explain every symbol the first time it appears.
- Say what something does, with a concrete number or example. Avoid vague praise ("powerful", "robust", "seamless").
- Use plain words: "use", not "utilize"; "is", not "serves as".
- No em dashes; use periods or commas. Straight quotes. Sentence-case headings.
- Don't invent facts, dates, people or links. Only link to pages you know exist (Wikipedia, official docs).
- Mark glossary words the first time with `<Term id="...">word</Term>` (ids are in `src/content/glossary.ts`).

## Page layout and structure

The lesson page is wide. Text paragraphs keep a readable width (46rem, about 80 characters). Everything marked wide uses the whole content width: demos, code cells, exercises, step-by-step blocks, figures, diagrams, tables, `<Cards>`, `<Columns>` and `<KeyIdeas>`. On wide screens, `info`, `tip` and `warning` callouts move into the right margin next to the text that follows them. Use that space well:

- **Text next to a picture.** Put explanation and a diagram or math callout side by side with `<Columns>`. On small screens the columns stack.
- **Parallel items as cards.** Three to six items of the same kind (types of learning, activation functions, detector families, training stages) go in `<Cards>` instead of a long bullet list.
- **Short margin notes.** Keep `info`/`tip`/`warning` callouts under about 60 words. On wide screens a note floats to the right of the content that comes after it, so put it just before the paragraph it belongs to. Add `wide` to a callout that should span the full width instead.
- **Reference material folds away.** Put long tables and link lists that readers look up rather than read in `<Reference title="…" note="13 rows">`. Say in the text before it what to take from the table.
- **Short paragraphs.** At most four sentences and about 60 words. Use a bullet list for enumerations and a table for comparisons.
- **End with `<KeyIdeas>`** (a bullet list inside), not a tip callout.
- The header already lists the lesson's objectives (in `src/content/objectives.ts`), so the opening paragraph stays short: two or three sentences on why the topic matters.

```mdx
<Columns>
<Column>

Text that explains the idea, with $math$ and **bold** words.

</Column>
<Column>

<NeuronDiagram />

</Column>
</Columns>

<Cards cols={3}>
<Card title="Sigmoid" icon="〰️">Squashes any number into 0 to 1.</Card>
<Card title="tanh" icon="➰">Like sigmoid, centred on 0.</Card>
<Card title="ReLU" icon="📐">max(0, z). Fast, the default.</Card>
</Cards>

<KeyIdeas>

- First idea.
- Second idea.

</KeyIdeas>
```

## Diagrams

Diagrams are static SVG components in `src/components/diagrams/`, one file each, registered for MDX through `src/components/diagrams/index.ts`. Write them like this:

- Wrap the SVG in `<DiagramFrame caption="...">` from `../content/Layout`.
- Use `viewBox` with `className="w-full h-auto"` so they scale. Keep text at least 12 units high at the intended width.
- Theme: text and lines use `currentColor` (the frame sets `text-foreground`), with `opacity` for secondary elements. Accent fills: `#7c5cff`, `#22d3ee`, `#f472b6`, `#fbbf24`, `#34d399`, usually at 15 to 30 % opacity with a solid stroke. Never hard-code white or black text.
- Accessibility: `role="img"` and an `aria-label` describing what the diagram shows.
- No JavaScript is needed. A gentle SVG `<animate>` (for example dashes flowing along an arrow) is fine; keep it subtle.
- Server components: no `"use client"` unless the diagram has hover or click interaction.

### Animated diagrams

Where a process unfolds over time (a window sliding, values flowing forward, gradients flowing back, boxes being suppressed, a curve being built), use an animated diagram instead of, or next to, a static one. It plays like a GIF while it is on screen, loops, can be paused, and shows a caption for every step. With "reduce motion" turned on in the operating system it starts paused and the reader clicks through the steps. `src/components/diagrams/ConvAnimDiagram.tsx` is the reference.

```tsx
"use client";
import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

const steps: AnimStep[] = [
  { label: "Start: the window is in the top-left corner.", ms: 2000 },
  { label: <>The sum is <b>6</b>.</> },
];

export function MyAnimDiagram() {
  return (
    <AnimatedDiagram title="Short title" steps={steps} ariaLabel="What the whole animation shows" caption="Optional caption">
      {(s) => <svg viewBox="0 0 800 300" className="mx-auto h-auto w-full max-w-4xl">…drawn for step s…</svg>}
    </AnimatedDiagram>
  );
}
```

- Draw the whole picture for step `s`. Between steps, changes to `opacity`, `fill`, `stroke` and CSS `transform` glide (the frame adds the transitions). To move a shape, keep its `x`/`y` fixed and set `style={{ transform: "translate(40px, 0px)" }}`. Changing `x`, `y` or `d` directly makes it jump.
- Transforms are measured from the shape's own box (`transform-box: fill-box`), so `rotate()` turns around the shape's top-left corner. Add `transformOrigin: "center"` to the style to turn it around its middle.
- 4 to 16 steps, each with a one-sentence caption that says what changed and the numbers involved. A step stays on screen for 1.8 s, or longer when its caption takes longer to read; use `ms` only for steps that need even more time.
- Keep it compact: no large empty areas, text at least 12 units high, `size="md"` for small pictures. Same colors and theme rules as static diagrams (`palette.ts` has the five accents).
- A wide picture without its own phone layout gets `phoneScroll`: on phones it keeps a readable size and scrolls sideways.
- Every diagram has an Enlarge button. It comes with the frame, so there is nothing to add.
- The frame always shows a Pause / Play button; a click on the picture does the same, and the arrows stop on a step. The button in the top bar and "Pause all animations" (bottom right) act on the whole site and are remembered in the browser (`src/lib/motion.ts`).
- The state is `<html data-motion="on">` or `"paused">`. The system's "reduce motion" only counts until the reader chooses: the animations then wait, and a message offers to play them. So never write `@media (prefers-reduced-motion)`: in CSS use `html[data-motion="paused"]` (or Tailwind's `motion-safe:` and `motion-reduce:`, which follow it), in React `useMotionPaused()`, in other code `isMotionPaused()`. Any new looping animation needs one of them and its own visible pause button.
- Name it `<Name>AnimDiagram`, export it from `index.ts`, and add it to the table below.

| Diagram | Lesson |
|---|---|
| `<FitLoopAnimDiagram />` (animated) | what-is-ml |
| `<StandardizeAnimDiagram />` (animated) | data-and-features |
| `<OneHotAnimDiagram />` (animated) | data-and-features |
| `<ScalingDistanceDiagram />` | data-and-features |
| `<BestLineAnimDiagram />` (animated) | linear-regression |
| `<MseBuildAnimDiagram />` (animated) | linear-regression |
| `<DescentAnimDiagram />` (animated) | gradient-descent |
| `<LearningRateAnimDiagram />` (animated) | gradient-descent |
| `<SlopeMeaningDiagram />` | gradient-descent |
| `<KnnVoteAnimDiagram />` (animated) | classic-classifiers |
| `<SvmMarginAnimDiagram />` (animated) | classic-classifiers |
| `<KMeansStepsAnimDiagram />` (animated) | classic-classifiers |
| `<KernelLiftAnimDiagram />` (animated) | classic-classifiers |
| `<SlopeProductsDiagram />` | linear-regression |
| `<ReluBumpDiagram />` | multilayer-networks |
| `<XorRemapDiagram />`, `<HiddenSidesAnimDiagram />` (animated) | multilayer-networks |
| `<LrScheduleDiagram />` | optimizers |
| `<MomentumStepsAnimDiagram />` (animated), `<AdamScaleDiagram />`, `<ScheduleNoiseDiagram />` | optimizers |
| `<NeuronAnimDiagram />` (animated) | the-neuron |
| `<NeuronBoundaryAnimDiagram />` (animated), `<NeuronTrainAnimDiagram />` (animated), `<NeuronVoteDiagram />` | the-neuron |
| `<SoftmaxAnimDiagram />` (animated) | loss-and-softmax |
| `<CrossEntropyCurveDiagram />`, `<LogitStepAnimDiagram />` (animated) | loss-and-softmax |
| `<ConvAnimDiagram />` (animated) | convolutions |
| `<NextTokenLossAnimDiagram />` (animated) | how-llms-are-trained |
| `<DocScanAnimDiagram />` (animated) | opencv-image-processing |
| `<PadStrideAnimDiagram />` (animated) | convolutions |
| `<RocBuildAnimDiagram />` (animated) | classification-metrics |
| `<MatchingAnimDiagram />` (animated) | detection-metrics |
| `<XorForwardAnimDiagram />` (animated) | multilayer-networks |
| `<BackpropChainAnimDiagram />` (animated) | backpropagation |
| `<TinyNetBackpropAnimDiagram />` (animated) | backpropagation |
| `<EarlyStoppingAnimDiagram />` (animated) | overfitting |
| `<OptimizerRaceAnimDiagram />` (animated) | optimizers |
| `<FilterCompareAnimDiagram />` (animated) | filters-and-features |
| `<YoloArchitectureAnimDiagram />` (animated) | yolo-family |
| `<YoloVideoAnimDiagram />` (animated) | yolo-family |
| `<YoloSizesDiagram />` | yolo-family |
| `<TwoVsOneStageAnimDiagram />` (animated) | choosing-a-detector |
| `<ParetoFrontDiagram />`, `<FrameBudgetAnimDiagram />` (animated) | choosing-a-detector |
| `<UpsampleAnimDiagram />` (animated) | image-segmentation |
| `<UNetAnimDiagram />` (animated) | image-segmentation |
| `<StrideLossAnimDiagram />` (animated) | small-object-detection |
| `<TilingAnimDiagram />` (animated) | small-object-detection |
| `<RotatedIouAnimDiagram />` (animated) | oriented-object-detection |
| `<AngleWrapAnimDiagram />` (animated) | oriented-object-detection |
| `<FeatureHierarchyDiagram />` | filters-and-features |
| `<ChannelsFilterDiagram />` | cnn-architectures |
| `<ProtoMaskDiagram />` | image-segmentation |
| `<TextMeetsImageDiagram />` | open-vocabulary-detection |
| `<RlhfLoopDiagram />` | how-llms-are-trained |
| `<ClipContrastAnimDiagram />` (animated) | open-vocabulary-detection |
| `<PromptThenDetectAnimDiagram />` (animated) | open-vocabulary-detection |
| `<LastLayerTextDiagram />` | open-vocabulary-detection |
| `<BoxEncodingAnimDiagram />` (animated) | yolo-family |
| `<NmsVsOneToOneAnimDiagram />` (animated) | yolo-family |
| `<SmallObjectResultsDiagram />` | yolo-family |
| `<CannyStepsAnimDiagram />` (animated) | filters-and-features |
| `<HogCellAnimDiagram />` (animated) | filters-and-features |
| `<ViolaJonesCascadeAnimDiagram />` (animated) | filters-and-features |
| `<InceptionAnimDiagram />` (animated) | cnn-architectures |
| `<CnnShapeStepsAnimDiagram />` (animated), `<ResidualGradientAnimDiagram />` (animated) | cnn-architectures |
| `<BatchNormAnimDiagram />` (animated) | overfitting |
| `<ReceptiveFieldAnimDiagram />` (animated) | cnn-architectures |
| `<ThresholdSweepAnimDiagram />` (animated) | classification-metrics |
| `<NmsAnimDiagram />` (animated) | object-detection |
| `<AnchorDecodeAnimDiagram />` (animated) | two-stage-detectors |
| `<YoloCellAnimDiagram />` (animated) | one-stage-detectors |
| `<PrCurveAnimDiagram />` (animated) | detection-metrics |
| `<EmbeddingTrainingAnimDiagram />` (animated) | embeddings |
| `<AttentionAnimDiagram />` (animated) | attention |
| `<RiverBankAnimDiagram />` (animated), `<MultiHeadDiagram />` | attention |
| `<GenerationAnimDiagram />` (animated) | how-llms-generate |
| `<SamplingStepAnimDiagram />` (animated), `<KvCacheAnimDiagram />` (animated), `<ContextBudgetDiagram />` | how-llms-generate |
| `<SftExampleDiagram />`, `<RewardPairAnimDiagram />` (animated) | how-llms-are-trained |
| `<AutogradAnimDiagram />` (animated) | deep-learning-frameworks |
| `<AiFieldsDiagram />`, `<RulesVsLearningDiagram />` | what-is-ml |
| `<LearningKindsDiagram />` | what-is-ml |
| `<DatasetDiagram />` | data-and-features |
| `<LossBowlDiagram />` | linear-regression |
| `<GradientStepDiagram />` | gradient-descent |
| `<NeuronDiagram />` | the-neuron |
| `<SoftmaxPipelineDiagram />` | loss-and-softmax |
| `<NetworkDiagram />` | multilayer-networks |
| `<ChainRuleDiagram />` | backpropagation |
| `<FitSpectrumDiagram />` | overfitting |
| `<ComplexityCurvesDiagram />`, `<DropoutMasksAnimDiagram />` (animated) | overfitting |
| `<OptimizerPathsDiagram />` | optimizers |
| `<ConvSlideDiagram />` | convolutions |
| `<OutputSizeStripsDiagram />`, `<KernelBankDiagram />` | convolutions |
| `<ClassicVsDeepDiagram />` | filters-and-features |
| `<CnnPipelineDiagram />` | cnn-architectures |
| `<DetectionTasksDiagram />` | object-detection |
| `<ConfusionMatrixDiagram />` | classification-metrics |
| `<FasterRcnnDiagram />` | two-stage-detectors |
| `<YoloDiagram />` | one-stage-detectors |
| `<DetectorFamiliesDiagram />` | object-detection, one-stage-detectors |
| `<ApCurveDiagram />` | detection-metrics |
| `<MlStackDiagram />` | python-ml-toolbox |
| `<ArrayShapesDiagram />`, `<AxisSumAnimDiagram />` (animated), `<PipelineFlowAnimDiagram />` (animated) | python-ml-toolbox |
| `<FrameworkTimelineDiagram />` | deep-learning-frameworks |
| `<OpenCvPipelineDiagram />` | opencv-image-processing |
| `<CvProjectDiagram />` | computer-vision-libraries |
| `<EmbeddingLookupDiagram />` | embeddings |
| `<SentenceMatrixDiagram />`, `<CosineAnglesDiagram />` | embeddings |
| `<TransformerBlockDiagram />` | attention |
| `<LlmLoopDiagram />` | how-llms-generate |
| `<LlmTrainingPipelineDiagram />` | how-llms-are-trained |
| `<WeightedSumAnimDiagram />` (animated) | linear-regression |
| `<TreeSplitAnimDiagram />` (animated) | classic-classifiers |
| `<WeightDecayAnimDiagram />` (animated) | overfitting |
| `<PrecisionRecallAnimDiagram />` (animated) | classification-metrics |
| `<SlidingWindowAnimDiagram />` (animated) | object-detection |
| `<RcnnEvolutionAnimDiagram />` (animated) | two-stage-detectors |
| `<FpnAnimDiagram />` (animated) | two-stage-detectors, small-object-detection |
| `<ApToMapAnimDiagram />` (animated) | detection-metrics |
| `<FineTuneAnimDiagram />`, `<ExportCheckAnimDiagram />` (animated) | computer-vision-libraries |
| `<DatasetJourneyAnimDiagram />`, `<KappaAnimDiagram />` (animated) | datasets |
| `<PositionCodeDiagram />`, `<BlockShapesAnimDiagram />` (animated), `<TransformerFamiliesDiagram />` | transformers |
| `<PatchesAnimDiagram />` (animated) | vision-transformers |
| `<GanLoopAnimDiagram />`, `<GanDensityAnimDiagram />` (animated) | gans |
| `<ConditionalGanDiagram />`, `<GanDigitsProgressDiagram />`, `<DiffusionDigitsDiagram />` | image-generation |
| `<CellSeesDiagram />` | yolo-one-pass |
| `<C2fAnimDiagram />`, `<SppfAnimDiagram />` (animated) | yolo-blocks |
| `<YoloStepAnimDiagram />` (animated) | yolo-training |
| `<YoloFilterGrowthDiagram />` | yolo-features |

## Explaining clearly

Three components help make a hard idea concrete. Use them where they add understanding, not in every section.

- `<Analogy>`: an everyday comparison, with `limits` saying where it stops being true. Pick comparisons that hold for the part you explain, and always say where they break.
- `<Compare>`: two to four options side by side on the same rows (a table on wide screens, one card per option on phones). `best` marks, per row, the index of the option that wins that row, or -1. End with a one-line `verdict`.
- `<InShort>`: a one-line summary under a section or a hard passage. Use it instead of a bold "**In short:**" paragraph.

```mdx
<Analogy title="Like walking downhill in fog" icon="🌫️" limits="A real loss surface has millions of directions, not two.">You can't see the valley, but you can feel which way the ground slopes under your feet, so you take a small step that way and feel again.</Analogy>

<Compare title="Batch or stochastic gradient descent?" options={["Full batch", "Mini-batch", "One example"]}
  rows={[["Cost of one step", "All the data", "32 to 512 examples", "1 example"], ["Direction", "Exact", "Close", "Noisy"]]}
  best={[2, 0]} verdict="Mini-batches are the usual choice: cheap steps that still point roughly the right way." />

<InShort>Slopes along a chain multiply, and you collect them from the end backwards.</InShort>
```

## Lesson structure

Every lesson has at least one `<UseCases>` band ("Where this is used"): 3 to 6 real applications of the lesson's idea, each with a sector, a one-line "impact" and, where the decision must be made while the event happens, `realtime`. Put it right after the idea is understood, not only at the end. Keep facts safe: describe what systems do in general (for example "driver-assistance cameras detect pedestrians"), name products only when certain, and give numbers only when they are certain.

```mdx
<UseCases title="Where you meet this" intro="One optional sentence.">
<UseCase sector="Automotive" icon="🚗" title="Emergency braking" realtime impact="The car must decide within a fraction of a second.">A camera network finds pedestrians in every frame...</UseCase>
<UseCase sector="Healthcare" icon="🩺" title="Reading scans" impact="A second pair of eyes for radiologists.">...</UseCase>
</UseCases>
```

1. An opening paragraph (2 to 4 sentences): what problem this lesson solves and why it matters. No `#` title: the page shows the title.
2. Three to six `##` sections. Each builds intuition, then shows a demo or figure, then the math in a `<Callout type="math">`, then code.
3. At least one interactive demo.
4. One or two `<CodeCell>` examples that students run and change.
5. Two `<Exercise>` blocks, from easier to harder.
6. Two `<Quiz>` questions.
7. A final `<KeyIdeas>` block with 3 to 5 bullet points.

Use `<Steps>` for derivations that readers should follow one step at a time.

The `##` headings are the lesson's sections. They get numbers such as 16.4 on the page, in the "On this page" list and in the course outline on the left, which lists every section of every lesson. Keep them short (the outline shows them in a narrow column) and plain text: no math, code or links in a `##` heading.

### Google Colab notebooks

Every lesson gets a notebook in `public/notebooks/` (for example `16-two-stage-detectors.ipynb`), built from the MDX by `scripts/build-notebooks.mjs`. `npm run build` runs it first, and `npm run notebooks` runs it by hand. A notebook has the numbered sections with their first paragraph, every `<CodeCell>`, every `<Exercise>` (instructions, starter, tests, hints and a hidden solution) and the plain ```python blocks written for Colab: blocks that mention Colab, start with `!pip`, or import torch, torchvision, tensorflow, keras, jax, ultralytics, onnxruntime, timm or albumentations. Other plain code blocks stay on the page only. Colab-only blocks must run in a fresh Colab notebook as they are: download any data or photo inside the block, and show images with Matplotlib, because `cv2.imshow` does not work in Colab or in the browser.

The lesson page shows "Open in Colab" in the header and a Colab card at the end. Colab can only open a notebook from a public address. Once the site is in a public GitHub repository, set `NEXT_PUBLIC_COLAB_GITHUB=user/repo/blob/main/public/notebooks` in `.env.local` and the button opens the notebook directly. Without it, the button downloads the notebook and opens Colab, where you upload it. Set `SITE_URL` (for example `https://learn-ml.example.org`) to put links back to the lesson into the notebooks.

Target: 15 to 25 minutes of reading and doing.

## MDX rules that break the build if ignored

- Put a blank line before and after every block inside a component, especially fenced code inside `<CodeCell>`, `<Starter>`, `<Tests>` and `<Solution>`:

  ````mdx
  <CodeCell title="hello.py">

  ```python
  print("hi")
  ```

  </CodeCell>
  ````

- Never write a bare `<` or `{` in normal text. Write "less than", or put it in math (`$a \lt b$`) or in `code`.
- Math: inline `$...$`, display `$$...$$` on their own lines. Use `\lt` and `\gt` inside math. Don't put math in `##` headings.
- Component attributes with text use double quotes. For arrays use braces: `options={["A", "B"]}`.
- Don't start a line inside a component with four spaces of indentation: Markdown treats it as a code block.

## Components

All components are available in every lesson without importing.

### Text blocks

```mdx
<Callout type="info|tip|warning|math|exercise" title="Optional title">Markdown content</Callout>
<Term id="gradient">gradients</Term>
<Figure src="/images/file.gif" caption="Caption" width="80%" />
<YouTube id="aircAruvnKk" />
<ColabButton github="user/repo/blob/main/notebook.ipynb">Text next to the button</ColabButton>
<Steps title="Deriving the update rule">
<Step title="First">Markdown and $math$</Step>
<Step title="Second">…</Step>
</Steps>
<Quiz id="unique-in-lesson" question="…" options={["…", "…", "…"]} answer={1} explanation="…" />
```

### Runnable Python

```mdx
<CodeCell title="file_name.py">

```python
import numpy as np
print(np.arange(5))
```

</CodeCell>
```

Python runs in the browser with Pyodide. Available: the standard library, numpy, matplotlib, pandas, scipy, scikit-learn. Not available: PyTorch, TensorFlow, network access, files. Show PyTorch code as a plain fenced code block (not a CodeCell) and say it runs in Colab.

- Cells on the same page share variables, in page order, like a notebook. Each cell should still run on its own where possible (repeat imports).
- Keep each cell under 2 seconds. Use small data and a fixed random seed (`np.random.default_rng(0)`).
- `plt.show()` displays a figure. The last expression of a cell is printed, like in Jupyter.

### Graded exercises

````mdx
<Exercise id="mse" title="Compute the mean squared error">

Instructions in Markdown, with $math$. Say exactly what the function must return.

<Starter>

```python
import numpy as np

def mse(y_true, y_pred):
    # your code here
    return 0
```

</Starter>

<Tests>

```python
check(lambda: close(mse(np.array([1, 2]), np.array([1, 2])), 0), "perfect predictions give 0")
check(lambda: close(mse(np.array([0, 0]), np.array([1, 3])), 5), "mse([0,0], [1,3]) is 5")
```

</Tests>

<Hint>A first, gentle hint.</Hint>

<Hint>A more direct hint.</Hint>

<Solution>

```python
import numpy as np

def mse(y_true, y_pred):
    return np.mean((y_true - y_pred) ** 2)
```

</Solution>

</Exercise>
````

- `id` must be unique within the lesson; progress is stored as `<lesson>/<id>`.
- Tests run after the student's code, in the same namespace. Write each test as `check(lambda: <condition>, "message")`. The lambda means one crashing test doesn't stop the others. The message describes what should be true, in plain words; students see it.
- `close(a, b, tol=1e-6)` compares numbers or arrays with a tolerance.
- Write 3 to 5 tests: a simple case, an edge case, and an array or shape case.
- The starter code must run without errors and must fail at least one test. The solution must pass all tests.

### Interactive demos

They take no required props:

| Component | What it shows | Lesson |
|---|---|---|
| `<NeuronPlayground />` | One neuron, weight and bias sliders, decision boundary | the-neuron |
| `<ActivationExplorer />` | sigmoid, tanh, ReLU, step and their derivatives | the-neuron |
| `<GradientDescent surface="bowl" />` | Ball rolling down a 1D loss; `surface` is `bowl` or `bumpy` | gradient-descent |
| `<ConvolutionDemo />` | 3×3 kernel sliding over an 8×8 image | convolutions |
| `<DatasetExplorer />` | A small table dataset as rows and columns, a scatter plot of any two features, and a train/test split slider | data-and-features |
| `<LinearRegressionDemo />` | Drag points; shows the best-fit line, residuals as squares and the MSE; manual slope/intercept mode | linear-regression |
| `<SoftmaxDemo />` | Logit sliders, softmax probabilities, temperature, cross-entropy for the chosen true class | loss-and-softmax |
| `<NetworkPlayground />` | Train a small network live on 2D data (circle, XOR, spiral, blobs), choose layers and neurons, see the boundary and loss | multilayer-networks |
| `<BackpropStepper />` | Computational graph of one neuron with squared loss; step through the forward pass, the backward pass and a weight update | backpropagation |
| `<OverfittingDemo />` | Polynomial fit of noisy data: degree slider, L2 slider, training and validation error curves | overfitting |
| `<OptimizerRace />` | SGD, momentum, RMSProp and Adam racing on a 2D loss surface, with a contour and a 3D view | optimizers |
| `<PoolingDemo />` | Max and average pooling on a feature map, with stride | cnn-architectures |
| `<DigitClassifier />` | Draw a digit; a small trained CNN classifies it and shows its feature maps | cnn-architectures |
| `<EmbeddingExplorer />` | Word vectors on a 2D map, nearest neighbours, analogies (king − man + woman) | embeddings |
| `<AttentionDemo />` | Attention heatmap for example sentences; hover a word to see what it attends to | attention |
| `<AttentionMath />` | Query and key vectors you can drag; dot products, softmax and the weighted average, step by step | attention |
| `<FilterPlayground />` | Classic kernels (box and Gaussian blur, sharpen, Sobel, Laplacian, custom) applied to a built-in image or your own photo | filters-and-features |
| `<HogDemo />` | Gradient directions and HOG cell histograms drawn over an image; compares handcrafted and learned filters | filters-and-features |
| `<IouNmsDemo />` | Drag two boxes to see IoU; step through non-maximum suppression on overlapping detections | object-detection |
| `<DetectorPipelines />` | Animated side by side: a two-stage detector (proposals, then classify each) and a one-stage detector (grid predictions in one pass) | object-detection |
| `<ConfusionMatrixDemo />` | Scored examples and a threshold slider: confusion matrix, accuracy, precision, recall and F1 live, with PR and ROC curves and a class-imbalance switch | classification-metrics |
| `<AnchorsDemo />` | Anchors of several scales and aspect ratios over an image; positive and negative anchors by IoU; box offsets decoded into proposals | two-stage-detectors |
| `<RoiAlignDemo />` | A region on a feature map: RoI pooling with rounding vs RoIAlign with bilinear sampling, side by side | two-stage-detectors |
| `<YoloGridDemo />` | An S×S grid over a scene: the cell responsible for each object, per-cell predictions, the output tensor shape, confidence threshold and NMS | one-stage-detectors |
| `<FocalLossDemo />` | Cross-entropy vs focal loss as γ changes, and how much easy background contributes to the total | one-stage-detectors |
| `<MultiScaleDemo />` | Feature maps at three resolutions and which level detects small, medium and large objects (SSD / FPN) | one-stage-detectors |
| `<TensorShapesDemo />` | Scalars to video clips as nested blocks: shape, ndim, dtype and memory; NHWC vs NCHW; what an index selects | python-ml-toolbox |
| `<BroadcastingDemo />` | Two shapes aligned from the right, the stretched copies and the result shape, or which axis fails | python-ml-toolbox |
| `<FrameworkCompare />` | One concept (tensor, GPU, gradients, model, training, saving, deploying) side by side in PyTorch, Keras and NumPy, with matching lines | deep-learning-frameworks |
| `<TrainingLoopDemo />` | The five steps of a training loop animated on a small linear model, with the PyTorch line or the Keras equivalent for each step | deep-learning-frameworks |
| `<OpenCvLab />` | A pipeline builder that runs in the browser: add, reorder and tune OpenCV-style steps, see each result, and copy the matching Python code | opencv-image-processing |
| `<ColorSpaceDemo />` | RGB and HSV values of a color, and an HSV range mask on an image | opencv-image-processing |
| `<MorphologyDemo />` | Erosion, dilation, opening and closing on a small binary image, with kernel shape, size and iterations | opencv-image-processing |
| `<GeometryDemo />` | Drag four corners of a tilted document; the homography straightens it | opencv-image-processing |
| `<AugmentationDemo />` | Flips, rotations, crops and color changes on an image with a bounding box that moves with it; warns when a transform breaks the label | computer-vision-libraries |
| `<CvStackExplorer />` | Pick a task and a project stage to see the libraries to use, with install commands and short examples | computer-vision-libraries |
| `<YoloTimelineExplorer />` | Every YOLO version from v1 to YOLO26 by era and developer, with COCO AP charts and a two-version comparison | yolo-family |
| `<TaskAlignedDemo />` | The task-aligned assigner t = s^α · u^β on a small and a large object: which anchor points become the top-k positives | yolo-family |
| `<MosaicDemo />` | Mosaic augmentation: four scenes stitched around a movable centre, boxes cut and shifted, YOLO label lines | yolo-family |
| `<SpeedAccuracyExplorer />` | Detectors on PASCAL VOC 2007 (mAP against FPS, log scale, real-time band) and on COCO, with the setting and source of each value | choosing-a-detector |
| `<RealTimeBudgetDemo />` | A frame budget in milliseconds: camera rate, stage times, NMS that grows with the objects, fits or drops frames | choosing-a-detector |
| `<DetectorChooser />` | Six questions about the job and the hardware, and the recommended detector family with its reasons | choosing-a-detector |
| `<ClassifierPlayground />` | Decision regions of k-NN, linear and RBF SVM, a decision tree and a random forest on 2D datasets you can edit | classic-classifiers |
| `<KMeansDemo />` | k-means step by step, with the within-cluster sum of squares and an elbow chart | classic-classifiers |
| `<BagOfWordsDemo />` | Sentences to vocabulary, count or TF-IDF vectors, cosine similarity, and a tiny spam filter | classic-classifiers |
| `<SegmentationTypesDemo />` | One street scene as original, boxes, semantic, instance and panoptic segmentation, with class and object id on hover | image-segmentation |
| `<TinyTransformerDemo />` | Four trained one-block transformers reverse or sort six digits, with and without positions; attention arcs and a score on 200 inputs | transformers |
| `<PatchTokensDemo />` | Patch size and picture size against the number of tokens and attention scores | vision-transformers |
| `<VitDigitDemo />` | A trained vision transformer reads a drawn digit; attention of the class token; shuffled patches | vision-transformers |
| `<GanPlayground />` | A GAN on points in the plane, trained live; balance, mode collapse, a judge that is too strong | gans |
| `<DigitGeneratorDemo />` | A trained conditional GAN draws a requested digit; noise interpolation; the CNN reads the results | image-generation |
| `<DiffusionDemo />` | Noise added to points and removed again in 1, 3, 10 or 40 steps | image-generation |
| `<YoloXrayDemo />` | A photo goes through YOLOX-nano; the maps of every stage and the view of one cell | yolo-one-pass |
| `<YoloCellDemo />` | Any of the 3,549 cells of YOLOX-nano: its scores, its raw numbers and its box | yolo-one-pass |
| `<YoloFunnelDemo />` | Score threshold and NMS on all answers of YOLOX-nano | yolo-one-pass |
| `<YoloBlocksDemo />` | Conv, residual block, C3, C2f and SPPF with their maps and weights | yolo-blocks |
| `<YoloAnatomyDemo />` | Every layer of YOLOv8, YOLO11, YOLOv12 and YOLO26 in five sizes | yolo-blocks |
| `<MiniYoloTrainDemo />` | A tiny YOLO trains live in a worker; losses, boxes and filters | yolo-training |
| `<BoxLossDemo />` | IoU, GIoU, DIoU and CIoU push a box to its target | yolo-training |
| `<DflDemo />` | One side of a box as 16 probabilities, trained on sharp, blurred or two-way edges | yolo-training |
| `<FeatureBirthDemo />` | A small YOLO at seven moments of its training, on shapes you can drag | yolo-features |
| `<FeatureHuntDemo />` | The strongest pieces for a feature, and what breaks without it | yolo-features |
| `<YoloLookDemo />` | Occlusion map of a detection of YOLOX-nano | yolo-features |
| `<YoloStressDemo />` | YOLOX-nano on darker, foggy, blurred, noisy and smaller photos | yolo-experiments |
| `<TwoWaysDemo />` | A one-stage and a two-stage network on the same picture: stages, boxes, work and time | one-vs-two-stage |
| `<SecondLookDemo />` | One proposal set by hand; the trained second stage names it and corrects the box | one-vs-two-stage |
| `<DetectorCostDemo />` | Work and time of Faster R-CNN, RetinaNet and FCOS by part, for 10 to 2,000 proposals | one-vs-two-stage |
| `<FairTestDemo />` | Five trainings of three small detectors: AP by IoU, size, crowding and proposals | one-vs-two-stage |
| `<SameToolboxDemo />` | Published AP and work of ten torchvision detectors | one-vs-two-stage |
| `<ShrinkingObjectDemo />` | An object from 8 to 128 px pooled at strides 8, 16 and 32: cells covered, points inside the box, IoU after a shift | small-object-detection |
| `<TilingDemo />` | A full-HD frame cut into overlapping tiles: object sizes after resizing, model runs, duplicates and the merge, time against 33 ms | small-object-detection |
| `<SmallObjectStrategyDemo />` | Questions about the job and the hardware, and a ranked list of small-object remedies with reasons | small-object-detection |
| `<OrientedBoxDemo />` | A ship or plane with angle, width and height: corners, upright box, wasted share, canonical form and both label lines | oriented-object-detection |
| `<RotatedNmsDemo />` | Ships moored side by side: NMS with upright or rotated boxes, ships found against the true count | oriented-object-detection |
| `<AerialObbDemo />` | An aerial tile with planes, ships and vehicles: upright or oriented boxes, background per class, label lines | oriented-object-detection |
| `<MaskMetricsDemo />` | Paint a predicted mask on a 12 × 12 grid: TP, FP, FN, IoU, Dice and pixel accuracy | image-segmentation |
| `<PromptSegmentDemo />` | Click points or draw a box to get three candidate masks (region growing that imitates SAM's interaction) | image-segmentation |
| `<ClipMatchDemo />` | Drawn images and typed class names compared by cosine similarity (a toy text encoder), with a temperature slider | open-vocabulary-detection |
| `<OpenVocabDetectDemo />` | Typed prompts scored against candidate regions of a street scene, with a threshold and NMS | open-vocabulary-detection |
| `<IntegralImageDemo />` | Drag a rectangle: its pixel sum from four look-ups in the integral image, checked against the direct sum | filters-and-features |
| `<LbpDemo />` | Click a pixel: its 8 neighbour bits, the LBP code, the code image and its histogram, unchanged by brightness | filters-and-features |
| `<SeparableConvDemo />` | Standard vs depthwise separable convolution: multiplications, parameters and their ratio for any k, C, K and image size | cnn-architectures |
| `<ApCalculatorDemo />` | Ranked detections over a few images: TP/FP matching at an IoU threshold, precision and recall row by row, the PR curve and the AP area; per-class AP to mAP and COCO's IoU sweep | detection-metrics |
| `<TokenizerDemo />` | Type text and see it split into tokens with ids; watch byte-pair merges build the vocabulary | how-llms-generate |
| `<NextTokenDemo />` | A small language model trained in the browser: next-token probabilities, temperature and top-k, generation one token at a time | how-llms-generate |
| `<LlmTrainingStages />` | The same prompt answered after pretraining, after instruction fine-tuning and after RLHF, with what each stage changes | how-llms-are-trained |
| `<AnnotationFormatDemo />` | Drag and resize boxes on a street picture; the same labels live as YOLO txt, COCO JSON and Pascal VOC XML, with an image size switch and common mistakes shown with their IoU | datasets |
| `<SplitLeakageDemo />` | Video frames split at random or by clip, classified by 1-nearest neighbour: test accuracy against accuracy on brand-new clips, with a test share slider and a seed | datasets |
| `<LabelNoiseDemo />` | k-NN regions on two classes with a share of flipped training labels, a rare-class share and optional wrong test labels: true and measured accuracy, rare-class recall and the always-common baseline | datasets |

## Check your lesson

With the site running (`start.bat` or `npm run dev`), run:

```bash
node scripts/check-lessons.mjs <lesson-slug>
```

It opens the lesson in Edge, runs every code cell, and runs every exercise twice: the starter code must fail at least one test and the solution must pass them all. It also reports broken math and page errors. Fix everything it reports.

To check the notebooks, run `node scripts/check-notebooks.mjs [slug ...]`. It runs each notebook in the site's Python (setup, code cells, then each solution with its tests, skipping PyTorch cells) and reports any test that does not pass.

To look at a page: `node scripts/screenshot.mjs /lessons/<slug> out.png [dark|light]`.

## The "How to use" guides

Every page tells the reader what it is for, how to start and what to look for, with examples to press. Keep the texts short: a reader should get it in ten seconds.

- **A demo** gets its guide from `src/content/demoGuides.ts`, under its component name: `use` (the question it answers), `start`, and 1 to 4 `examples`. An example puts the demo back in its starting state and then moves its real controls, for example `steps: ["press Moons", "set k, the number = 1"]`. The verbs are listed in `src/components/guide/runSteps.ts`; a label matches the start of the control's visible text. `look` says what to notice, with the numbers the demo really shows: press the example and compare. The guide appears in the lesson and in the gallery by itself, inside `DemoFrame`.
- **A page** gets its guide from `src/content/pageGuides.ts` through `<PageGuide>`. Closing it is remembered per page.
- **A lesson** needs nothing: `LessonGuide` picks its examples from the lesson's demos and animations.
- **A Playground lab** has its examples in `src/components/playground/labGuides.ts`.
- `/guide` lists all of them. `node scripts/check-guides.mjs` fails when a demo has no guide, a step uses an unknown verb or a link leads nowhere.

## The Playground

The Playground (`/playground`) collects the course's examples in nine labs: Procedures, Train your own, Fix the model, Image operations, Image lab, Detection lab, Live detector, Python examples, and All lesson demos. Its start page searches all of them (`src/components/playground/hub/finder.ts`); new procedures, cases, operations, filters, examples, missions and demos appear in the search by themselves.

- **New demo or diagram in a lesson:** give a demo its guide (see above), and add it to the gallery too, with one entry in `src/components/playground/gallery/catalog.ts` (title, one sentence, lesson slug, section and anchor) and one in `gallery/registry.tsx` (a `dynamic` import, so it loads only when opened). `node scripts/check-gallery.mjs` fails if a lesson uses a component the gallery lacks; `npm run build` runs it first.
- **New procedure:** an algorithm shown step by step. Add its name, sentence, lesson and search words to `src/components/playground/proc/meta.ts`, and the procedure itself to `cnn.tsx`, `detection.tsx`, `classify.tsx`, `train.tsx`, `language.tsx`, `generative.tsx` or `yolo.tsx` with `define()`, then list it in `procedures.ts`. It has these parts:
  - `code(p)`: the whole Python program for the current settings. End a line with `#@name` to mark it; the mark is not shown.
  - `run(p)`: the frames. Each has `at` (the marked line that runs), `note` (one sentence, `**bold**` allowed), `vars`, the state `s` for the picture, and for key steps an `ask` (a question for Predict mode).
  - `View`: the picture of one state. Keep its size the same in every frame, so nothing jumps.
  - `tries`: 2 to 5 examples worth a click, each with what to look for. Check the text against the real result.
  - `check`: a Python expression, such as `out.ravel()`. After the program runs, it must equal the `result` that `run(p)` returns.

  Run `node scripts/check-procedures.mjs`: it plays every setting and compares the animation with real Python. The lesson named in `meta.ts` links to the procedure automatically.
- **New case for "Fix the model":** train a small model with a real fault in `scripts/build-cases.py`, and really try every repair you offer, the wrong ones too. Then add the story, four clues, four faults and three repairs to `src/components/playground/fix/cases.ts`, taking the numbers from `results.json`. Clues that show a healthy part are welcome. The lesson named in the case links to it automatically.
- **"Train your own"** (`src/components/playground/teach/`): `features.ts` runs the frozen network, `head.ts` trains the small layer, `sets.ts` draws the ready-made pictures. The emoji look different on each system, so its texts must not promise exact scores.
- **New worked example:** consider a mission in `src/components/playground/missions.ts` (a question, steps, what to look for with the lesson's numbers, and one check question). Lessons with missions get a "Practice this in the Playground" card automatically.
- **Python worked examples:** put them under the "From the lessons" topic in `src/components/playground/python/lessons.ts`, printing exactly the lesson's numbers.
