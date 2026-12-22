import { DiagramFrame } from "../content/Layout";

const sizes = [2, 4, 3, 1];
const layerX = [140, 380, 620, 860];
const centerY = 210;
const gap = 72;
const r = 22;

const nodeY = (n: number) => Array.from({ length: n }, (_, i) => centerY + (i - (n - 1) / 2) * gap);
const layers = sizes.map((n, l) => nodeY(n).map((y) => ({ x: layerX[l], y })));

const layerInfo = [
  { title: "Input", sub: "2 features", fill: "#fbbf24", formula: "x: shape 1 × 2" },
  { title: "Hidden layer 1", sub: "4 neurons, ReLU", fill: "#7c5cff", formula: "h₁ = ReLU(x W₁ + b₁)" },
  { title: "Hidden layer 2", sub: "3 neurons, ReLU", fill: "#7c5cff", formula: "h₂ = ReLU(h₁ W₂ + b₂)" },
  { title: "Output", sub: "1 neuron, sigmoid", fill: "#34d399", formula: "ŷ = σ(h₂ W₃ + b₃)" },
];

const weights = sizes.slice(1).map((nOut, i) => {
  const nIn = sizes[i];
  return { i: i + 1, nIn, nOut, w: nIn * nOut, total: nIn * nOut + nOut, cx: (layerX[i] + layerX[i + 1]) / 2 };
});
const total = weights.reduce((s, w) => s + w.total, 0);

const inputLabels = ["x₁", "x₂"];

export function NetworkDiagram() {
  return (
    <DiagramFrame caption={`A fully connected network with layer sizes 2, 4, 3 and 1. Every line is one weight; with the biases it has ${total} parameters.`}>
      <svg
        viewBox="0 0 960 500"
        className="h-auto w-full"
        role="img"
        aria-label={`Fully connected network: 2 inputs, a hidden layer of 4 ReLU neurons, a hidden layer of 3 ReLU neurons and 1 sigmoid output. W1 is 2 by 4 with 12 parameters including biases, W2 is 4 by 3 with 15, W3 is 3 by 1 with 4, ${total} parameters in total.`}
      >
        {/* connections */}
        {layers.slice(1).map((to, l) =>
          layers[l].flatMap((a, i) =>
            to.map((b, j) => (
              <line key={`${l}-${i}-${j}`} x1={a.x + r} y1={a.y} x2={b.x - r} y2={b.y} stroke="currentColor" strokeOpacity={0.28} strokeWidth={1.3} />
            )),
          ),
        )}

        {/* layer titles, nodes and formulas */}
        {layerInfo.map((info, l) => (
          <g key={info.title}>
            <text x={layerX[l]} y={34} textAnchor="middle" fontSize={16} fontWeight={600} fill="currentColor">
              {info.title}
            </text>
            <text x={layerX[l]} y={57} textAnchor="middle" fontSize={14} fill="currentColor" opacity={0.7}>
              {info.sub}
            </text>
            {layers[l].map((p, i) => (
              <g key={i}>
                <circle cx={p.x} cy={p.y} r={r} fill={info.fill} fillOpacity={0.22} stroke={info.fill} strokeWidth={2} />
                {l === 0 && (
                  <text x={p.x} y={p.y + 5} textAnchor="middle" fontSize={15} fill="currentColor">
                    {inputLabels[i]}
                  </text>
                )}
                {l === 3 && (
                  <text x={p.x} y={p.y + 5} textAnchor="middle" fontSize={15} fill="currentColor">
                    ŷ
                  </text>
                )}
              </g>
            ))}
            <text x={layerX[l]} y={376} textAnchor="middle" fontSize={14} fill="currentColor" opacity={0.85}>
              {info.formula}
            </text>
          </g>
        ))}

        {/* weight matrices and parameter counts */}
        {weights.map((w) => (
          <g key={w.i}>
            <rect x={w.cx - 100} y={396} width={200} height={56} rx={12} fill="#22d3ee" fillOpacity={0.12} stroke="#22d3ee" strokeWidth={1.5} />
            <text x={w.cx} y={419} textAnchor="middle" fontSize={14} fontWeight={600} fill="currentColor">
              {`W${"₁₂₃"[w.i - 1]}: ${w.nIn} × ${w.nOut},  b${"₁₂₃"[w.i - 1]}: ${w.nOut}`}
            </text>
            <text x={w.cx} y={441} textAnchor="middle" fontSize={14} fill="currentColor" opacity={0.75}>
              {`${w.w} + ${w.nOut} = ${w.total} parameters`}
            </text>
          </g>
        ))}

        <text x={500} y={484} textAnchor="middle" fontSize={15} fontWeight={600} fill="currentColor">
          {`Total: ${weights.map((w) => w.total).join(" + ")} = ${total} parameters`}
        </text>
      </svg>
    </DiagramFrame>
  );
}
