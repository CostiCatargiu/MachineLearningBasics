import { DiagramFrame } from "../content/Layout";

const VIOLET = "#7c5cff";
const CYAN = "#22d3ee";
const PINK = "#f472b6";
const AMBER = "#fbbf24";
const GREEN = "#34d399";

type Block = { name: string; role: string };
type Layer = { title: string; color: string; blocks: Block[] };

// From top to bottom: each layer is built on the ones below it.
const LAYERS: Layer[] = [
  {
    title: "Deep learning",
    color: PINK,
    blocks: [
      { name: "PyTorch", role: "tensors on GPUs, autograd" },
      { name: "TensorFlow / Keras", role: "layers, training, mobile" },
      { name: "JAX", role: "NumPy-style code, compiled" },
    ],
  },
  {
    title: "Classic ML and images",
    color: AMBER,
    blocks: [
      { name: "scikit-learn", role: "classic models, fit and predict" },
      { name: "scikit-image", role: "image processing" },
      { name: "OpenCV", role: "fast vision, video, cameras" },
    ],
  },
  {
    title: "Data and plots",
    color: CYAN,
    blocks: [
      { name: "pandas", role: "tables with named columns" },
      { name: "SciPy", role: "statistics, optimization" },
      { name: "Matplotlib", role: "plots and images" },
    ],
  },
  { title: "Arrays", color: VIOLET, blocks: [{ name: "NumPy", role: "n-dimensional arrays and fast math on them: the base of everything above" }] },
  { title: "Language", color: GREEN, blocks: [{ name: "Python", role: "the language that glues the layers together" }] },
];

const X0 = 222;
const W = 760;
const ROW = 74;
const BH = 58;
const GAP = 12;

export function MlStackDiagram() {
  return (
    <DiagramFrame caption="The scientific Python stack. Each layer is built on the layers below it: scikit-learn, OpenCV and the deep learning frameworks all exchange data as NumPy arrays or as tensors that convert to them.">
      <svg
        viewBox={`0 0 ${X0 + W + 20} ${LAYERS.length * ROW + 20}`}
        className="h-auto w-full min-w-[640px]"
        role="img"
        aria-label="Five layers, from bottom to top. Python, the language. NumPy, n-dimensional arrays, the base of everything above. pandas for tables, SciPy for statistics and optimization, Matplotlib for plots. scikit-learn for classic models, scikit-image for image processing, OpenCV for fast vision. PyTorch, TensorFlow with Keras, and JAX for deep learning."
      >
        {LAYERS.map((layer, r) => {
          const y = 10 + r * ROW;
          const n = layer.blocks.length;
          const bw = (W - (n - 1) * GAP) / n;
          return (
            <g key={layer.title}>
              <text x={X0 - 16} y={y + BH / 2 + 5} textAnchor="end" fill="currentColor" fontSize={14} fontWeight={600} opacity={0.75}>
                {layer.title}
              </text>
              {layer.blocks.map((b, i) => {
                const x = X0 + i * (bw + GAP);
                return (
                  <g key={b.name}>
                    <rect x={x} y={y} width={bw} height={BH} rx={10} fill={layer.color} fillOpacity={0.18} stroke={layer.color} strokeWidth={1.5} />
                    <text x={x + bw / 2} y={y + 24} textAnchor="middle" fill="currentColor" fontSize={16} fontWeight={700}>
                      {b.name}
                    </text>
                    <text x={x + bw / 2} y={y + 44} textAnchor="middle" fill="currentColor" fontSize={13} opacity={0.75}>
                      {b.role}
                    </text>
                  </g>
                );
              })}
            </g>
          );
        })}
        <g opacity={0.45} className="light:opacity-[0.62]">
          <line x1={30} x2={30} y1={10 + 4 * ROW + BH} y2={18} stroke="currentColor" strokeWidth={1.5} markerEnd="url(#mlstack-arrow)" />
          <text x={14} y={10 + 2 * ROW + BH / 2} fill="currentColor" fontSize={12} transform={`rotate(-90 14 ${10 + 2 * ROW + BH / 2})`} textAnchor="middle">
            built on the layers below
          </text>
        </g>
        <defs>
          <marker id="mlstack-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 z" fill="currentColor" />
          </marker>
        </defs>
      </svg>
    </DiagramFrame>
  );
}
