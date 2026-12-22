import { industries, techs, useCases } from "./data";

const W = 560;
const H = 440;
const LX = 176;
const RX = 384;

// Left column: the three vision tasks sit together in a "Computer vision" group.
const techY: Record<string, number> = {
  classic: 44,
  classify: 128,
  detect: 172,
  segment: 216,
  deep: 290,
  transformer: 344,
  llm: 398,
};

const indY = (i: number) => 28 + i * ((H - 56) / (industries.length - 1));

export function TechIndustryMap() {
  const edges = techs.flatMap((t) =>
    industries.map((ind, i) => ({ t, i, ind, n: useCases.filter((u) => u.industry === ind.id && u.techs.includes(t.id)).length })).filter((e) => e.n > 0),
  );

  return (
    <figure className="min-w-0">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-labelledby="map-title map-desc">
        <title id="map-title">Technology families and the industries that use them</title>
        <desc id="map-desc">
          Lines connect seven technology families on the left with eleven industries on the right. A thicker line means more use cases on this page.
        </desc>

        <rect x={8} y={92} width={LX + 8} height={146} rx={12} className="fill-current opacity-[0.05]" />
        <text x={20} y={109} className="fill-current text-[10px] font-semibold tracking-wider uppercase opacity-55">
          Computer vision
        </text>

        <g fill="none" strokeLinecap="round">
          {edges.map(({ t, i, ind, n }) => {
            const y1 = techY[t.id];
            const y2 = indY(i);
            return (
              <path
                key={`${t.id}-${ind.id}`}
                d={`M${LX + 6} ${y1} C ${LX + 110} ${y1}, ${RX - 110} ${y2}, ${RX - 6} ${y2}`}
                stroke={t.color}
                strokeWidth={0.8 + n * 0.9}
                strokeOpacity={0.45}
              />
            );
          })}
        </g>

        {techs.map((t) => (
          <a key={t.id} href={`#tech-${t.id}`} aria-label={`${t.label}: see the matrix`}>
            <circle cx={LX} cy={techY[t.id]} r={6} fill={t.color} />
            <text x={LX - 14} y={techY[t.id] + 4} textAnchor="end" className="fill-current text-[13px] font-semibold">
              {t.short}
            </text>
          </a>
        ))}

        {industries.map((ind, i) => (
          <a key={ind.id} href={`#ind-${ind.id}`} aria-label={`${ind.label}: see its use cases`}>
            <circle cx={RX} cy={indY(i)} r={5} className="fill-current opacity-70" />
            <text x={RX + 14} y={indY(i) + 4} className="fill-current text-[13px] opacity-85">
              <tspan aria-hidden>{ind.icon} </tspan>
              {ind.short}
            </text>
          </a>
        ))}
      </svg>
      <figcaption className="mt-2 text-center text-xs text-foreground/55">
        Each line links a technology to an industry that uses it. Thicker lines mean more use cases below.
      </figcaption>
    </figure>
  );
}
