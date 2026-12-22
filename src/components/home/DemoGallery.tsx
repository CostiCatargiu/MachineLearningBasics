import Link from "next/link";
import { lessons } from "@/content/lessons";

const lessonNo = (slug: string) => lessons.find((l) => l.slug === slug)?.week ?? 0;

function NetworkPreview() {
  const cells = [];
  for (let i = 0; i < 12; i++)
    for (let j = 0; j < 8; j++) {
      const d = Math.hypot(i - 5.5, j - 3.5);
      cells.push(<rect key={`${i}-${j}`} x={i * 20} y={j * 20} width="20" height="20" fill={d < 2.6 ? "#22d3ee" : "#7c5cff"} opacity={0.18 + Math.abs(d - 2.6) * 0.07} />);
    }
  return (
    <svg viewBox="0 0 240 160" className="h-full w-full">
      {cells}
      <circle cx="120" cy="80" r="52" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="6 4" />
      {[[110, 70], [130, 90], [118, 95], [100, 85], [135, 70]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="4.5" fill="#22d3ee" stroke="white" />)}
      {[[40, 30], [200, 40], [30, 130], [210, 130], [120, 20], [60, 80]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="4.5" fill="#7c5cff" stroke="white" />)}
    </svg>
  );
}

function OptimizerPreview() {
  return (
    <svg viewBox="0 0 240 160" className="h-full w-full">
      {[90, 70, 52, 36, 22, 10].map((r, i) => (
        <ellipse key={r} cx="150" cy="80" rx={r * 1.4} ry={r * 0.55} fill="#7c5cff" fillOpacity={0.06 + i * 0.04} stroke="currentColor" strokeOpacity="0.25" />
      ))}
      <path d="M20 40 L40 110 L60 50 L80 105 L100 58 L118 98 L135 70 L150 80" fill="none" stroke="#fbbf24" strokeWidth="2.5" />
      <path d="M20 40 Q70 70 150 80" fill="none" stroke="#22d3ee" strokeWidth="2.5" />
      <text x="150" y="84" textAnchor="middle" fontSize="14" fill="currentColor">★</text>
    </svg>
  );
}

function DigitPreview() {
  const seven = ["0000000", "0111110", "0000110", "0001100", "0001100", "0011000", "0011000"];
  const probs = [0.01, 0.02, 0.01, 0.01, 0.0, 0.01, 0.0, 0.91, 0.02, 0.01];
  return (
    <svg viewBox="0 0 240 160" className="h-full w-full">
      {seven.map((row, i) => [...row].map((c, j) => <rect key={`${i}-${j}`} x={14 + j * 16} y={22 + i * 16} width="15" height="15" rx="2" fill={c === "1" ? "#e6e9f2" : "#1c2438"} />))}
      {probs.map((p, i) => (
        <g key={i}>
          <rect x={140} y={14 + i * 13.5} width={Math.max(2, p * 85)} height="9" rx="2" fill={i === 7 ? "#22d3ee" : "currentColor"} opacity={i === 7 ? 1 : 0.25} />
          <text x={132} y={22 + i * 13.5} fontSize="9" textAnchor="end" fill="currentColor" opacity="0.6">
            {i}
          </text>
        </g>
      ))}
    </svg>
  );
}

function AttentionPreview() {
  const words = ["the", "cat", "sat", "it"];
  const w = [
    [0.7, 0.1, 0.1, 0.1],
    [0.2, 0.6, 0.1, 0.1],
    [0.1, 0.5, 0.3, 0.1],
    [0.05, 0.75, 0.1, 0.1],
  ];
  return (
    <svg viewBox="0 0 240 160" className="h-full w-full">
      {words.map((t, i) => (
        <g key={t}>
          <text x="52" y={42 + i * 30} fontSize="12" textAnchor="end" fill="currentColor" opacity="0.7">
            {t}
          </text>
          <text x={78 + i * 34} y="20" fontSize="12" textAnchor="middle" fill="currentColor" opacity="0.7">
            {t}
          </text>
          {w[i].map((v, j) => (
            <rect key={j} x={62 + j * 34} y={26 + i * 30} width="32" height="28" rx="4" fill="#34d399" opacity={0.1 + v} />
          ))}
        </g>
      ))}
    </svg>
  );
}

function DetectionPreview() {
  return (
    <svg viewBox="0 0 240 160" className="h-full w-full">
      <rect x="0" y="118" width="240" height="42" fill="currentColor" opacity="0.08" />
      <rect x="28" y="88" width="86" height="34" rx="8" fill="#7c5cff" opacity="0.6" />
      <circle cx="48" cy="124" r="9" fill="currentColor" opacity="0.6" />
      <circle cx="96" cy="124" r="9" fill="currentColor" opacity="0.6" />
      <circle cx="170" cy="70" r="9" fill="#f472b6" opacity="0.7" />
      <rect x="161" y="80" width="18" height="40" rx="6" fill="#f472b6" opacity="0.7" />
      <rect x="22" y="80" width="98" height="56" fill="none" stroke="#22d3ee" strokeWidth="2.5" rx="3" />
      <rect x="22" y="66" width="62" height="14" fill="#22d3ee" />
      <text x="26" y="77" fontSize="10" fontWeight="700" fill="#0b1020">car 0.94</text>
      <rect x="154" y="56" width="32" height="68" fill="none" stroke="#fbbf24" strokeWidth="2.5" rx="3" />
      <rect x="146" y="42" width="72" height="14" fill="#fbbf24" />
      <text x="150" y="53" fontSize="10" fontWeight="700" fill="#0b1020">person 0.88</text>
    </svg>
  );
}

function TokenPreview() {
  const toks = [
    ["The", "#7c5cff"],
    [" cat", "#22d3ee"],
    [" sat", "#f472b6"],
    [" on", "#fbbf24"],
    [" the", "#34d399"],
    [" m", "#7c5cff"],
    ["at", "#22d3ee"],
  ];
  let x = 12;
  return (
    <svg viewBox="0 0 240 160" className="h-full w-full">
      {toks.map(([t, c], i) => {
        const w = t.length * 9 + 12;
        const el = (
          <g key={i}>
            <rect x={x} y="40" width={w} height="26" rx="6" fill={c} opacity="0.25" stroke={c} />
            <text x={x + w / 2} y="58" fontSize="12" textAnchor="middle" fill="currentColor">
              {t.replace(" ", "␣")}
            </text>
          </g>
        );
        x += w + 4;
        return el;
      })}
      {[
        ["mat", 0.62],
        ["floor", 0.21],
        ["sofa", 0.09],
      ].map(([w, p], i) => (
        <g key={w as string}>
          <text x="60" y={100 + i * 20} fontSize="11" textAnchor="end" fill="currentColor" opacity="0.7">
            {w}
          </text>
          <rect x="68" y={91 + i * 20} width={(p as number) * 220} height="12" rx="3" fill={i === 0 ? "#22d3ee" : "currentColor"} opacity={i === 0 ? 1 : 0.25} />
        </g>
      ))}
    </svg>
  );
}

const demos = [
  { title: "Train a network live", text: "Pick layers and neurons, press Play and watch the decision boundary bend.", slug: "multilayer-networks", Preview: NetworkPreview },
  { title: "Race the optimizers", text: "SGD, momentum, RMSProp and Adam on the same loss surface, in 2D and 3D.", slug: "optimizers", Preview: OptimizerPreview },
  { title: "Draw a digit", text: "A real CNN trained on MNIST reads your handwriting and shows its feature maps.", slug: "cnn-architectures", Preview: DigitPreview },
  { title: "Find the objects", text: "Drag boxes to measure IoU and step through non-maximum suppression.", slug: "object-detection", Preview: DetectionPreview },
  { title: "See attention", text: "Hover a word and see which other words it pays attention to.", slug: "attention", Preview: AttentionPreview },
  { title: "Watch an LLM write", text: "Tokenize text and generate it one token at a time, with temperature and top-k.", slug: "how-llms-generate", Preview: TokenPreview },
];

export function DemoGallery() {
  return (
    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
      {demos.map(({ title, text, slug, Preview }) => (
        <Link
          key={slug}
          href={`/lessons/${slug}`}
          className="group overflow-hidden rounded-2xl border border-border bg-panel/60 transition hover:-translate-y-1 hover:border-accent/60 hover:shadow-xl hover:shadow-accent/10"
        >
          <div className="h-44 border-b border-border bg-inset p-3 text-foreground">
            <Preview />
          </div>
          <div className="p-5">
            <p className="text-xs font-semibold text-foreground/45">Lesson {lessonNo(slug)}</p>
            <h3 className="mt-0.5 font-semibold group-hover:text-accent-2">{title}</h3>
            <p className="mt-1 text-sm text-foreground/65">{text}</p>
          </div>
        </Link>
      ))}
    </div>
  );
}
