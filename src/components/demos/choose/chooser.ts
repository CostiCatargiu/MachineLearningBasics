// Questions and scoring of the DetectorChooser in lesson 19. The rules are simple and visible on
// purpose: each answer adds or removes points, with the reason shown to the reader.

export type CandId = "yolo" | "rtdetr" | "retinanet" | "faster" | "mask";

export const CANDIDATES: Record<CandId, { name: string; family: string; models: string; lesson: { href: string; label: string } }> = {
  yolo: {
    name: "YOLO family",
    family: "One-stage",
    models: "YOLO11n or s, YOLO26n or s; m or l when you have time to spare",
    lesson: { href: "/lessons/yolo-family", label: "Lesson 21, The YOLO family" },
  },
  rtdetr: {
    name: "RT-DETR",
    family: "Transformer, end-to-end",
    models: "RT-DETR with a ResNet-50 backbone",
    lesson: { href: "/lessons/one-stage-detectors", label: "Lesson 18, One-stage detectors (DETR)" },
  },
  retinanet: {
    name: "RetinaNet or FCOS",
    family: "One-stage with FPN",
    models: "RetinaNet or FCOS with ResNet-50-FPN (both in torchvision)",
    lesson: { href: "/lessons/one-stage-detectors", label: "Lesson 18, One-stage detectors" },
  },
  faster: {
    name: "Faster R-CNN + FPN",
    family: "Two-stage",
    models: "Faster R-CNN with ResNet-50-FPN (torchvision, Detectron2)",
    lesson: { href: "/lessons/two-stage-detectors", label: "Lesson 17, Two-stage detectors" },
  },
  mask: {
    name: "Mask R-CNN",
    family: "Two-stage with masks",
    models: "Mask R-CNN with ResNet-50-FPN (torchvision, Detectron2)",
    lesson: { href: "/lessons/two-stage-detectors", label: "Lesson 17, Two-stage detectors" },
  },
};

type Effect = Partial<Record<CandId, [number, string]>>;

export type Question = {
  id: string;
  text: string;
  options: { label: string; effect: Effect }[];
};

export const QUESTIONS: Question[] = [
  {
    id: "realtime",
    text: "Does the answer have to come while the scene happens?",
    options: [
      {
        label: "Yes, live video",
        effect: {
          yolo: [3, "Built for live video: one pass with a fixed, small cost per frame."],
          rtdetr: [2, "Real time on a GPU and no NMS, so the time per frame is steady."],
          retinanet: [0, "One pass, but a heavy ResNet-FPN head is slower than a small YOLO."],
          faster: [-2, "The per-region second stage makes live video hard."],
          mask: [-3, "A mask head per region adds more time to an already slow detector."],
        },
      },
      {
        label: "No, offline or in batches",
        effect: {
          faster: [2, "Without a time limit, its precise boxes are worth the extra milliseconds."],
          mask: [1, "Time is not critical, so the per-region heads are affordable."],
          retinanet: [1, "A good accuracy for its cost when time is not critical."],
          yolo: [1, "Still a fine choice, and cheap to run on many images."],
          rtdetr: [1, "Accurate, and fast even without a time limit."],
        },
      },
    ],
  },
  {
    id: "small",
    text: "Are many of the objects small (under about 32 × 32 pixels)?",
    options: [
      {
        label: "Yes, many",
        effect: {
          faster: [2, "FPN plus per-region features handle small objects well."],
          retinanet: [1, "FPN levels with fine strides help small objects."],
          yolo: [1, "Works, but you may need a larger input, a P2 level or a tuned assigner (lesson 21)."],
          rtdetr: [0, "DETR-style models were weak on small objects at first; check on your data."],
        },
      },
      { label: "No, mostly medium or large", effect: { yolo: [1, "Medium and large objects are easy for any modern detector, so the fastest wins."], rtdetr: [1, "Large objects suit global attention."] } },
    ],
  },
  {
    id: "hardware",
    text: "Where will the model run?",
    options: [
      {
        label: "Phone or embedded board",
        effect: {
          yolo: [3, "Nano and small models of 2 to 10 M parameters are made for small chips."],
          rtdetr: [-1, "Attention layers may be slow or unsupported on small chips."],
          retinanet: [-1, "The ResNet-FPN backbone is heavy for small hardware."],
          faster: [-3, "Too heavy for most small boards."],
          mask: [-3, "Too heavy for most small boards."],
        },
      },
      {
        label: "A desktop or server GPU",
        effect: { rtdetr: [2, "On a GPU it gives a high COCO AP at real-time speed."], yolo: [1, "Larger models (m, l, x) use the extra GPU power."], faster: [1, "A GPU makes the two-stage cost affordable."], mask: [1, "A GPU makes the two-stage cost affordable."] },
      },
    ],
  },
  {
    id: "data",
    text: "How many labelled images do you have?",
    options: [
      {
        label: "A few hundred",
        effect: {
          yolo: [1, "Fine-tunes from COCO weights with strong augmentation such as Mosaic."],
          faster: [1, "Fine-tunes well from pretrained weights."],
          mask: [0, "Needs masks drawn for every object, which is slow to label."],
          rtdetr: [-1, "Transformer detectors usually need more data and longer training."],
        },
      },
      { label: "Thousands or more", effect: { rtdetr: [1, "Enough data for a transformer detector to train well."], yolo: [1, "Enough data to train or adapt any size."] } },
    ],
  },
  {
    id: "masks",
    text: "Do you need the exact outline (a mask) of each object?",
    options: [
      {
        label: "Yes, masks",
        effect: {
          mask: [4, "Made for instance masks: a mask branch on every region, with RoIAlign."],
          yolo: [1, "The YOLO package also has segmentation models, at real-time speed."],
          faster: [-3, "Gives boxes only."],
          retinanet: [-3, "Gives boxes only."],
          rtdetr: [-3, "Gives boxes only."],
        },
      },
      { label: "No, boxes are enough", effect: { mask: [-1, "The mask branch would be unused work."] } },
    ],
  },
  {
    id: "export",
    text: "Must the model be exported, for example to ONNX or TensorRT?",
    options: [
      {
        label: "Yes",
        effect: {
          yolo: [2, "Export is built into the package; NMS-free versions export as a single network."],
          rtdetr: [1, "No NMS to re-implement after export."],
          faster: [-1, "RoIAlign and two NMS steps make export harder."],
          mask: [-1, "RoIAlign, NMS and the mask head make export harder."],
        },
      },
      { label: "No, Python is fine", effect: {} },
    ],
  },
];

export const SCENARIOS: { label: string; answers: number[] }[] = [
  { label: "Emergency braking camera", answers: [0, 1, 0, 1, 1, 0] },
  { label: "Drone traffic monitoring", answers: [0, 0, 0, 1, 1, 0] },
  { label: "Medical images, offline", answers: [1, 0, 1, 0, 0, 1] },
  { label: "Satellite images", answers: [1, 0, 1, 1, 1, 1] },
  { label: "Conveyor defects", answers: [0, 1, 1, 0, 1, 0] },
];

export function score(answers: number[]) {
  const ids = Object.keys(CANDIDATES) as CandId[];
  return ids
    .map((id) => {
      const reasons: { pts: number; text: string }[] = [];
      let total = 0;
      QUESTIONS.forEach((q, i) => {
        const e = q.options[answers[i]]?.effect[id];
        if (e) {
          total += e[0];
          reasons.push({ pts: e[0], text: e[1] });
        }
      });
      return { id, total, reasons };
    })
    .sort((a, b) => b.total - a.total || ids.indexOf(a.id) - ids.indexOf(b.id));
}
