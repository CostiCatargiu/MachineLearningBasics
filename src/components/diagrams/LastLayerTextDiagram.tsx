import { DiagramFrame } from "../content/Layout";

const VIOLET = "#7c5cff";
const CYAN = "#22d3ee";
const PINK = "#f472b6";

const fixed = ["person", "car", "dog", "…", "toothbrush"];
const typed = ["person", "backpack", "forklift"];

/** A closed-set head with one fixed weight row per class, next to an open-vocabulary head whose rows come from a text encoder. */
export function LastLayerTextDiagram() {
  return (
    <DiagramFrame caption="Left: a closed-set detector learns one weight vector per class, 80 for COCO, fixed after training. Right: an open-vocabulary detector gets those vectors from a text encoder, so any name you type adds a row.">
      <svg
        viewBox="0 0 760 300"
        className="h-auto w-full"
        role="img"
        aria-label="Two panels. Left: a region feature goes into a classifier layer with 80 fixed rows, from person to toothbrush. Right: the same region feature is compared with text embeddings of the words person, backpack and forklift, made by a text encoder at run time."
      >
        {[0, 1].map((p) => {
          const x0 = p * 390;
          return (
            <g key={p}>
              <text x={x0 + 10} y={24} fontSize={16} fontWeight={700} fill="currentColor">
                {p === 0 ? "Closed set: fixed last layer" : "Open vocabulary: rows from text"}
              </text>
              <rect x={x0 + 10} y={110} width={70} height={90} rx={8} fill={CYAN} fillOpacity={0.18} stroke={CYAN} strokeWidth={2} />
              <text x={x0 + 45} y={150} textAnchor="middle" fontSize={13} fill="currentColor">region</text>
              <text x={x0 + 45} y={168} textAnchor="middle" fontSize={13} fill="currentColor">feature</text>
              {p === 0 ? (
                <path d={`M${x0 + 82} 155 H${x0 + 128}`} stroke="currentColor" strokeWidth={2} markerEnd="url(#llt-arrow)" />
              ) : (
                typed.map((_, i) => (
                  <path key={i} d={`M${x0 + 82} 155 L${x0 + 126} ${80 + i * 66}`} stroke="currentColor" strokeWidth={1.5} strokeOpacity={0.8} markerEnd="url(#llt-arrow)" />
                ))
              )}
            </g>
          );
        })}
        <defs>
          <marker id="llt-arrow" viewBox="0 0 10 10" refX={9} refY={5} markerWidth={7} markerHeight={7} orient="auto-start-reverse">
            <path d="M0 0L10 5L0 10z" fill="currentColor" />
          </marker>
        </defs>

        {fixed.map((c, i) => (
          <g key={c}>
            <rect x={135} y={50 + i * 44} width={130} height={34} rx={6} fill={VIOLET} fillOpacity={c === "…" ? 0 : 0.18} stroke={VIOLET} strokeOpacity={c === "…" ? 0 : 1} strokeWidth={1.5} />
            <text x={200} y={72 + i * 44} textAnchor="middle" fontSize={14} fill="currentColor">
              {c === "…" ? "… 80 rows …" : `w: ${c}`}
            </text>
          </g>
        ))}
        <text x={278} y={150} fontSize={13} fill="currentColor" opacity={0.8}>learned once,</text>
        <text x={278} y={168} fontSize={13} fill="currentColor" opacity={0.8}>then frozen</text>
        <text x={278} y={196} fontSize={13} fontWeight={700} fill="currentColor">{'no "forklift"'}</text>

        {typed.map((c, i) => (
          <g key={c}>
            <rect x={520} y={60 + i * 66} width={112} height={40} rx={6} fill={VIOLET} fillOpacity={0.18} stroke={VIOLET} strokeWidth={1.5} />
            <text x={576} y={85 + i * 66} textAnchor="middle" fontSize={14} fill="currentColor">{`t: ${c}`}</text>
            <path d={`M666 ${80 + i * 66} H638`} stroke="currentColor" strokeOpacity={0.7} strokeWidth={1.5} markerEnd="url(#llt-arrow)" />
          </g>
        ))}
        <rect x={668} y={50} width={84} height={200} rx={8} fill={PINK} fillOpacity={0.14} stroke={PINK} strokeWidth={2} />
        <text x={710} y={140} textAnchor="middle" fontSize={13} fill="currentColor">text</text>
        <text x={710} y={158} textAnchor="middle" fontSize={13} fill="currentColor">encoder</text>
        <text x={710} y={232} textAnchor="middle" fontSize={12} fill="currentColor" opacity={0.75}>your words</text>
        <text x={576} y={280} textAnchor="middle" fontSize={13} fill="currentColor" opacity={0.8}>score = cosine(feature, t) for each name</text>
        <text x={200} y={290} textAnchor="middle" fontSize={13} fill="currentColor" opacity={0.8}>score = w · feature + b for each class</text>
      </svg>
    </DiagramFrame>
  );
}
