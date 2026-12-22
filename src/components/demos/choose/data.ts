// Published speed and accuracy values for lesson 19 (choosing a detector).
// Every value comes from the papers named in `source`; settings differ between rows.

import { VERSIONS } from "../yolo/versions";

export type Family = "classic" | "two" | "one" | "detr";

export const FAMILIES: Record<Family, { label: string; color: string }> = {
  classic: { label: "Hand-made features", color: "#a3a3a3" },
  two: { label: "Two-stage", color: "#f472b6" },
  one: { label: "One-stage", color: "#22d3ee" },
  detr: { label: "Transformer (DETR-style)", color: "#a78bfa" },
};

export type VocPoint = {
  id: string;
  name: string;
  family: Family;
  map: number;
  fps: number;
  setting: string;
  source: string;
};

/** mAP (%) on the PASCAL VOC 2007 test set against frames per second. */
export const VOC: VocPoint[] = [
  {
    id: "dpm",
    name: "DPM v5",
    family: "classic",
    map: 33.7,
    fps: 0.07,
    setting: "HOG features and deformable parts, before deep learning.",
    source: "mAP from the R-CNN paper; speed from the comparison table of the YOLO paper.",
  },
  {
    id: "rcnn",
    name: "R-CNN",
    family: "two",
    map: 58.5,
    fps: 1 / 13,
    setting: "AlexNet backbone, about 2,000 proposals, one CNN pass per proposal: about 13 s per image on a GPU.",
    source: "R-CNN paper. With VGG-16 it took about 47 s per image.",
  },
  {
    id: "fast",
    name: "Fast R-CNN",
    family: "two",
    map: 70.0,
    fps: 0.5,
    setting: "VGG-16, trained on VOC 2007 + 2012. Most of the 2 s per image is selective search on the CPU.",
    source: "mAP from the Fast R-CNN paper; speed from the comparison table of the YOLO paper.",
  },
  {
    id: "faster-vgg",
    name: "Faster R-CNN (VGG-16)",
    family: "two",
    map: 73.2,
    fps: 5,
    setting: "VGG-16, trained on VOC 2007 + 2012, about 300 proposals from the RPN (about 10 ms).",
    source: "Faster R-CNN paper.",
  },
  {
    id: "faster-zf",
    name: "Faster R-CNN (ZF)",
    family: "two",
    map: 59.9,
    fps: 17,
    setting: "The small ZF backbone, trained on VOC 2007 only.",
    source: "Faster R-CNN paper.",
  },
  {
    id: "yolo",
    name: "YOLO",
    family: "one",
    map: 63.4,
    fps: 45,
    setting: "7 × 7 grid, 448 × 448 input, trained on VOC 2007 + 2012.",
    source: "YOLO paper.",
  },
  {
    id: "fast-yolo",
    name: "Fast YOLO",
    family: "one",
    map: 52.7,
    fps: 155,
    setting: "The small version of YOLO, with 9 instead of 24 convolutional layers.",
    source: "YOLO paper.",
  },
  {
    id: "ssd300",
    name: "SSD300",
    family: "one",
    map: 74.3,
    fps: 46,
    setting: "300 × 300 input, VGG-16, predictions from six feature maps.",
    source: "SSD paper.",
  },
  {
    id: "yolov2",
    name: "YOLOv2",
    family: "one",
    map: 76.8,
    fps: 67,
    setting: "416 × 416 input, Darknet-19 backbone, k-means anchors.",
    source: "YOLOv2 paper.",
  },
];

export type CocoBar = {
  id: string;
  name: string;
  family: Family;
  ap: number;
  /** Where the AP was measured. */
  split: "test-dev" | "val2017";
  setting: string;
  /** Milliseconds per image on an NVIDIA T4 GPU, when the source gives it. */
  t4ms?: number;
  params?: number;
};

const yoloS: CocoBar[] = VERSIONS.filter((v) => v.apS !== undefined).map((v) => ({
  id: `${v.id}-s`,
  name: v.id === "yolox" ? "YOLOX-s" : `${v.tableName ?? v.name}s`,
  family: "one" as const,
  ap: v.apS as number,
  split: "val2017" as const,
  setting: `Small model, 640 × 640 input, ${v.parS} M parameters, ${v.flopsS} GFLOPs (released ${v.tableYear ?? v.year}).`,
  params: v.parS,
}));

/** COCO AP averaged over IoU 0.50 to 0.95 (%). Not directly comparable: different splits, backbones and hardware. */
export const COCO: CocoBar[] = [
  {
    id: "faster-fpn",
    name: "Faster R-CNN + FPN",
    family: "two",
    ap: 36.2,
    split: "test-dev",
    setting: "ResNet-101 with a feature pyramid (FPN paper).",
  },
  {
    id: "retinanet",
    name: "RetinaNet",
    family: "one",
    ap: 39.1,
    split: "test-dev",
    setting: "ResNet-101-FPN, focal loss: the first one-stage detector ahead of the two-stage ones.",
  },
  {
    id: "yolov3",
    name: "YOLOv3",
    family: "one",
    ap: 33.0,
    split: "test-dev",
    setting: "608 × 608 input, 51 ms per image; 57.9% AP at IoU 0.5, close to RetinaNet at 3.8 times the speed.",
  },
  {
    id: "rtdetr",
    name: "RT-DETR (ResNet-50)",
    family: "detr",
    ap: 53.1,
    split: "val2017",
    setting: "Real-time DETR: 108 FPS on a T4 GPU, no NMS.",
    t4ms: 1000 / 108,
  },
  {
    id: "yolov12-n",
    name: "YOLOv12-N",
    family: "one",
    ap: 40.6,
    split: "val2017",
    setting: "Nano model, 2.6 M parameters, 1.64 ms per image on a T4 GPU.",
    t4ms: 1.64,
  },
  {
    id: "yolo26-n",
    name: "YOLO26n",
    family: "one",
    ap: 40.9,
    split: "val2017",
    setting: "Nano model, 2.4 M parameters, 1.7 ms per image on a T4 GPU.",
    t4ms: 1.7,
  },
  {
    id: "yolo26-x",
    name: "YOLO26x",
    family: "one",
    ap: 57.5,
    split: "val2017",
    setting: "The top of the YOLO26 range (40.9 to 57.5% AP): 11.8 ms per image on a T4 GPU.",
    t4ms: 11.8,
  },
  ...yoloS,
];
