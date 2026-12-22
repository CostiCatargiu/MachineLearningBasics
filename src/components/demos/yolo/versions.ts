// The YOLO versions of lesson 21, from the source chapter (Tables 2.1.1 and 2.1.2, Fig. 2.1.2).

export type Group = "redmon" | "wbl" | "ultralytics" | "industry" | "univ";
export type Era = 1 | 2 | 3 | 4;

export type Version = {
  id: string;
  name: string;
  year: number;
  devs: string;
  group: Group;
  era: Era;
  ideas: string[];
  boxes?: "grid cells, no anchors" | "anchors" | "anchor-free";
  post?: "NMS" | "NMS-free" | "NMS-free or NMS (dual head)";
  /** COCO val2017 AP50:95 (%) and parameters (M) of the n and s models, and GFLOPs of the s model (Table 2.1.2). */
  apN?: number;
  parN?: number;
  apS?: number;
  parS?: number;
  flopsS?: number;
  /** Name and year of the row in Table 2.1.2 when they differ from the version. */
  tableName?: string;
  tableYear?: number;
  announced?: boolean;
};

export const GROUPS: Record<Group, { label: string; color: string }> = {
  redmon: { label: "J. Redmon (Darknet)", color: "#fbbf24" },
  wbl: { label: "C.-Y. Wang, A. Bochkovskiy, H.-Y. M. Liao", color: "#7c5cff" },
  ultralytics: { label: "Ultralytics", color: "#22d3ee" },
  industry: { label: "Industry (Megvii, Meituan, Tencent)", color: "#f472b6" },
  univ: { label: "Universities (Tsinghua, Buffalo, UCAS)", color: "#34d399" },
};

export const ERAS: Record<Era, { label: string; years: string }> = {
  1: { label: "Darknet", years: "2016 to 2018" },
  2: { label: "Bag of freebies", years: "2020 to 2022" },
  3: { label: "Unified anchor-free frameworks", years: "2023 to 2024" },
  4: { label: "Attention and end-to-end", years: "2025 to 2026" },
};

export const VERSIONS: Version[] = [
  {
    id: "v1",
    name: "YOLOv1",
    year: 2016,
    devs: "Redmon et al.",
    group: "redmon",
    era: 1,
    ideas: ["Detection as one regression on an S × S grid", "45 FPS and 63.4% mAP on PASCAL VOC 2007", "Fewer background errors than Fast R-CNN, but weak on small objects in groups"],
    boxes: "grid cells, no anchors",
    post: "NMS",
  },
  {
    id: "v2",
    name: "YOLOv2",
    year: 2017,
    devs: "Redmon, Farhadi",
    group: "redmon",
    era: 1,
    ideas: ["Anchor shapes from k-means clustering", "Batch normalization, Darknet-19 backbone", "Multi-scale training", "76.8% mAP at 67 FPS on VOC 2007"],
    boxes: "anchors",
    post: "NMS",
  },
  {
    id: "v3",
    name: "YOLOv3",
    year: 2018,
    devs: "Redmon, Farhadi",
    group: "redmon",
    era: 1,
    ideas: ["Residual Darknet-53 backbone", "Predictions at 3 scales, 3 anchors each", "Independent logistic classifiers instead of softmax", "57.9% AP50 on COCO in 51 ms, 3.8 times faster than RetinaNet at a similar AP50"],
    boxes: "anchors",
    post: "NMS",
  },
  {
    id: "v4",
    name: "YOLOv4",
    year: 2020,
    devs: "Bochkovskiy, Wang, Liao",
    group: "wbl",
    era: 2,
    ideas: ["CSPDarknet53 backbone, SPP and a PANet neck", "Bag of freebies: Mosaic augmentation, DropBlock, CIoU loss", "Mish activation", "43.5% AP on COCO at about 65 FPS on a V100"],
    boxes: "anchors",
    post: "NMS",
  },
  {
    id: "v5",
    name: "YOLOv5",
    year: 2020,
    devs: "Ultralytics",
    group: "ultralytics",
    era: 2,
    ideas: ["A PyTorch codebase, published without a paper", "Five model scales, n to x", "Simple export to ONNX and TensorRT; the most used YOLO in practice"],
    boxes: "anchors",
    post: "NMS",
    apN: 28.0,
    parN: 1.9,
    apS: 37.4,
    parS: 7.2,
    flopsS: 16.5,
  },
  {
    id: "yolox",
    name: "YOLOX",
    year: 2021,
    devs: "Megvii",
    group: "industry",
    era: 2,
    ideas: ["Anchor-free", "Decoupled head: separate branches for classes and boxes", "SimOTA dynamic label assignment", "50.0% AP at 68.9 FPS with the large model"],
    boxes: "anchor-free",
    post: "NMS",
    apS: 40.5,
    parS: 9.0,
    flopsS: 26.8,
  },
  {
    id: "v6",
    name: "YOLOv6",
    year: 2022,
    devs: "Meituan",
    group: "industry",
    era: 2,
    ideas: ["Reparameterizable blocks", "Self-distillation", "Anchor-aided training", "Built for industrial use"],
    boxes: "anchor-free",
    post: "NMS",
    apN: 37.5,
    parN: 4.7,
    apS: 45.0,
    parS: 18.5,
    flopsS: 45.3,
    tableName: "YOLOv6-3.0",
    tableYear: 2023,
  },
  {
    id: "v7",
    name: "YOLOv7",
    year: 2022,
    devs: "Wang, Bochkovskiy, Liao",
    group: "wbl",
    era: 2,
    ideas: ["E-ELAN backbone", "Planned reparameterization", "Label assignment guided by the lead head", "51.4% AP on COCO at 161 FPS"],
    boxes: "anchors",
    post: "NMS",
  },
  {
    id: "v8",
    name: "YOLOv8",
    year: 2023,
    devs: "Ultralytics",
    group: "ultralytics",
    era: 3,
    ideas: ["C2f blocks", "Anchor-free decoupled head", "Task-aligned assigner (TAL)", "CIoU + DFL box loss", "Detection, segmentation, pose and classification in one package"],
    boxes: "anchor-free",
    post: "NMS",
    apN: 37.3,
    parN: 3.2,
    apS: 44.9,
    parS: 11.2,
    flopsS: 28.6,
  },
  {
    id: "world",
    name: "YOLO-World",
    year: 2024,
    devs: "Tencent AI Lab",
    group: "industry",
    era: 3,
    ideas: ["Open-vocabulary detection: the classes are given as text", "Text embeddings fused into the neck (RepVL-PAN)"],
    boxes: "anchor-free",
    post: "NMS",
  },
  {
    id: "v9",
    name: "YOLOv9",
    year: 2024,
    devs: "Wang, Yeh, Liao",
    group: "wbl",
    era: 3,
    ideas: ["Programmable gradient information (PGI): a reversible auxiliary branch used only in training", "GELAN architecture"],
    boxes: "anchor-free",
    post: "NMS",
    apN: 38.3,
    parN: 2.0,
    apS: 46.8,
    parS: 7.2,
    flopsS: 26.7,
  },
  {
    id: "v10",
    name: "YOLOv10",
    year: 2024,
    devs: "Tsinghua University",
    group: "univ",
    era: 3,
    ideas: ["Consistent dual assignments: one-to-many and one-to-one heads trained together", "The first NMS-free YOLO", "Partial self-attention"],
    boxes: "anchor-free",
    post: "NMS-free",
    apN: 38.5,
    parN: 2.3,
    apS: 46.3,
    parS: 7.2,
    flopsS: 21.6,
  },
  {
    id: "v11",
    name: "YOLO11",
    year: 2024,
    devs: "Ultralytics",
    group: "ultralytics",
    era: 3,
    ideas: ["C3k2 blocks and a C2PSA attention block", "YOLO11m: 51.5% AP against 50.2% for YOLOv8m, with about 22% fewer parameters"],
    boxes: "anchor-free",
    post: "NMS",
    apN: 39.5,
    parN: 2.6,
    apS: 47.0,
    parS: 9.4,
    flopsS: 21.6,
  },
  {
    id: "v12",
    name: "YOLOv12",
    year: 2025,
    devs: "Tian, Ye, Doermann",
    group: "univ",
    era: 4,
    ideas: ["Area attention: attention inside four regions of the feature map", "R-ELAN blocks and FlashAttention", "The first attention-centric YOLO", "YOLOv12-N: 40.6% AP at 1.64 ms on a T4"],
    boxes: "anchor-free",
    post: "NMS",
    apN: 40.6,
    parN: 2.6,
    apS: 48.0,
    parS: 9.3,
    flopsS: 23.3,
  },
  {
    id: "v13",
    name: "YOLOv13",
    year: 2025,
    devs: "Lei et al. (Tsinghua)",
    group: "univ",
    era: 4,
    ideas: ["Hypergraph correlations (HyperACE) instead of pairwise attention", "FullPAD: improved features sent through the whole network", "+1.5 AP over YOLOv12-N for the nano model, per its authors"],
    boxes: "anchor-free",
    post: "NMS",
    apN: 41.6,
    parN: 2.5,
    apS: 48.0,
    parS: 9.0,
    flopsS: 20.8,
  },
  {
    id: "v26",
    name: "YOLO26",
    year: 2026,
    devs: "Ultralytics",
    group: "ultralytics",
    era: 4,
    ideas: [
      "No DFL: simpler export and quantization",
      "Dual head: NMS-free one-to-one inference, or NMS",
      "MuSGD optimizer, a mix of SGD and Muon",
      "Progressive loss and STAL label assignment for small targets",
      "40.9 to 57.5% AP at 1.7 to 11.8 ms on a T4; the NMS-free mode loses under 0.8 AP",
    ],
    boxes: "anchor-free",
    post: "NMS-free or NMS (dual head)",
    apN: 40.9,
    parN: 2.4,
    apS: 48.6,
    parS: 9.5,
    flopsS: 20.9,
  },
  {
    id: "v27",
    name: "YOLO27",
    year: 2026,
    devs: "Ultralytics (announced)",
    group: "ultralytics",
    era: 4,
    ideas: ["Transformer decoders in the larger models", "Only preliminary results so far"],
    announced: true,
  },
];

/** Rows of Table 2.1.2, with x positions for the year chart (versions of one year side by side). */
export const TABLE = (() => {
  const rows = VERSIONS.filter((v) => v.apS !== undefined).map((v) => ({ v, name: v.tableName ?? v.name, year: v.tableYear ?? v.year }));
  return rows.map((r) => {
    const same = rows.filter((o) => o.year === r.year);
    const i = same.indexOf(r);
    return { ...r, x: r.year + (i + 0.5) / same.length };
  });
})();
