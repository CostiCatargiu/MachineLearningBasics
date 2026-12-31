import { DiagramFrame } from "../content/Layout";

const VIOLET = "#7c5cff";
const CYAN = "#22d3ee";
const PINK = "#f472b6";
const AMBER = "#fbbf24";
const GREEN = "#34d399";

const MID = 200;
const RES = 116; // height of the residual paths

function Box({ x, w, h, color, lines, sub }: { x: number; w: number; h: number; color?: string; lines: string[]; sub?: string }) {
  const c = color ?? "currentColor";
  const top = MID - h / 2;
  const first = MID - ((lines.length - 1) * 20) / 2 + 6 - (sub ? 10 : 0);
  return (
    <g>
      <rect x={x} y={top} width={w} height={h} rx={10} fill={c} fillOpacity={color ? 0.2 : 0.06} stroke={c} strokeOpacity={color ? 1 : 0.55} strokeWidth={1.5} />
      {lines.map((l, i) => (
        <text key={i} x={x + w / 2} y={first + i * 20} textAnchor="middle" fill="currentColor" fontWeight={600}>
          {l}
        </text>
      ))}
      {sub && (
        <text x={x + w / 2} y={first + lines.length * 20 + 6} textAnchor="middle" fill="currentColor" fillOpacity={0.7} fontSize={14}>
          {sub}
        </text>
      )}
    </g>
  );
}

export function TransformerBlockDiagram() {
  const arrow = { stroke: "currentColor", strokeWidth: 1.5, fill: "none", markerEnd: "url(#tfb-arrow)" };
  return (
    <DiagramFrame caption="A transformer. Token embeddings plus position information pass through N identical blocks. In each block, attention mixes information between tokens and the MLP processes each token; residual paths add each part's input to its output.">
      <svg
        viewBox="0 56 1200 280"
        className="h-auto w-full max-sm:min-w-[760px]!"
        role="img"
        aria-label="Token embeddings are added to position information. The result enters a transformer block: queries, keys and values go into multi-head self-attention, followed by add and norm; then an MLP, followed by add and norm. Residual paths go around the attention and around the MLP. The block is repeated N times and outputs one contextual vector per token."
        fontSize={16}
      >
        <defs>
          <marker id="tfb-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 z" fill="currentColor" />
          </marker>
        </defs>

        {/* Input: embeddings + positions */}
        <Box x={20} w={130} h={80} color={AMBER} lines={["token", "embeddings"]} />
        <line x1={150} y1={MID} x2={179} y2={MID} {...arrow} />
        <circle cx={195} cy={MID} r={14} fill="currentColor" fillOpacity={0.06} stroke="currentColor" strokeWidth={1.5} />
        <path d={`M188 ${MID} h14 M195 ${MID - 7} v14`} stroke="currentColor" strokeWidth={1.75} />
        <rect x={140} y={266} width={110} height={36} rx={8} fill={PINK} fillOpacity={0.2} stroke={PINK} strokeWidth={1.5} />
        <text x={195} y={289} textAnchor="middle" fill="currentColor" fontWeight={600}>
          positions
        </text>
        <line x1={195} y1={266} x2={195} y2={216} {...arrow} />
        <line x1={209} y1={MID} x2={287} y2={MID} stroke="currentColor" strokeWidth={1.5} />

        {/* The block, repeated N times */}
        <rect x={262} y={72} width={780} height={248} rx={16} fill="currentColor" fillOpacity={0.02} stroke="currentColor" strokeOpacity={0.45} strokeDasharray="6 5" />
        <text x={1026} y={100} textAnchor="end" fill="currentColor" fontSize={20} fontWeight={700}>
          × N
        </text>
        <text x={280} y={306} fill="currentColor" fillOpacity={0.7} fontSize={15} fontWeight={600}>
          one transformer block
        </text>
        <text x={1026} y={306} textAnchor="end" fill="currentColor" fillOpacity={0.6} fontSize={14}>
          repeated N times (N = 12 in GPT-2 small)
        </text>

        {/* Q, K, V into attention */}
        <circle cx={290} cy={MID} r={4} fill="currentColor" />
        <path d={`M290 ${MID} L318 ${MID - 30} H372`} {...arrow} />
        <path d={`M290 ${MID} H372`} {...arrow} />
        <path d={`M290 ${MID} L318 ${MID + 30} H372`} {...arrow} />
        <g fill="currentColor" fontSize={15} fontWeight={700} textAnchor="middle">
          <text x={346} y={MID - 36}>Q</text>
          <text x={346} y={MID - 6}>K</text>
          <text x={346} y={MID + 24}>V</text>
        </g>
        <Box x={375} w={170} h={120} color={VIOLET} lines={["multi-head", "self-attention"]} sub="softmax(QKᵀ/√d) V" />
        <line x1={545} y1={MID} x2={583} y2={MID} {...arrow} />
        <Box x={585} w={80} h={60} lines={["add &", "norm"]} />
        <path d={`M290 ${MID} V${RES} H625 V${MID - 32}`} {...arrow} strokeOpacity={0.8} />
        <text x={458} y={RES - 8} textAnchor="middle" fill="currentColor" fillOpacity={0.7} fontSize={14}>
          residual: x + Attention(x)
        </text>

        {/* MLP */}
        <line x1={665} y1={MID} x2={733} y2={MID} {...arrow} />
        <circle cx={700} cy={MID} r={4} fill="currentColor" />
        <Box x={735} w={160} h={90} color={CYAN} lines={["MLP", "(feed-forward)"]} />
        <line x1={895} y1={MID} x2={933} y2={MID} {...arrow} />
        <Box x={935} w={80} h={60} lines={["add &", "norm"]} />
        <path d={`M700 ${MID} V${RES} H975 V${MID - 32}`} {...arrow} strokeOpacity={0.8} />
        <text x={838} y={RES - 8} textAnchor="middle" fill="currentColor" fillOpacity={0.7} fontSize={14}>
          residual: x + MLP(x)
        </text>

        <g textAnchor="middle" fill="currentColor" fillOpacity={0.6} fontSize={14}>
          <text x={460} y={281}>tokens exchange information</text>
          <text x={815} y={266}>each token on its own</text>
        </g>

        {/* Output */}
        <line x1={1015} y1={MID} x2={1074} y2={MID} {...arrow} />
        <Box x={1076} w={110} h={70} color={GREEN} lines={["contextual", "vectors"]} />
      </svg>
    </DiagramFrame>
  );
}
