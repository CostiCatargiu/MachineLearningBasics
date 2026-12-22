import { ChartFrame, Legend, LegendDot } from "./ChartFrame";
import { COLORS, HUMAN_ESTIMATE, imagenetErrors } from "./data";

const W = 640;
const H = 350;
const M = { l: 54, r: 14, t: 30, b: 56 };
const Y_MAX = 30;
const SWITCH_YEAR = 2012;

export function ImageNetChart({ compact = false }: { compact?: boolean }) {
  const n = imagenetErrors.length;
  const pw = W - M.l - M.r;
  const ph = H - M.t - M.b;
  const step = pw / n;
  const bw = step * 0.62;
  const x = (i: number) => M.l + step * i + step / 2;
  const y = (v: number) => M.t + ph - (v / Y_MAX) * ph;
  const si = imagenetErrors.findIndex((d) => d.year === SWITCH_YEAR);
  const switchX = M.l + step * si;
  const before = imagenetErrors[si - 1];
  const at = imagenetErrors[si];
  const drop = +(before.error - at.error).toFixed(1);
  const first = imagenetErrors[0];
  const last = imagenetErrors[n - 1];
  const label = `Bar chart of the ImageNet top-5 error of the winning entry, in percent: ${imagenetErrors
    .map((d) => `${d.year} ${d.error.toFixed(1)}%${d.team ? ` (${d.team})` : ""}`)
    .join(", ")}. Deep learning takes over in ${SWITCH_YEAR}, a drop of ${drop} points in one year. A dashed line at about ${HUMAN_ESTIMATE}% marks one human annotator's estimate (Karpathy, 2014).`;

  const svg = (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={label}>
      <rect x={M.l} y={M.t} width={switchX - M.l} height={ph} fill={COLORS.slate} opacity={0.07} />
      <rect x={switchX} y={M.t} width={W - M.r - switchX} height={ph} fill={COLORS.cyan} opacity={0.06} />
      {!compact && (
        <>
          <text x={M.l + (switchX - M.l) / 2} y={M.t - 10} fontSize={11.5} fontWeight={600} textAnchor="middle" fill="currentColor" opacity={0.55}>
            Handcrafted features
          </text>
          <text x={switchX + 8} y={M.t - 10} fontSize={11.5} fontWeight={700} fill={COLORS.cyan}>
            Deep CNNs, from {SWITCH_YEAR}
          </text>
        </>
      )}
      {[0, 10, 20, 30].map((v) => (
        <g key={v}>
          <line x1={M.l} x2={W - M.r} y1={y(v)} y2={y(v)} stroke="currentColor" strokeOpacity={v === 0 ? 0.35 : 0.1} />
          <text x={M.l - 8} y={y(v) + 4} fontSize={12} textAnchor="end" fill="currentColor" opacity={0.6}>
            {v}%
          </text>
        </g>
      ))}
      <text transform={`translate(14 ${M.t + ph / 2}) rotate(-90)`} fontSize={12} textAnchor="middle" fill="currentColor" opacity={0.65}>
        Top-5 error (%)
      </text>
      <line x1={switchX} x2={switchX} y1={M.t - 22} y2={M.t + ph} stroke={COLORS.cyan} strokeOpacity={0.7} strokeDasharray="3 3" />
      {imagenetErrors.map((d, i) => {
        const deep = d.year >= SWITCH_YEAR;
        const c = deep ? COLORS.cyan : COLORS.slate;
        return (
          <g key={d.year}>
            <title>{`${d.year}: ${d.error.toFixed(1)}% top-5 error${d.team ? `, ${d.team}` : ""}`}</title>
            <rect x={x(i) - bw / 2} y={y(d.error)} width={bw} height={y(0) - y(d.error)} rx={5} fill={c} fillOpacity={deep ? 0.85 : 0.55} />
            <text x={x(i)} y={y(d.error) - 7} fontSize={13.5} fontWeight={700} textAnchor="middle" fill="currentColor">
              {d.error.toFixed(1)}
            </text>
            <text x={x(i)} y={H - M.b + 19} fontSize={12.5} textAnchor="middle" fill="currentColor" opacity={0.75}>
              {d.year}
            </text>
            {d.team && !compact && (
              <text x={x(i)} y={H - M.b + 35} fontSize={d.team.length > 10 ? 9.5 : 11} fontWeight={600} textAnchor="middle" fill={c}>
                {d.team}
              </text>
            )}
          </g>
        );
      })}
      {!compact && (
        <g>
          <path
            d={`M ${x(si - 1) + bw / 2 + 4} ${y(before.error) + 10} C ${switchX + 6} ${y(before.error) + 10}, ${x(si) + 4} ${y(at.error) - 40}, ${x(si) + 6} ${y(at.error) - 24}`}
            fill="none"
            stroke={COLORS.cyan}
            strokeWidth={1.5}
            markerEnd="url(#inet-arrow)"
          />
          <defs>
            <marker id="inet-arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M0 0 10 5 0 10z" fill={COLORS.cyan} />
            </marker>
          </defs>
          <text x={x(si) + 14} y={y(before.error) + 14} fontSize={12} fontWeight={700} fill={COLORS.cyan}>
            {drop} points less in one year
          </text>
        </g>
      )}
      <line x1={M.l} x2={W - M.r} y1={y(HUMAN_ESTIMATE)} y2={y(HUMAN_ESTIMATE)} stroke={COLORS.pink} strokeWidth={1.75} strokeDasharray="6 4" />
      <text x={W - M.r - 4} y={y(HUMAN_ESTIMATE) - 26} fontSize={11.5} fontWeight={600} textAnchor="end" fill={COLORS.pink}>
        <tspan x={W - M.r - 4}>one human annotator&apos;s estimate</tspan>
        <tspan x={W - M.r - 4} dy={14}>
          about {HUMAN_ESTIMATE}% (Karpathy, 2014)
        </tspan>
      </text>
      <text x={M.l + pw / 2} y={H - 3} fontSize={12} textAnchor="middle" fill="currentColor" opacity={0.65}>
        Year of the ImageNet challenge (ILSVRC)
      </text>
    </svg>
  );

  if (compact) return svg;

  return (
    <ChartFrame
      id="chart-imagenet"
      title={`Image recognition: ${Math.round(first.error / last.error)} times fewer errors`}
      takeaway={`The error fell from ${first.error}% in ${first.year} to ${last.error}% in ${last.year}. The biggest single drop came the year deep CNNs arrived.`}
      legend={
        <Legend>
          <LegendDot color={COLORS.slate} label="Handcrafted features" square />
          <LegendDot color={COLORS.cyan} label="Deep CNNs" square />
          <LegendDot color={COLORS.pink} label="Human estimate" dashed />
        </Legend>
      }
      caption="How often the winning entry's five best guesses all missed the right label, out of 1,000 classes. Lower is better. By 2015 networks beat one trained person's estimate."
      source="ILSVRC (ImageNet Large Scale Visual Recognition Challenge) results, 2010 to 2017. AlexNet entered as SuperVision."
    >
      {svg}
    </ChartFrame>
  );
}
