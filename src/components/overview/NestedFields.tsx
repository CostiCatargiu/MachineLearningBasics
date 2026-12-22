import Link from "next/link";
import { COLORS, eventById, lessonLink } from "./data";

const inner = [
  { label: "CNNs", sub: "images", uses: "ResNet, YOLO", color: COLORS.amber, lesson: "convolutions" },
  { label: "Transformers", sub: "attention", uses: "BERT, ViT", color: COLORS.pink, lesson: "attention" },
  { label: "LLMs", sub: "text", uses: "GPT, Llama", color: COLORS.green, lesson: "how-llms-generate" },
];

const VB_W = 600;
const VB_H = 436;

/** AI contains machine learning, which contains deep learning, which contains CNNs, transformers and LLMs. */
export function NestedFields() {
  const ai = eventById("dartmouth").year;
  const ml = eventById("samuel").year;
  const dl = eventById("alexnet").year;
  const rings = [
    {
      x: 8,
      y: 8,
      w: VB_W - 16,
      h: VB_H - 16,
      r: 40,
      color: COLORS.violet,
      label: "Artificial intelligence",
      note: `named in ${ai}`,
      text: "Machines that do tasks we call intelligent.",
      uses: "Chess engines, expert systems, game search",
    },
    {
      x: 34,
      y: 92,
      w: VB_W - 68,
      h: VB_H - 118,
      r: 34,
      color: COLORS.cyan,
      label: "Machine learning",
      note: `named in ${ml}`,
      text: "Rules learned from examples, not written by hand.",
      uses: "Spam filters, price prediction, recommendations",
    },
    {
      x: 60,
      y: 176,
      w: VB_W - 120,
      h: VB_H - 220,
      r: 28,
      color: COLORS.blue,
      label: "Deep learning",
      note: `wins in ${dl}`,
      text: "Networks with many layers learn the features.",
      uses: "Face unlock, speech to text, photo search",
    },
  ];
  const cardW = 136;
  const gap = 12;
  const cardsX = (VB_W - (3 * cardW + 2 * gap)) / 2;
  const cardsY = 264;
  return (
    <figure className="relative">
      <svg
        viewBox={`0 0 ${VB_W} ${VB_H}`}
        className="h-auto w-full"
        role="img"
        aria-label={`Nested fields. Artificial intelligence, named in ${ai}, contains machine learning, named in ${ml}. Machine learning contains deep learning, which won ImageNet in ${dl}. Deep learning contains CNNs for images, transformers, and large language models.`}
      >
        <defs>
          <filter id="ov-glow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="6" />
          </filter>
        </defs>
        {rings.map((g) => (
          <g key={g.label}>
            <rect x={g.x} y={g.y} width={g.w} height={g.h} rx={g.r} fill={g.color} fillOpacity={0.07} stroke={g.color} strokeOpacity={0.7} strokeWidth={1.5} />
            <text x={g.x + 22} y={g.y + 28} fontSize={17} fontWeight={700} fill="currentColor">
              {g.label}
            </text>
            <text x={g.x + g.w - 22} y={g.y + 28} fontSize={12.5} fontWeight={600} fill={g.color} textAnchor="end">
              {g.note}
            </text>
            <text x={g.x + 22} y={g.y + 48} fontSize={12.5} fill="currentColor" opacity={0.75}>
              {g.text}
            </text>
            <text x={g.x + 22} y={g.y + 66} fontSize={11.5} fill="currentColor" opacity={0.5}>
              <tspan fontWeight={600} fill={g.color} opacity={1}>
                Used for{" "}
              </tspan>
              {g.uses}
            </text>
          </g>
        ))}
        {inner.map((c, i) => {
          const x = cardsX + i * (cardW + gap);
          const y = cardsY;
          return (
            <g key={c.label}>
              <rect x={x} y={y} width={cardW} height={102} rx={18} fill={c.color} opacity={0.3} filter="url(#ov-glow)" />
              <rect x={x} y={y} width={cardW} height={102} rx={18} fill="var(--panel)" stroke={c.color} strokeWidth={2} />
              <circle cx={x + cardW / 2} cy={y + 22} r={6} fill={c.color} />
              <text x={x + cardW / 2} y={y + 50} fontSize={15} fontWeight={700} textAnchor="middle" fill="currentColor">
                {c.label}
              </text>
              <text x={x + cardW / 2} y={y + 68} fontSize={11.5} textAnchor="middle" fill="currentColor" opacity={0.6}>
                {c.sub}
              </text>
              <text x={x + cardW / 2} y={y + 88} fontSize={11.5} fontWeight={600} textAnchor="middle" fill={c.color}>
                {c.uses}
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm text-foreground/60">
        {inner.map((c) => {
          const l = lessonLink(c.lesson);
          return l ? (
            <Link key={c.label} href={l.href} className="underline decoration-border underline-offset-4 hover:text-foreground">
              {c.label}: lesson {l.week}
            </Link>
          ) : null;
        })}
      </figcaption>
    </figure>
  );
}
