import { ChartFrame, Legend, LegendDot } from "./ChartFrame";
import { COLORS, formatParams, formatShort, modelSizes, type ModelSize } from "./data";

const W = 720;
const H = 370;
const M = { l: 60, r: 20, t: 24, b: 50 };
const X0 = 1996;
const X1 = 2026;
const LOG0 = 4;
const LOG1 = 12;
const DEEP_YEAR = 2012;
const TRANSFORMER_YEAR = 2017;

const familyColor = { cnn: COLORS.amber, transformer: COLORS.green } as const;

function labelProps(m: ModelSize, x: number, y: number) {
  switch (m.label) {
    case "left":
      return { x: x - 10, y: y + 4, textAnchor: "end" as const };
    case "right":
      return { x: x + 10, y: y + 4, textAnchor: "start" as const };
    case "above":
      return { x, y: y - 11, textAnchor: "middle" as const };
    default:
      return { x, y: y + 20, textAnchor: "middle" as const };
  }
}

export function ModelSizeChart() {
  const pw = W - M.l - M.r;
  const ph = H - M.t - M.b;
  const x = (year: number) => M.l + ((year - X0) / (X1 - X0)) * pw;
  const y = (p: number) => M.t + ph - ((Math.log10(p) - LOG0) / (LOG1 - LOG0)) * ph;
  const decades = Array.from({ length: LOG1 - LOG0 + 1 }, (_, i) => LOG0 + i);
  const years = [2000, 2005, 2010, 2015, 2020, 2025];
  const first = modelSizes[0];
  const last = modelSizes.reduce((a, b) => (b.params > a.params ? b : a));
  const ratio = Math.round(last.params / first.params / 1e6);
  const label = `Scatter chart of model size in parameters, on a log scale, by year. CNNs: ${modelSizes
    .filter((m) => m.family === "cnn")
    .map((m) => `${m.name} (${m.year}) about ${formatParams(m.params)}`)
    .join(", ")}. Transformers and LLMs: ${modelSizes
    .filter((m) => m.family === "transformer")
    .map((m) => `${m.name} (${m.year}) about ${formatParams(m.params)}`)
    .join(", ")}.`;

  const eras = [
    { from: X0, to: DEEP_YEAR, text: "Early CNNs", color: COLORS.slate },
    { from: DEEP_YEAR, to: TRANSFORMER_YEAR, text: "Deep CNNs", color: COLORS.amber },
    { from: TRANSFORMER_YEAR, to: X1, text: "Transformers", color: COLORS.green },
  ];

  return (
    <ChartFrame
      id="chart-model-size"
      title="Models grew from thousands to hundreds of billions of parameters"
      takeaway={`${last.name} has about ${ratio} million times more parameters than ${first.name}. Most of the growth came after transformers arrived in ${TRANSFORMER_YEAR}.`}
      minWidth={600}
      legend={
        <Legend>
          <LegendDot color={familyColor.cnn} label="CNN" />
          <LegendDot color={familyColor.transformer} label="Transformer or LLM" />
        </Legend>
      }
      caption={
        <>
          Each grid line up is 10 times more parameters, the numbers a network learns. Many recent models, including most commercial LLMs, do not publish their size, so they
          are not shown.
        </>
      }
      source="the papers and model cards that introduced each model. Sizes are rounded."
    >
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={label}>
        {eras.map((e, i) => (
          <g key={e.text}>
            <rect x={x(e.from)} y={M.t} width={x(e.to) - x(e.from)} height={ph} fill={e.color} opacity={i % 2 ? 0.07 : 0.035} />
            <text x={(x(e.from) + x(e.to)) / 2} y={M.t + ph - 10} fontSize={11.5} fontWeight={600} textAnchor="middle" fill={i === 0 ? "currentColor" : e.color} opacity={i === 0 ? 0.55 : 1}>
              {e.text}
            </text>
            {i > 0 && <line x1={x(e.from)} x2={x(e.from)} y1={M.t} y2={M.t + ph} stroke={e.color} strokeOpacity={0.55} strokeDasharray="3 3" />}
          </g>
        ))}
        {decades.map((d) => (
          <g key={d}>
            <line x1={M.l} x2={W - M.r} y1={y(10 ** d)} y2={y(10 ** d)} stroke="currentColor" strokeOpacity={d === LOG0 ? 0.35 : 0.1} />
            <text x={M.l - 8} y={y(10 ** d) + 4} fontSize={12} textAnchor="end" fill="currentColor" opacity={0.6}>
              {formatShort(10 ** d)}
            </text>
          </g>
        ))}
        {years.map((yr) => (
          <text key={yr} x={x(yr)} y={H - M.b + 19} fontSize={12.5} textAnchor="middle" fill="currentColor" opacity={0.75}>
            {yr}
          </text>
        ))}
        <text transform={`translate(14 ${M.t + ph / 2}) rotate(-90)`} fontSize={12} textAnchor="middle" fill="currentColor" opacity={0.65}>
          Parameters (log scale)
        </text>
        <text x={M.l + pw / 2} y={H - 6} fontSize={12} textAnchor="middle" fill="currentColor" opacity={0.65}>
          Year published
        </text>
        <polyline
          points={modelSizes.map((m) => `${x(m.year)},${y(m.params)}`).join(" ")}
          fill="none"
          stroke="currentColor"
          strokeOpacity={0.14}
          strokeWidth={1.5}
        />
        {modelSizes.map((m) => {
          const cx = x(m.year);
          const cy = y(m.params);
          const c = familyColor[m.family];
          return (
            <g key={m.name}>
              <title>{`${m.name}, ${m.year}: about ${formatParams(m.params)} parameters`}</title>
              <circle cx={cx} cy={cy} r={11} fill={c} opacity={0.18} />
              <circle cx={cx} cy={cy} r={5.5} fill={c} />
              <text {...labelProps(m, cx, cy)} fontSize={12} fontWeight={600} fill="currentColor">
                {m.name}
                {!m.name.endsWith(formatShort(m.params)) && <tspan fill={c} fontWeight={600}> {formatShort(m.params)}</tspan>}
              </text>
            </g>
          );
        })}
      </svg>
    </ChartFrame>
  );
}
