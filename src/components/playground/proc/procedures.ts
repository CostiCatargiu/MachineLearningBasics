import { bnorm, conv, pool } from "./cnn";
import { bayes, knn, logreg, metrics, softmax, split, svm } from "./classify";
import { anchors, ap, decode, iou, nms, proposals, roi, sliding } from "./detection";
import { ganStep, noising, patches, positions } from "./generative";
import { attention, beam, bpe, lmloss, sampling, search } from "./language";
import { assignCells, ciou, dfl, sppf } from "./yolo";
import { roiSampling, twoStagePass } from "./stages";
import { backprop, gd, kfold, kmeans } from "./train";
import type { AnyProcedure, GroupId } from "./types";

export const PROC_GROUPS: { id: GroupId; label: string; about: string }[] = [
  { id: "cnn", label: "Inside a CNN", about: "How an image becomes a feature map." },
  { id: "detect", label: "Object detection", about: "From searching the image to one graded box per object, in the order a two-stage detector does it." },
  { id: "yolo", label: "Inside YOLO", about: "Four steps that turn a network into a modern YOLO: who learns what, wide context, and two losses for the box." },
  { id: "classify", label: "Classification", about: "Five ways to decide on a class, then how to read and grade the answer." },
  { id: "train", label: "Training and validation", about: "How a model learns, how you check it, and how to find groups without labels." },
  { id: "llm", label: "Language models", about: "From text to tokens, through attention, to the next word; then how such a model is graded and how it looks things up." },
  { id: "gen", label: "Creating pictures", about: "How a picture becomes tokens, how two networks train each other, and how diffusion learns from noise." },
];

/** Every procedure, in the order of the lab. */
export const PROCEDURES: AnyProcedure[] = [
  conv, bnorm, pool,
  sliding, proposals, iou, anchors, decode, roi, nms, twoStagePass, roiSampling, ap,
  assignCells, sppf, ciou, dfl,
  knn, logreg, svm, split, bayes, softmax, metrics,
  gd, backprop, kfold, kmeans,
  bpe, positions, attention, sampling, beam, lmloss, search,
  patches, ganStep, noising,
];
export const PROC_BY_ID: Record<string, AnyProcedure> = Object.fromEntries(PROCEDURES.map((p) => [p.id, p]));
