import type { Exhibit, Pic, Series } from "./cases";

const GREEN = "#34d399";
const PINK = "#f472b6";
const T = ({ x, y, a = "start", b, o = 1, children }: { x: number; y: number; a?: "start" | "middle" | "end"; b?: boolean; o?: number; children: React.ReactNode }) => (
  <text x={x} y={y} textAnchor={a} fontSize={13} fontWeight={b ? 700 : 400} fill="currentColor" opacity={o}>
    {children}
  </text>
);

function Legend({ series }: { series: Series[] }) {
  if (series.length < 2) return null;
  return (
    <div className="mb-1 flex flex-wrap gap-x-4 text-sm">
      {series.map((s) => (
        <span key={s.name} className="flex items-center gap-1.5">
          <span aria-hidden className="h-1 w-5 rounded-full" style={{ background: s.color, opacity: s.dash ? 0.5 : 1 }} />
          {s.name}
        </span>
      ))}
    </div>
  );
}

function Lines({ e }: { e: Extract<Exhibit, { kind: "lines" }> }) {
  const max = e.max ?? Math.max(...e.series.flatMap((s) => s.values)) * 1.05;
  const x = (i: number, n: number) => 48 + (i / (n - 1)) * 430;
  const y = (v: number) => 190 - (Math.min(v, max) / max) * 172;
  const steps = max <= 1 ? [0, 0.5, 1] : [0, 1, 2];
  const share = max <= 1;
  return (
    <>
      <Legend series={e.series} />
      <svg viewBox="0 0 500 228" className="h-auto w-full" role="img" aria-label={`${e.y} over ${e.x}: ${e.series.map((s) => `${s.name} from ${s.values[0]} to ${s.values[s.values.length - 1]}`).join(", ")}`}>
        {steps.map((v) => (
          <g key={v}>
            <line x1={48} x2={478} y1={y(v)} y2={y(v)} stroke="currentColor" strokeOpacity={v ? 0.14 : 0.4} />
            <T x={42} y={y(v) + 4.5} a="end" o={0.75}>
              {share ? `${v * 100}%` : v}
            </T>
          </g>
        ))}
        {e.series.map((s) => (
          <polyline key={s.name} points={s.values.map((v, i) => `${x(i, s.values.length)},${y(v)}`).join(" ")} fill="none" stroke={s.color} strokeWidth={3} strokeLinejoin="round" strokeDasharray={s.dash ? "7 5" : undefined} />
        ))}
        <T x={48} y={210} o={0.75}>
          {e.ticks[0]}
        </T>
        <T x={478} y={210} a="end" o={0.75}>
          {e.ticks[1]}
        </T>
        <T x={263} y={222} a="middle" o={0.75}>
          {e.x}
        </T>
        <T x={48} y={12} b o={0.8}>
          {e.y}
        </T>
      </svg>
    </>
  );
}

function Bars({ e }: { e: Extract<Exhibit, { kind: "bars" }> }) {
  const max = e.max ?? Math.max(...e.series.flatMap((s) => s.values), 1);
  const n = e.labels.length;
  const slot = 470 / n;
  const many = e.series.length > 1;
  const w = Math.min(70, (slot * 0.76) / e.series.length);
  const show = (v: number) => (e.unit === "%" ? `${v > 0 && v < 0.05 ? "<0.1" : v.toFixed(v >= 99.95 || v === 0 ? 0 : 1)}%` : v.toLocaleString("en-US"));
  return (
    <>
      <Legend series={e.series} />
      <svg viewBox="0 0 500 228" className="h-auto w-full" role="img" aria-label={e.series.map((s) => `${s.name}: ${s.values.map((v, i) => `${e.labels[i]} ${show(v)}`).join(", ")}`).join("; ")}>
        {e.series.map((s, k) =>
          s.values.map((v, i) => {
            const h = (v / max) * 170;
            const x = 15 + i * slot + slot / 2 + (k - e.series.length / 2) * w;
            return (
              <g key={`${k}-${i}`}>
                <rect x={x} y={198 - h} width={Math.max(2, w - 2)} height={h} rx={3} fill={s.color} fillOpacity={0.75} />
                {!many && (
                  <T x={x + w / 2 - 1} y={192 - h} a="middle" b>
                    {show(v)}
                  </T>
                )}
              </g>
            );
          }),
        )}
        <line x1={15} x2={485} y1={198} y2={198} stroke="currentColor" strokeOpacity={0.4} />
        {e.labels.map((l, i) => (
          <T key={i} x={15 + i * slot + slot / 2} y={216} a="middle" o={0.85}>
            {l}
          </T>
        ))}
      </svg>
    </>
  );
}

function Matrix({ labels, cells }: { labels: string[]; cells: number[][] }) {
  const big = labels.length > 5;
  return (
    <div className="overflow-x-auto">
      <p className="mb-1 text-center text-sm text-foreground/75">Rows: what it really is. Columns: what the model said.</p>
      <table className={`mx-auto border-separate border-spacing-0.5 text-center tabular-nums ${big ? "text-xs sm:text-sm" : "text-base"}`}>
        <thead>
          <tr>
            <td />
            {labels.map((l) => (
              <th key={l} scope="col" className="px-1 font-semibold">
                {l}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {cells.map((r, i) => {
            const all = r.reduce((a, b) => a + b, 0);
            return (
              <tr key={i}>
                <th scope="row" className="pr-1.5 text-right font-semibold">
                  {labels[i]}
                </th>
                {r.map((v, j) => (
                  <td key={j} className={`rounded ${big ? "h-6 min-w-6 px-0.5 sm:h-7 sm:min-w-8" : "h-14 min-w-20 text-xl font-bold"} ${v ? "" : "text-foreground/45"}`} style={{ background: `color-mix(in srgb, ${i === j ? GREEN : PINK} ${v ? Math.round(12 + (v / all) * 55) : 3}%, transparent)` }}>
                    {v.toLocaleString("en-US")}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function Digit({ p }: { p: Pic }) {
  return (
    <figure className="w-14 sm:w-16">
      <svg viewBox="0 0 8 8" className="block h-auto w-full rounded border border-border" shapeRendering="crispEdges" role="img" aria-label={p.cap || "a small picture of a digit"}>
        <rect width={8} height={8} fill="#000" />
        {p.img.map((v, i) => v > 0 && <rect key={i} x={i % 8} y={Math.floor(i / 8)} width={1.02} height={1.02} fill={`rgb(${v * 28},${v * 28},${v * 28})`} />)}
      </svg>
      {p.cap && <figcaption className={`mt-0.5 text-center text-xs ${p.mark === "bad" ? "font-semibold text-rose-300" : ""}`}>{p.cap}</figcaption>}
    </figure>
  );
}

/** One piece of evidence of a case. */
export function ExhibitView({ e }: { e: Exhibit }) {
  switch (e.kind) {
    case "lines":
      return <Lines e={e} />;
    case "bars":
      return <Bars e={e} />;
    case "matrix":
      return <Matrix labels={e.labels} cells={e.cells} />;
    case "pics":
      return (
        <div className="flex flex-col gap-2.5">
          {e.groups.map((g) => (
            <div key={g.label}>
              <p className="mb-1 text-sm font-semibold">{g.label}</p>
              <div className="flex flex-wrap gap-2">
                {g.pics.map((p, i) => (
                  <Digit key={i} p={p} />
                ))}
              </div>
            </div>
          ))}
        </div>
      );
    case "table":
      return (
        <div className="overflow-x-auto">
          <table className="w-full text-sm tabular-nums">
            <thead>
              <tr className="border-b border-border text-left">
                {e.head.map((h, i) => (
                  <th key={i} className="px-2 py-1 font-semibold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {e.rows.map((r, i) => (
                <tr key={i} className="border-b border-border/50">
                  {r.map((c, j) => (
                    <td key={j} className="px-2 py-1">
                      {typeof c === "number" ? c.toLocaleString("en-US") : c}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case "points": {
      const sx = (v: number) => 250 + v * 78;
      const sy = (v: number) => 112 - v * 78;
      const [a, b, c] = e.line;
      // the border a·x + b·y + c = 0, drawn as y over x
      const ly = (x: number) => -(a * x + c) / b;
      return (
        <svg viewBox="0 0 500 224" className="h-auto w-full" role="img" aria-label="Points of one class in the middle and of the other in a ring around it, with a straight line across">
          {e.pts.map(([x, y, k], i) => (
            <circle key={i} cx={sx(x)} cy={sy(y)} r={4.5} fill={k ? PINK : "#22d3ee"} fillOpacity={0.8} />
          ))}
          <line x1={sx(-2.4)} y1={sy(ly(-2.4))} x2={sx(2.4)} y2={sy(ly(2.4))} stroke="currentColor" strokeWidth={2.5} strokeDasharray="8 5" />
          <T x={330} y={18}>
            the model&apos;s border: dashed
          </T>
        </svg>
      );
    }
    case "weights":
      return (
        <svg viewBox="0 0 8 8" className="mx-auto block h-auto w-48 rounded-lg border border-border" shapeRendering="crispEdges" role="img" aria-label="The weight of each of the 64 pixels">
          {e.w.map((v, i) => (
            <rect key={i} x={i % 8} y={Math.floor(i / 8)} width={1.01} height={1.01} fill={v > 0 ? GREEN : PINK} fillOpacity={Math.min(1, Math.abs(v))} />
          ))}
        </svg>
      );
  }
}
