import type { ReactNode } from "react";
import { DiagramFrame } from "../content/Layout";

const AMBER = "#fbbf24";
const GREEN = "#34d399";
const NEUTRAL = "#22d3ee";
const H = 92;

function Box({ x, y, w, title, sub, color, glyph }: { x: number; y: number; w: number; title: string; sub: string; color: string; glyph: ReactNode }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={H} rx={14} fill={color} fillOpacity={0.14} stroke={color} strokeWidth={1.8} />
      <g transform={`translate(${x + 14}, ${y + 26})`} stroke="currentColor" strokeWidth={1.8} fill="none" strokeLinecap="round">
        {glyph}
      </g>
      <text x={x + (glyph ? 66 : 18)} y={y + 41} fontSize={15} fontWeight={600} fill="currentColor">
        {title}
      </text>
      <text x={x + (glyph ? 66 : 18)} y={y + 62} fontSize={13} fill="currentColor" opacity={0.75}>
        {sub}
      </text>
    </g>
  );
}

function Arrow({ x1, x2, y }: { x1: number; x2: number; y: number }) {
  return <line x1={x1 + 4} y1={y} x2={x2 - 6} y2={y} stroke="currentColor" strokeWidth={1.8} markerEnd="url(#cvd-arrow)" />;
}

function Tag({ x1, x2, y, text, color }: { x1: number; x2: number; y: number; text: string; color: string }) {
  // y is the bracket line; the label sits on top of it, the ticks point down to the boxes
  const w = text.length * 7.6 + 28;
  const cx = (x1 + x2) / 2;
  return (
    <g>
      <path d={`M${x1} ${y + 7} v-7 H${cx - w / 2 - 6} M${cx + w / 2 + 6} ${y} H${x2} v7`} fill="none" stroke={color} strokeWidth={2} />
      <rect x={cx - w / 2} y={y - 12} width={w} height={24} rx={12} fill={color} fillOpacity={0.2} stroke={color} strokeWidth={1.3} />
      <text x={cx} y={y + 5} textAnchor="middle" fontSize={13} fontWeight={600} fill="currentColor">
        {text}
      </text>
    </g>
  );
}

const person = (
  <g>
    <circle cx={20} cy={4} r={5} />
    <path d="M20 9 v16 M20 13 l-8 7 M20 13 l8 7 M20 25 l-7 11 M20 25 l7 11" />
  </g>
);

const glyphs = {
  image: (
    <g>
      <rect x={2} y={-6} width={36} height={46} rx={4} opacity={0.6} />
      <g transform="translate(0, -2) scale(1)">{person}</g>
    </g>
  ),
  hog: (
    <g>
      <path d="M2 38 h36" opacity={0.6} />
      {[10, 22, 34, 16, 6, 28].map((h, i) => (
        <rect key={i} x={3 + i * 6} y={37 - h} width={4} height={h} fill="currentColor" fillOpacity={0.5} stroke="none" />
      ))}
    </g>
  ),
  svm: (
    <g>
      {[
        [6, 6],
        [12, 12],
        [5, 16],
      ].map(([cx, cy], i) => (
        <circle key={`a${i}`} cx={cx} cy={cy} r={2.5} fill={NEUTRAL} stroke="none" />
      ))}
      {[
        [28, 26],
        [34, 32],
        [26, 36],
      ].map(([cx, cy], i) => (
        <circle key={`b${i}`} cx={cx} cy={cy} r={2.5} fill="#f472b6" stroke="none" />
      ))}
      <path d="M2 36 L38 4" />
    </g>
  ),
  edges: <path d="M4 4 v32 M14 34 l10 -28 M26 10 h12 M28 22 l10 12" />,
  parts: (
    <g>
      <circle cx={10} cy={10} r={7} />
      <circle cx={10} cy={10} r={2} fill="currentColor" />
      <circle cx={28} cy={28} r={8} />
      <path d="M2 34 q8 -10 16 0" />
    </g>
  ),
  object: person,
};

const LABEL_SUB = "\u201cperson\u201d";

export function ClassicVsDeepDiagram() {
  const y1 = 72;
  const y2 = 268;
  const mid1 = y1 + H / 2;
  const mid2 = y2 + H / 2;
  return (
    <DiagramFrame caption="Two ways to recognize a person in a photo. In the classic pipeline people design the features and only the classifier is trained; in a CNN every layer is learned from labelled examples.">
      <svg
        viewBox="0 0 1000 420"
        className="h-auto w-full"
        role="img"
        aria-label="Two pipelines. Classic: image, then handcrafted features such as HOG, designed by people, then a classifier such as a linear SVM, learned from data, then the label. Deep: image, then CNN layers that learn edges, then parts, then objects, then the label; all layers learned from data."
      >
        <defs>
          <marker id="cvd-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0L10 5L0 10z" fill="currentColor" />
          </marker>
        </defs>

        <text x={20} y={30} fontSize={17} fontWeight={600} fill="currentColor">
          Classic pipeline
        </text>
        <text x={20} y={50} fontSize={13} fill="currentColor" opacity={0.65}>
          until about 2012
        </text>
        <Tag x1={200} x2={490} y={56} text="designed by people" color={AMBER} />
        <Tag x1={540} x2={820} y={56} text="learned from data" color={GREEN} />
        <Box x={20} y={y1} w={140} title="Image" sub="pixels" color={NEUTRAL} glyph={glyphs.image} />
        <Arrow x1={160} x2={200} y={mid1} />
        <Box x={200} y={y1} w={290} title="Handcrafted features" sub="HOG: edge-direction histograms" color={AMBER} glyph={glyphs.hog} />
        <Arrow x1={490} x2={540} y={mid1} />
        <Box x={540} y={y1} w={280} title="Classifier" sub="linear SVM" color={GREEN} glyph={glyphs.svm} />
        <Arrow x1={820} x2={860} y={mid1} />
        <Box x={860} y={y1} w={120} title="Label" sub={LABEL_SUB} color={NEUTRAL} glyph={null} />

        <line x1={20} y1={206} x2={980} y2={206} stroke="currentColor" strokeOpacity={0.15} />

        <text x={20} y={234} fontSize={17} fontWeight={600} fill="currentColor">
          Deep learning (CNN)
        </text>
        <text x={20} y={254} fontSize={13} fill="currentColor" opacity={0.65}>
          since 2012
        </text>
        <Tag x1={200} x2={820} y={250} text="learned from data, every layer" color={GREEN} />
        <Box x={20} y={y2} w={140} title="Image" sub="pixels" color={NEUTRAL} glyph={glyphs.image} />
        <Arrow x1={160} x2={200} y={mid2} />
        <Box x={200} y={y2} w={190} title="First layers" sub="edges" color={GREEN} glyph={glyphs.edges} />
        <Arrow x1={390} x2={415} y={mid2} />
        <Box x={415} y={y2} w={190} title="Middle layers" sub="textures, parts" color={GREEN} glyph={glyphs.parts} />
        <Arrow x1={605} x2={630} y={mid2} />
        <Box x={630} y={y2} w={190} title="Last layers" sub="whole objects" color={GREEN} glyph={glyphs.object} />
        <Arrow x1={820} x2={860} y={mid2} />
        <Box x={860} y={y2} w={120} title="Label" sub={LABEL_SUB} color={NEUTRAL} glyph={null} />

        <g fontSize={13} fill="currentColor" transform="translate(300, 398)">
          <rect x={0} y={-11} width={26} height={16} rx={6} fill={AMBER} fillOpacity={0.2} stroke={AMBER} strokeWidth={1.3} />
          <text x={34} y={2}>designed by people</text>
          <rect x={220} y={-11} width={26} height={16} rx={6} fill={GREEN} fillOpacity={0.2} stroke={GREEN} strokeWidth={1.3} />
          <text x={254} y={2}>learned from data</text>
        </g>
      </svg>
    </DiagramFrame>
  );
}
