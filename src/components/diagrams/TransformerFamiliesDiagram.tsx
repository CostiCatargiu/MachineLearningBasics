import { DiagramFrame } from "../content/Layout";

const V = "#7c5cff";
const G = "#34d399";
const A = "#fbbf24";

function Mask({ x, y, rows, cols, causal, color }: { x: number; y: number; rows: number; cols: number; causal?: boolean; color: string }) {
  return (
    <g>
      {Array.from({ length: rows }, (_, r) =>
        Array.from({ length: cols }, (_, c) => {
          const on = !causal || c <= r;
          return <rect key={`${r}-${c}`} x={x + c * 17} y={y + r * 17} width={15} height={15} rx={3} fill={on ? color : "currentColor"} fillOpacity={on ? 0.6 : 0.07} />;
        }),
      )}
    </g>
  );
}
function Stack({ x, y, color, name }: { x: number; y: number; color: string; name: string }) {
  return (
    <g>
      {[2, 1, 0].map((i) => (
        <rect key={i} x={x + i * 7} y={y - i * 7} width={112} height={78} rx={9} fill={color} fillOpacity={0.2} stroke={color} strokeWidth={2} />
      ))}
      <text x={x + 56} y={y + 45} textAnchor="middle" fill="currentColor" fontWeight={700}>
        {name}
      </text>
    </g>
  );
}

export function TransformerFamiliesDiagram() {
  return (
    <DiagramFrame caption="The same block, three ways to use it. The squares show who may look at whom: rows are the tokens that ask, columns the tokens they can see.">
      <svg viewBox="0 0 1000 330" className="h-auto w-full max-sm:min-w-[820px]!" role="img" aria-label="An encoder sees all tokens, a decoder sees only earlier tokens, and an encoder-decoder uses both and connects them with cross-attention" fontSize={14.5}>
        {[325, 640].map((x) => (
          <line key={x} x1={x} x2={x} y1={10} y2={320} stroke="currentColor" strokeOpacity={0.18} />
        ))}
        <text x={20} y={28} fill="currentColor" fontWeight={700} fontSize={17}>
          Encoder
        </text>
        <text x={20} y={50} fill="currentColor" opacity={0.8}>
          reads everything at once
        </text>
        <Stack x={24} y={96} color={V} name="encoder" />
        <Mask x={184} y={88} rows={5} cols={5} color={V} />
        <text x={184} y={192} fill="currentColor">
          all see all
        </text>
        <text x={20} y={234} fill="currentColor">
          For: labels, search, embeddings
        </text>
        <text x={20} y={258} fill="currentColor" fontWeight={700}>
          BERT, ViT
        </text>

        <text x={345} y={28} fill="currentColor" fontWeight={700} fontSize={17}>
          Decoder
        </text>
        <text x={345} y={50} fill="currentColor" opacity={0.8}>
          writes one token after another
        </text>
        <Stack x={349} y={96} color={G} name="decoder" />
        <Mask x={508} y={88} rows={5} cols={5} causal color={G} />
        <text x={508} y={192} fill="currentColor">
          only the past
        </text>
        <text x={345} y={234} fill="currentColor">
          For: chat, code, stories
        </text>
        <text x={345} y={258} fill="currentColor" fontWeight={700}>
          GPT, Llama
        </text>

        <text x={660} y={28} fill="currentColor" fontWeight={700} fontSize={17}>
          Encoder and decoder
        </text>
        <text x={660} y={50} fill="currentColor" opacity={0.8}>
          reads one text, writes another
        </text>
        <Stack x={664} y={96} color={V} name="encoder" />
        <Stack x={850} y={96} color={G} name="decoder" />
        <path d="M794 134 h48 m-9 -7 l9 7 l-9 7" fill="none" stroke={A} strokeWidth={3.5} />
        <text x={818} y={120} textAnchor="middle" fill="currentColor" fontSize={13}>
          K, V
        </text>
        <Mask x={850} y={196} rows={3} cols={6} color={A} />
        <text x={664} y={210} fill="currentColor">
          cross-attention:
        </text>
        <text x={664} y={230} fill="currentColor" fontSize={13}>
          3 written tokens look
        </text>
        <text x={664} y={248} fill="currentColor" fontSize={13}>
          at 6 input tokens
        </text>
        <text x={660} y={284} fill="currentColor">
          For: translation, speech to text
        </text>
        <text x={660} y={308} fill="currentColor" fontWeight={700}>
          The 2017 transformer, T5, Whisper
        </text>
      </svg>
    </DiagramFrame>
  );
}
