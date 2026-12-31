import { DiagramFrame } from "../content/Layout";

const VIOLET = "#7c5cff";
const CYAN = "#22d3ee";
const PINK = "#f472b6";
const AMBER = "#fbbf24";
const GREEN = "#34d399";

const STAGES: { title: string[]; does: string[]; libs: string[]; color: string }[] = [
  { title: ["Collect", "and label"], does: ["draw boxes,", "masks, classes"], libs: ["Label Studio", "CVAT", "FiftyOne"], color: GREEN },
  { title: ["Load and", "decode"], does: ["file to array", "(H, W, 3) uint8"], libs: ["Pillow", "OpenCV", "imageio"], color: CYAN },
  { title: ["Augment"], does: ["random flips,", "crops, colors"], libs: ["Albumentations", "transforms.v2", "OpenCV"], color: CYAN },
  { title: ["Pretrained", "model"], does: ["start from", "ImageNet / COCO"], libs: ["torchvision", "timm", "Hugging Face", "Ultralytics"], color: VIOLET },
  { title: ["Train"], does: ["fine-tune on", "your images"], libs: ["PyTorch", "Keras", "Ultralytics", "Detectron2"], color: VIOLET },
  { title: ["Evaluate"], does: ["on a test set", "never trained on"], libs: ["scikit-learn", "pycocotools", "TorchMetrics", "FiftyOne"], color: AMBER },
  { title: ["Export and", "deploy"], does: ["fast inference", "on the target"], libs: ["ONNX Runtime", "TensorRT", "OpenVINO", "LiteRT", "Core ML"], color: PINK },
];

const BW = 134;
const GAP = 16;
const TOP = 20;
const BOX_H = 104;
const LIB_TOP = TOP + BOX_H + 40;

export function CvProjectDiagram() {
  const width = STAGES.length * BW + (STAGES.length - 1) * GAP + 20;
  const height = LIB_TOP + 5 * 30 + 10;
  return (
    <DiagramFrame caption="The stages of a vision project, left to right, with the libraries typically used at each stage. Evaluation often sends you back: to label more data, to change the augmentation or to train longer.">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full max-sm:min-w-[900px]!"
        role="img"
        aria-label="Seven stages from left to right. 1, collect and label, with Label Studio, CVAT and FiftyOne. 2, load and decode, with Pillow, OpenCV and imageio. 3, augment, with Albumentations, torchvision transforms v2 and OpenCV. 4, pretrained model, with torchvision, timm, Hugging Face and Ultralytics. 5, train, with PyTorch, Keras, Ultralytics and Detectron2. 6, evaluate, with scikit-learn, pycocotools, TorchMetrics and FiftyOne. 7, export and deploy, with ONNX Runtime, TensorRT, OpenVINO, LiteRT and Core ML. A dashed arrow goes from evaluate back to the first stages."
      >
        <defs>
          <marker id="cvproj-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 z" fill="currentColor" />
          </marker>
        </defs>
        {STAGES.map((s, i) => {
          const x = 10 + i * (BW + GAP);
          const cx = x + BW / 2;
          return (
            <g key={i}>
              <rect x={x} y={TOP} width={BW} height={BOX_H} rx={12} fill={s.color} fillOpacity={0.16} stroke={s.color} strokeWidth={1.5} />
              <circle cx={x + 18} cy={TOP + 18} r={11} fill={s.color} fillOpacity={0.4} stroke={s.color} />
              <text x={x + 18} y={TOP + 23} textAnchor="middle" fill="currentColor" fontSize={12} fontWeight={700}>
                {i + 1}
              </text>
              {s.title.map((t, k) => (
                <text key={k} x={cx + 8} y={TOP + 24 + k * 19 - (s.title.length - 1) * 4} textAnchor="middle" fill="currentColor" fontSize={15} fontWeight={700}>
                  {t}
                </text>
              ))}
              {s.does.map((t, k) => (
                <text key={k} x={cx} y={TOP + 72 + k * 16} textAnchor="middle" fill="currentColor" fontSize={13} opacity={0.75}>
                  {t}
                </text>
              ))}
              {i < STAGES.length - 1 && <line x1={x + BW + 3} x2={x + BW + GAP - 3} y1={TOP + BOX_H / 2} y2={TOP + BOX_H / 2} stroke="currentColor" strokeWidth={1.5} markerEnd="url(#cvproj-arrow)" />}
              <line x1={cx} x2={cx} y1={TOP + BOX_H} y2={LIB_TOP - 6} stroke={s.color} strokeOpacity={0.6} strokeDasharray="3 3" />
              {s.libs.map((l, k) => (
                <g key={l}>
                  <rect x={x + 6} y={LIB_TOP + k * 30} width={BW - 12} height={24} rx={12} fill="currentColor" fillOpacity={0.05} stroke={s.color} strokeOpacity={0.55} />
                  <text x={cx} y={LIB_TOP + k * 30 + 16.5} textAnchor="middle" fill="currentColor" fontSize={12.5}>
                    {l}
                  </text>
                </g>
              ))}
            </g>
          );
        })}
        {/* feedback loop from evaluate back to labelling */}
        <path
          d={`M ${10 + 5 * (BW + GAP) + BW / 2} ${TOP} C ${10 + 5 * (BW + GAP) + BW / 2} ${TOP - 18}, ${10 + BW / 2} ${TOP - 18}, ${10 + BW / 2} ${TOP - 1}`}
          fill="none"
          stroke={AMBER}
          strokeOpacity={0.8}
          strokeWidth={1.5}
          strokeDasharray="6 5"
          markerEnd="url(#cvproj-arrow)"
        >
          <animate attributeName="stroke-dashoffset" from="22" to="0" dur="2s" repeatCount="indefinite" />
        </path>
      </svg>
    </DiagramFrame>
  );
}
