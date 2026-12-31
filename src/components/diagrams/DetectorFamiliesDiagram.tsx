import { DiagramFrame } from "../content/Layout";

const VIOLET = "#7c5cff";
const CYAN = "#22d3ee";
const PINK = "#f472b6";

type Node = { name: string; year: string; note: string; color?: string; dashed?: boolean };

const TWO_STAGE: Node[] = [
  { name: "R-CNN", year: "2014", note: "one CNN pass per proposal" },
  { name: "Fast R-CNN", year: "2015", note: "one CNN pass, RoI pooling" },
  { name: "Faster R-CNN", year: "2015", note: "learned proposals (RPN)" },
  { name: "Mask R-CNN", year: "2017", note: "RoIAlign + mask branch" },
];

const ONE_STAGE: Node[] = [
  { name: "YOLO", year: "2016", note: "S × S grid, one pass" },
  { name: "SSD", year: "2016", note: "anchors on several maps" },
  { name: "RetinaNet", year: "2017", note: "focal loss + FPN" },
  { name: "FCOS, CenterNet", year: "2019", note: "anchor-free: points" },
  { name: "DETR", year: "2020", note: "transformer, no NMS", color: PINK, dashed: true },
];

function NodeBox({ x, y, w, node, color }: { x: number; y: number; w: number; node: Node; color: string }) {
  const c = node.color ?? color;
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={w}
        height={92}
        rx={12}
        fill={c}
        fillOpacity={0.16}
        stroke={c}
        strokeWidth={1.6}
        strokeDasharray={node.dashed ? "7 5" : undefined}
      />
      <text x={x + w / 2} y={y + 28} textAnchor="middle" fontSize={16} fontWeight={700} fill="currentColor">
        {node.name}
      </text>
      <text x={x + w / 2} y={y + 50} textAnchor="middle" fontSize={13} fill="currentColor" fillOpacity={0.6}>
        {node.year}
      </text>
      <text x={x + w / 2} y={y + 74} textAnchor="middle" fontSize={13} fill="currentColor" fillOpacity={0.85}>
        {node.note}
      </text>
    </g>
  );
}

function Branch({ nodes, y, x0, w, gap, color, id }: { nodes: Node[]; y: number; x0: number; w: number; gap: number; color: string; id: string }) {
  return (
    <g>
      {nodes.map((n, i) => (
        <NodeBox key={n.name} x={x0 + i * (w + gap)} y={y} w={w} node={n} color={color} />
      ))}
      <g stroke="currentColor" strokeOpacity={0.7} strokeWidth={2} markerEnd={`url(#${id})`}>
        {nodes.slice(1).map((n, i) => {
          const x = x0 + (i + 1) * (w + gap);
          return <line key={n.name} x1={x - gap + 3} x2={x - 4} y1={y + 46} y2={y + 46} />;
        })}
      </g>
    </g>
  );
}

export function DetectorFamiliesDiagram() {
  return (
    <DiagramFrame caption="Two families of deep-learning detectors. Each box adds one main idea to the one before. Dashed: DETR, which replaces anchors and NMS with a transformer.">
      <svg
        viewBox="0 0 1200 420"
        className="h-auto w-full max-sm:min-w-[760px]!"
        role="img"
        aria-label="A family tree of object detectors. Two-stage branch: R-CNN in 2014 runs one CNN pass per proposal; Fast R-CNN in 2015 runs one CNN pass and uses RoI pooling; Faster R-CNN in 2015 learns the proposals with a region proposal network; Mask R-CNN in 2017 adds RoIAlign and a mask branch. One-stage branch: YOLO in 2016 predicts on an S by S grid in one pass; SSD in 2016 uses anchors on several feature maps; RetinaNet in 2017 adds the focal loss and a feature pyramid; FCOS and CenterNet in 2019 are anchor-free and predict from points; DETR in 2020 is transformer-based and needs no non-maximum suppression."
      >
        <defs>
          <marker id="families-arrow" viewBox="0 0 10 10" refX={9} refY={5} markerWidth={7} markerHeight={7} orient="auto">
            <path d="M0 0 L10 5 L0 10 Z" fill="currentColor" fillOpacity={0.75} />
          </marker>
        </defs>

        {/* root */}
        <rect x={14} y={164} width={136} height={92} rx={12} fill="currentColor" fillOpacity={0.06} stroke="currentColor" strokeOpacity={0.45} />
        <text x={82} y={196} textAnchor="middle" fontSize={15} fontWeight={700} fill="currentColor">
          CNN-based
        </text>
        <text x={82} y={216} textAnchor="middle" fontSize={15} fontWeight={700} fill="currentColor">
          detectors
        </text>
        <text x={82} y={240} textAnchor="middle" fontSize={12.5} fill="currentColor" fillOpacity={0.6}>
          from 2014
        </text>
        <g stroke="currentColor" strokeOpacity={0.7} strokeWidth={2} fill="none" markerEnd="url(#families-arrow)">
          <path d="M150 196 C 170 196, 165 112, 186 112" />
          <path d="M150 224 C 170 224, 165 322, 186 322" />
        </g>

        <text x={190} y={42} fontSize={16} fontWeight={700} fill={VIOLET}>
          Two-stage
        </text>
        <text x={282} y={42} fontSize={14} fill="currentColor" fillOpacity={0.75}>
          first propose regions, then classify and refine each one (lesson 17)
        </text>
        <Branch nodes={TWO_STAGE} y={66} x0={190} w={220} gap={36} color={VIOLET} id="families-arrow" />

        <text x={190} y={256} fontSize={16} fontWeight={700} fill={CYAN}>
          One-stage
        </text>
        <text x={282} y={256} fontSize={14} fill="currentColor" fillOpacity={0.75}>
          predict boxes and classes at every position, in one pass (lesson 18)
        </text>
        <Branch nodes={ONE_STAGE} y={276} x0={190} w={178} gap={24.5} color={CYAN} id="families-arrow" />

        <text x={190} y={404} fontSize={12.5} fill="currentColor" fillOpacity={0.6}>
          Feature pyramid networks (FPN, 2017) are used in both families, for example in Faster R-CNN and in RetinaNet.
        </text>
      </svg>
    </DiagramFrame>
  );
}
