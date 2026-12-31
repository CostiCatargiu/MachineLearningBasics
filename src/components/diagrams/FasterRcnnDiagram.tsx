import { DiagramFrame } from "../content/Layout";

const VIOLET = "#7c5cff";
const CYAN = "#22d3ee";
const PINK = "#f472b6";
const AMBER = "#fbbf24";
const GREEN = "#34d399";

function Chip({ x, y, w, h, color, title, sub }: { x: number; y: number; w: number; h: number; color: string; title: string; sub: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={10} fill={color} fillOpacity={0.18} stroke={color} strokeWidth={1.5} />
      <text x={x + w / 2} y={y + h / 2 - 4} textAnchor="middle" fontSize={15} fontWeight={600} fill="currentColor">
        {title}
      </text>
      <text x={x + w / 2} y={y + h / 2 + 15} textAnchor="middle" fontSize={12.5} fill="currentColor" fillOpacity={0.7}>
        {sub}
      </text>
    </g>
  );
}

/** A tiny street scene: ground, a car and a person. */
function MiniScene({ x, y, w, h, boxes }: { x: number; y: number; w: number; h: number; boxes?: boolean }) {
  const sx = w / 150;
  const sy = h / 110;
  return (
    <g transform={`translate(${x} ${y}) scale(${sx} ${sy})`}>
      <rect width={150} height={110} rx={8} fill="currentColor" fillOpacity={0.05} stroke="currentColor" strokeOpacity={0.4} />
      <line x1={0} x2={150} y1={50} y2={50} stroke="currentColor" strokeOpacity={0.25} />
      <g fill={VIOLET} fillOpacity={0.7}>
        <path d="M28 70 L38 56 L70 56 L80 70 Z" />
        <rect x={16} y={68} width={76} height={20} rx={5} />
      </g>
      <circle cx={34} cy={90} r={6} fill="currentColor" fillOpacity={0.6} />
      <circle cx={76} cy={90} r={6} fill="currentColor" fillOpacity={0.6} />
      <g fill={PINK} fillOpacity={0.8}>
        <circle cx={114} cy={44} r={6} />
        <rect x={108} y={51} width={12} height={22} rx={4} />
        <rect x={108} y={72} width={5} height={22} rx={2} />
        <rect x={115} y={72} width={5} height={22} rx={2} />
      </g>
      {boxes && (
        <g fill="none" strokeWidth={2.5}>
          <rect x={12} y={52} width={84} height={46} stroke={GREEN} />
          <rect x={104} y={35} width={20} height={62} stroke={CYAN} />
        </g>
      )}
    </g>
  );
}

export function FasterRcnnDiagram() {
  return (
    <DiagramFrame caption="Faster R-CNN. The backbone runs once per image. Stage 1 proposes regions from anchors; stage 2 crops the features of each proposal and classifies and refines it.">
      <svg
        viewBox="0 0 1200 470"
        className="h-auto w-full max-sm:min-w-[760px]!"
        role="img"
        aria-label="Faster R-CNN pipeline. An image goes through a backbone CNN, optionally with a feature pyramid, and gives a feature map. Stage 1, the region proposal network, places anchors at every position of the feature map, predicts an objectness score and four box offsets for each anchor, decodes them into proposals and removes duplicates with non-maximum suppression. Stage 2 uses RoIAlign to crop a 7 by 7 feature grid for each proposal from the same feature map, and a head predicts a class and a refined box for each one, giving the final detections."
      >
        <defs>
          <marker id="frcnn-arrow" viewBox="0 0 10 10" refX={9} refY={5} markerWidth={7} markerHeight={7} orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 Z" fill="currentColor" fillOpacity={0.75} />
          </marker>
        </defs>

        {/* image */}
        <text x={95} y={70} textAnchor="middle" fontSize={15} fontWeight={600} fill="currentColor">
          Image
        </text>
        <MiniScene x={20} y={82} w={150} h={110} />

        {/* backbone */}
        <polygon points="215,70 355,102 355,178 215,210" fill={VIOLET} fillOpacity={0.18} stroke={VIOLET} strokeWidth={1.5} />
        <text x={285} y={134} textAnchor="middle" fontSize={15} fontWeight={600} fill="currentColor">
          Backbone CNN
        </text>
        <text x={285} y={154} textAnchor="middle" fontSize={12.5} fill="currentColor" fillOpacity={0.7}>
          (+ FPN)
        </text>

        {/* feature map */}
        <g>
          {[16, 8, 0].map((o) => (
            <rect key={o} x={405 + o} y={92 - o} width={90} height={90} rx={4} fill={CYAN} fillOpacity={0.12 + (16 - o) / 120} stroke={CYAN} strokeWidth={1.2} />
          ))}
          {[1, 2, 3, 4].map((i) => (
            <g key={i} stroke={CYAN} strokeOpacity={0.6}>
              <line x1={405 + i * 18} x2={405 + i * 18} y1={92} y2={182} />
              <line x1={405} x2={495} y1={92 + i * 18} y2={92 + i * 18} />
            </g>
          ))}
          <text x={458} y={206} textAnchor="middle" fontSize={15} fontWeight={600} fill="currentColor">
            Feature map
          </text>
          <text x={458} y={224} textAnchor="middle" fontSize={12.5} fill="currentColor" fillOpacity={0.7}>
            computed once
          </text>
        </g>

        <g stroke="currentColor" strokeOpacity={0.75} strokeWidth={2} fill="none" markerEnd="url(#frcnn-arrow)">
          <line x1={174} y1={137} x2={211} y2={137} />
          <line x1={358} y1={137} x2={400} y2={137} />
          <path d="M515 137 H 578" />
        </g>

        {/* stage 1 */}
        <rect x={548} y={30} width={636} height={200} rx={16} fill={VIOLET} fillOpacity={0.06} stroke={VIOLET} strokeWidth={1.5} strokeDasharray="7 5" />
        <text x={566} y={56} fontSize={15} fontWeight={700} fill={VIOLET}>
          Stage 1
        </text>
        <text x={630} y={56} fontSize={15} fontWeight={600} fill="currentColor">
          Region proposal network (RPN)
        </text>
        <Chip x={580} y={98} w={128} h={78} color={AMBER} title="Anchors" sub="9 per position" />
        <Chip x={733} y={98} w={128} h={78} color={AMBER} title="Objectness" sub="+ 4 box offsets" />
        <Chip x={886} y={98} w={128} h={78} color={AMBER} title="Proposals" sub="decoded boxes" />
        <Chip x={1039} y={98} w={128} h={78} color={AMBER} title="NMS" sub="IoU 0.7, keep top N" />
        <g stroke="currentColor" strokeOpacity={0.75} strokeWidth={2} fill="none" markerEnd="url(#frcnn-arrow)">
          <line x1={708} y1={137} x2={729} y2={137} />
          <line x1={861} y1={137} x2={882} y2={137} />
          <line x1={1014} y1={137} x2={1035} y2={137} />
        </g>
        <text x={866} y={206} textAnchor="middle" fontSize={12.5} fill="currentColor" fillOpacity={0.7}>
          a small convolutional network that slides over the feature map
        </text>

        {/* stage 2 */}
        <rect x={548} y={262} width={636} height={196} rx={16} fill={CYAN} fillOpacity={0.06} stroke={CYAN} strokeWidth={1.5} strokeDasharray="7 5" />
        <text x={790} y={288} fontSize={15} fontWeight={700} fill={CYAN}>
          Stage 2
        </text>
        <text x={854} y={288} fontSize={15} fontWeight={600} fill="currentColor">
          Classify and refine each proposal
        </text>

        <g>
          <rect x={580} y={318} width={170} height={110} rx={10} fill={GREEN} fillOpacity={0.15} stroke={GREEN} strokeWidth={1.5} />
          <g transform="translate(596 336)">
            {Array.from({ length: 7 }, (_, r) =>
              Array.from({ length: 7 }, (_, c) => (
                <rect key={`${r}-${c}`} x={c * 10} y={r * 10} width={9} height={9} fill={GREEN} fillOpacity={0.2 + ((r * 3 + c * 5) % 7) / 12} />
              )),
            )}
          </g>
          <text x={710} y={366} textAnchor="middle" fontSize={15} fontWeight={600} fill="currentColor">
            RoIAlign
          </text>
          <text x={710} y={385} textAnchor="middle" fontSize={12.5} fill="currentColor" fillOpacity={0.7}>
            7 × 7 grid
          </text>
          <text x={665} y={418} textAnchor="middle" fontSize={12.5} fill="currentColor" fillOpacity={0.7}>
            one crop per proposal
          </text>
        </g>

        <g>
          <rect x={790} y={318} width={190} height={110} rx={10} fill={VIOLET} fillOpacity={0.18} stroke={VIOLET} strokeWidth={1.5} />
          <text x={885} y={346} textAnchor="middle" fontSize={15} fontWeight={600} fill="currentColor">
            Head
          </text>
          <text x={885} y={373} textAnchor="middle" fontSize={12.5} fill="currentColor" fillOpacity={0.85}>
            class: K classes + background
          </text>
          <text x={885} y={395} textAnchor="middle" fontSize={12.5} fill="currentColor" fillOpacity={0.85}>
            box: 4 offsets per class
          </text>
          <text x={885} y={417} textAnchor="middle" fontSize={12.5} fill="currentColor" fillOpacity={0.6}>
            (Mask R-CNN: + mask)
          </text>
        </g>

        <g>
          <text x={1095} y={318} textAnchor="middle" fontSize={15} fontWeight={600} fill="currentColor">
            Detections
          </text>
          <MiniScene x={1022} y={328} w={146} h={92} boxes />
          <text x={1095} y={440} textAnchor="middle" fontSize={12.5} fill="currentColor" fillOpacity={0.7}>
            after per-class NMS
          </text>
        </g>

        <g stroke="currentColor" strokeOpacity={0.75} strokeWidth={2} fill="none" markerEnd="url(#frcnn-arrow)">
          <line x1={750} y1={373} x2={786} y2={373} />
          <line x1={980} y1={373} x2={1018} y2={373} />
          {/* the shared feature map goes to RoIAlign */}
          <path d="M450 232 V 373 H 576" />
        </g>
        {/* proposals from stage 1 go to RoIAlign */}
        <path
          d="M1103 176 V 251 H 665 V 314"
          stroke={AMBER}
          strokeWidth={2.5}
          fill="none"
          strokeDasharray="8 6"
          markerEnd="url(#frcnn-arrow)"
        >
          <animate attributeName="stroke-dashoffset" from="28" to="0" dur="1.6s" repeatCount="indefinite" />
        </path>
        <text x={884} y={245} textAnchor="middle" fontSize={12.5} fontWeight={600} fill={AMBER}>
          proposals (in the paper: about 2,000 for training, 300 for testing)
        </text>
        <text x={462} y={392} fontSize={12.5} fill="currentColor" fillOpacity={0.7}>
          same features
        </text>

        <g fontSize={12.5} fill="currentColor" fillOpacity={0.75}>
          <text x={20} y={300}>Both stages read the same feature map.</text>
          <text x={20} y={320}>The backbone (for example ResNet-50)</text>
          <text x={20} y={340}>runs once per image, however many</text>
          <text x={20} y={360}>proposals there are.</text>
        </g>
      </svg>
    </DiagramFrame>
  );
}
