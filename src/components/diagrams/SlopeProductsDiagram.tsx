import { DiagramFrame } from "../content/Layout";

// The 5 houses of lessons 2 and 3: area (m²) and price (thousand euros).
const xs = [50, 80, 120, 65, 95];
const ys = [150, 240, 330, 200, 270];
const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length;
const XM = mean(xs);
const YM = mean(ys);
const prods = xs.map((x, i) => (x - XM) * (ys[i] - YM));
const SXY = prods.reduce((s, v) => s + v, 0);
const SXX = xs.reduce((s, x) => s + (x - XM) ** 2, 0);
const W = SXY / SXX;
const B = YM - W * XM;

const GREEN = "#34d399";
const PINK = "#f472b6";
const VIOLET = "#7c5cff";

const P = { left: 70, top: 20, w: 380, h: 280 };
const X_MIN = 40;
const X_MAX = 130;
const Y_MIN = 120;
const Y_MAX = 360;
const px = (x: number) => Math.round(P.left + ((x - X_MIN) / (X_MAX - X_MIN)) * P.w);
const py = (y: number) => Math.round(P.top + P.h - ((y - Y_MIN) / (Y_MAX - Y_MIN)) * P.h);
const fmt = (v: number) => String(Math.round(v)).replace("-", "\u2212");

/** Why the top of the slope formula measures how x and y move together: products of distances from the means, by quadrant. */
export function SlopeProductsDiagram() {
  const mx = px(XM);
  const my = py(YM);
  return (
    <DiagramFrame
      caption={`The 5 houses, split by the mean area ${XM} m² and the mean price ${YM}. Each label is (x − x̄)(y − ȳ). Points in the green quarters add to the top of the formula, the one point in a pink quarter subtracts. Sum ${fmt(SXY)}, divided by the sum of squared x distances ${fmt(SXX)}, gives w ≈ ${W.toFixed(2)}.`}
    >
      <svg
        viewBox="0 0 480 350"
        className="mx-auto h-auto w-full max-w-lg"
        role="img"
        aria-label={`Scatter plot of 5 houses with a vertical line at the mean area ${XM} and a horizontal line at the mean price ${YM}. The top-right and bottom-left quarters are green, the other two pink. Four houses lie in green quarters with products 2816, 3496, 646 and 416; one lies in a pink quarter with product −4. The best line has slope ${W.toFixed(2)}.`}
      >
        <rect x={mx} y={P.top} width={P.left + P.w - mx} height={my - P.top} fill={GREEN} fillOpacity={0.12} />
        <rect x={P.left} y={my} width={mx - P.left} height={P.top + P.h - my} fill={GREEN} fillOpacity={0.12} />
        <rect x={P.left} y={P.top} width={mx - P.left} height={my - P.top} fill={PINK} fillOpacity={0.12} />
        <rect x={mx} y={my} width={P.left + P.w - mx} height={P.top + P.h - my} fill={PINK} fillOpacity={0.12} />
        <rect x={P.left} y={P.top} width={P.w} height={P.h} fill="none" stroke="currentColor" strokeOpacity={0.4} />

        <g fontSize={13} fill="currentColor" fontWeight={700} opacity={0.75}>
          <text x={P.left + P.w - 8} y={P.top + 18} textAnchor="end">both above: +</text>
          <text x={P.left + 8} y={P.top + P.h - 10}>both below: +</text>
          <text x={P.left + 8} y={P.top + 18}>mixed: −</text>
          <text x={P.left + P.w - 8} y={P.top + P.h - 10} textAnchor="end">mixed: −</text>
        </g>

        <line x1={mx} x2={mx} y1={P.top} y2={P.top + P.h} stroke="currentColor" strokeOpacity={0.6} strokeDasharray="5 4" />
        <line x1={P.left} x2={P.left + P.w} y1={my} y2={my} stroke="currentColor" strokeOpacity={0.6} strokeDasharray="5 4" />
        <text x={mx + 5} y={P.top + P.h + 18} fontSize={13} fill="currentColor">{`x̄ = ${XM}`}</text>
        <text x={P.left - 6} y={my - 6} fontSize={13} fill="currentColor" textAnchor="end">{`ȳ = ${YM}`}</text>

        <line x1={px(X_MIN)} y1={py(W * X_MIN + B)} x2={px(X_MAX)} y2={py(W * X_MAX + B)} stroke={VIOLET} strokeWidth={2.5} />

        {xs.map((x, i) => {
          const neg = prods[i] < 0;
          return (
            <g key={x}>
              <circle cx={px(x)} cy={py(ys[i])} r={6.5} fill={neg ? PINK : GREEN} stroke="currentColor" strokeWidth={1.2} />
              <text x={px(x) + (neg ? -10 : 10)} y={py(ys[i]) + (neg ? -10 : 5)} textAnchor={neg ? "end" : "start"} fontSize={13} fontWeight={600} fill="currentColor">
                {fmt(prods[i])}
              </text>
            </g>
          );
        })}

        {[50, 110].map((x) => (
          <text key={x} x={px(x)} y={P.top + P.h + 18} textAnchor="middle" fontSize={12} fill="currentColor" opacity={0.6}>
            {x}
          </text>
        ))}
        {[150, 300].map((y) => (
          <text key={y} x={P.left - 6} y={py(y) + 4} textAnchor="end" fontSize={12} fill="currentColor" opacity={0.6}>
            {y}
          </text>
        ))}
        <text x={P.left + P.w / 2} y={P.top + P.h + 40} textAnchor="middle" fontSize={14} fill="currentColor">
          area (m²)
        </text>
      </svg>
    </DiagramFrame>
  );
}
