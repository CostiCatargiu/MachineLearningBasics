import { DiagramFrame } from "../content/Layout";

const CYAN = "#22d3ee";
const VIOLET = "#7c5cff";
const AMBER = "#fbbf24";
const GREEN = "#34d399";

const BW = 168;
const BH = 122;
const GAP = 30;
const X0 = 20;
const ROW1 = 28;
const ROW2 = 214;

type StepSpec = { title: string; fns: string[]; color: string };

const STEPS: StepSpec[] = [
  { title: "Read", fns: ["cv2.imread", "cv2.VideoCapture"], color: CYAN },
  { title: "Convert color", fns: ["cv2.cvtColor", "cv2.inRange"], color: VIOLET },
  { title: "Geometry", fns: ["cv2.resize", "cv2.warpAffine", "cv2.warpPerspective"], color: VIOLET },
  { title: "Filter", fns: ["cv2.GaussianBlur", "cv2.medianBlur", "cv2.createCLAHE"], color: VIOLET },
  { title: "Threshold, edges", fns: ["cv2.threshold", "cv2.adaptiveThreshold", "cv2.Canny"], color: AMBER },
  { title: "Morphology", fns: ["cv2.erode", "cv2.dilate", "cv2.morphologyEx"], color: AMBER },
  { title: "Contours, features", fns: ["cv2.findContours", "cv2.ORB_create", "cv2.matchTemplate"], color: GREEN },
  { title: "Measure, draw", fns: ["cv2.contourArea", "cv2.boundingRect", "cv2.rectangle"], color: GREEN },
  { title: "Write, show", fns: ["cv2.imwrite", "plt.imshow"], color: CYAN },
];

const colX = (i: number) => X0 + i * (BW + GAP);

function Box({ i, x, y }: { i: number; x: number; y: number }) {
  const s = STEPS[i];
  return (
    <g>
      <rect x={x} y={y} width={BW} height={BH} rx={14} fill={s.color} fillOpacity={0.15} stroke={s.color} strokeWidth={1.8} />
      <circle cx={x + 20} cy={y + 22} r={11} fill={s.color} fillOpacity={0.35} stroke={s.color} strokeWidth={1.3} />
      <text x={x + 20} y={y + 26.5} textAnchor="middle" fontSize={12.5} fontWeight={700} fill="currentColor">
        {i + 1}
      </text>
      <text x={x + 38} y={y + 27} fontSize={15} fontWeight={600} fill="currentColor">
        {s.title}
      </text>
      {s.fns.map((f, j) => (
        <text key={f} x={x + 11} y={y + 58 + j * 21} fontSize={12} fontFamily="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" fill="currentColor" opacity={0.8}>
          {f}
        </text>
      ))}
    </g>
  );
}

function Arrow({ x1, x2, y }: { x1: number; x2: number; y: number }) {
  return <line x1={x1 + 3} y1={y} x2={x2 - 5} y2={y} stroke="currentColor" strokeWidth={1.8} markerEnd="url(#ocv-arrow)" />;
}

export function OpenCvPipelineDiagram() {
  const mid1 = ROW1 + BH / 2;
  const mid2 = ROW2 + BH / 2;
  const legend: [string, string][] = [
    [CYAN, "in and out"],
    [VIOLET, "prepare the image"],
    [AMBER, "make it black and white"],
    [GREEN, "find and measure"],
  ];
  return (
    <DiagramFrame caption="A typical OpenCV pipeline. The first steps turn an image into a cleaner image; thresholding turns it into black and white; the last steps turn white regions into numbers: counts, sizes and positions. Most projects use only some of the steps.">
      <svg
        viewBox="0 0 1000 420"
        className="h-auto w-full"
        role="img"
        aria-label="Nine steps of an OpenCV pipeline with their main functions. 1 Read: cv2.imread, cv2.VideoCapture. 2 Convert color: cv2.cvtColor, cv2.inRange. 3 Geometry: cv2.resize, cv2.warpAffine, cv2.warpPerspective. 4 Filter: cv2.GaussianBlur, cv2.medianBlur, cv2.createCLAHE. 5 Threshold and edges: cv2.threshold, cv2.adaptiveThreshold, cv2.Canny. 6 Morphology: cv2.erode, cv2.dilate, cv2.morphologyEx. 7 Contours and features: cv2.findContours, cv2.ORB_create, cv2.matchTemplate. 8 Measure and draw: cv2.contourArea, cv2.boundingRect, cv2.rectangle. 9 Write and show: cv2.imwrite, plt.imshow."
      >
        <defs>
          <marker id="ocv-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0L10 5L0 10z" fill="currentColor" />
          </marker>
        </defs>

        {[0, 1, 2, 3, 4].map((i) => (
          <Box key={i} i={i} x={colX(i)} y={ROW1} />
        ))}
        {[0, 1, 2, 3].map((i) => (
          <Arrow key={i} x1={colX(i) + BW} x2={colX(i + 1)} y={mid1} />
        ))}

        <path
          d={`M${colX(4) + BW / 2} ${ROW1 + BH + 3} V${(ROW1 + BH + ROW2) / 2} H${colX(0) + BW / 2} V${ROW2 - 5}`}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          strokeDasharray="6 5"
          markerEnd="url(#ocv-arrow)"
        >
          <animate attributeName="stroke-dashoffset" from="22" to="0" dur="1.6s" repeatCount="indefinite" />
        </path>

        {[5, 6, 7, 8].map((i) => (
          <Box key={i} i={i} x={colX(i - 5)} y={ROW2} />
        ))}
        {[0, 1, 2].map((i) => (
          <Arrow key={i} x1={colX(i) + BW} x2={colX(i + 1)} y={mid2} />
        ))}

        <g transform={`translate(${colX(4)}, ${ROW2 + 6})`} fill="currentColor">
          <text x={0} y={14} fontSize={13} fontWeight={600}>
            What flows along
          </text>
          <text x={0} y={40} fontSize={12.5} opacity={0.8}>
            1 to 4: color or gray
          </text>
          <text x={0} y={58} fontSize={12.5} opacity={0.8}>
            image, uint8
          </text>
          <text x={0} y={82} fontSize={12.5} opacity={0.8}>
            5 and 6: black and white
          </text>
          <text x={0} y={106} fontSize={12.5} opacity={0.8}>
            7 and 8: points, boxes
          </text>
        </g>

        <g fontSize={13} fill="currentColor" transform="translate(140, 392)">
          {legend.map(([c, t], i) => (
            <g key={t} transform={`translate(${i * 190}, 0)`}>
              <rect x={0} y={-11} width={26} height={16} rx={6} fill={c} fillOpacity={0.2} stroke={c} strokeWidth={1.3} />
              <text x={34} y={2}>
                {t}
              </text>
            </g>
          ))}
        </g>
      </svg>
    </DiagramFrame>
  );
}
