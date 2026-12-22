import { DiagramFrame } from "../content/Layout";

// The spam neuron of lesson 6: inputs (links, says "free", sender known), w = (0.6, 1.5, -2.5), b = -1.
const W = [0.6, 1.5, -2.5];
const B = -1;
const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));
const fmt = (v: number, d = 2) => {
  const s = String(Number(v.toFixed(d)));
  return s === "-0" ? "0" : s.replace("-", "\u2212");
};
const signed = (v: number) => (v > 0 ? `+${fmt(v)}` : v === 0 ? "0" : fmt(v));

const emails = [
  { name: "From a friend", x: [3, 1, 1] },
  { name: "From a stranger", x: [3, 1, 0] },
].map((e) => {
  const terms = [...e.x.map((v, i) => v * W[i]), B];
  const sums = terms.reduce<number[]>((acc, t) => [...acc, acc[acc.length - 1] + t], [0]);
  const z = sums[sums.length - 1];
  return { ...e, terms, sums, z, p: sigmoid(z) };
});
const labels = (x: number[]) => [`links: ${x[0]} × 0.6`, `"free": ${x[1]} × 1.5`, `known: ${x[2]} × (−2.5)`, "bias b"];

const CYAN = "#22d3ee";
const PINK = "#f472b6";
const AMBER = "#fbbf24";
const GREEN = "#34d399";

const Z_MIN = -1.5;
const Z_MAX = 4;
const LEFT = 200;
const RIGHT = 585;
const zx = (z: number) => Math.round((LEFT + ((z - Z_MIN) / (Z_MAX - Z_MIN)) * (RIGHT - LEFT)) * 100) / 100;
const ROW = 22;
const BLOCK = [34, 168];
const AXIS_Y = 300;

/** The weighted sum of the spam neuron as a vote: each input pushes z up or down, for an email from a friend and from a stranger. */
export function NeuronVoteDiagram() {
  return (
    <DiagramFrame
      caption={`Each bar is one term of z = w₁x₁ + w₂x₂ + w₃x₃ + b, added from top to bottom. Bars to the right push towards spam, bars to the left towards the inbox. The friend's email ends at z = ${fmt(emails[0].z)}, left of 0, so σ(z) = ${fmt(emails[0].p)}. The stranger's ends at z = ${fmt(emails[1].z)}, so σ(z) = ${fmt(emails[1].p)}.`}
    >
      <svg
        viewBox="0 0 600 330"
        className="mx-auto h-auto w-full max-w-2xl"
        role="img"
        aria-label={`Two waterfall charts of the spam neuron's weighted sum. From a friend: links add 1.8, "free" adds 1.5, sender known subtracts 2.5, the bias subtracts 1, total ${fmt(emails[0].z)}, probability ${fmt(emails[0].p)}, inbox. From a stranger: the same, but sender known adds 0, total ${fmt(emails[1].z)}, probability ${fmt(emails[1].p)}, spam.`}
      >
        <line x1={zx(0)} x2={zx(0)} y1={20} y2={AXIS_Y} stroke="currentColor" strokeOpacity={0.5} strokeDasharray="4 4" />
        <text x={zx(0) + 6} y={14} fontSize={13} fill="currentColor" opacity={0.7}>
          z = 0, σ = 0.5
        </text>

        {emails.map((e, k) => {
          const top = BLOCK[k];
          const spam = e.p >= 0.5;
          return (
            <g key={e.name}>
              <text x={10} y={top + 6} fontSize={15} fontWeight={700} fill="currentColor">
                {e.name}
              </text>
              {e.terms.map((t, i) => {
                const y = top + 18 + i * ROW;
                const a = e.sums[i];
                const b = e.sums[i + 1];
                const color = i === 3 ? AMBER : t >= 0 ? CYAN : PINK;
                const x0 = zx(Math.min(a, b));
                const w = Math.max(2, zx(Math.max(a, b)) - x0);
                return (
                  <g key={i}>
                    <text x={10} y={y + 12} fontSize={13} fill="currentColor" opacity={0.8}>
                      {labels(e.x)[i]}
                    </text>
                    <rect x={x0} y={y} width={w} height={15} rx={3} fill={color} fillOpacity={0.3} stroke={color} strokeWidth={1.6} />
                    <text x={t >= 0 ? zx(b) + 6 : zx(b) - 6} y={y + 12} fontSize={13} fontWeight={600} fill="currentColor" textAnchor={t >= 0 ? "start" : "end"}>
                      {signed(t)}
                    </text>
                    {i < 3 && <line x1={zx(b)} x2={zx(b)} y1={y + 15} y2={y + ROW} stroke="currentColor" strokeOpacity={0.45} strokeDasharray="2 2" />}
                  </g>
                );
              })}
              <circle cx={zx(e.z)} cy={top + 18 + 4 * ROW + 6} r={6} fill={spam ? PINK : GREEN} stroke="currentColor" strokeWidth={1.2} />
              <text x={10} y={top + 18 + 4 * ROW + 11} fontSize={14} fontWeight={700} fill="currentColor">
                {`z = ${fmt(e.z)}, σ(z) = ${fmt(e.p)}`}
              </text>
              <text x={zx(e.z) + (spam ? 12 : -12)} y={top + 18 + 4 * ROW + 11} fontSize={14} fontWeight={700} fill={spam ? PINK : GREEN} textAnchor={spam ? "start" : "end"}>
                {spam ? "spam" : "inbox"}
              </text>
            </g>
          );
        })}

        <line x1={LEFT} x2={RIGHT} y1={AXIS_Y} y2={AXIS_Y} stroke="currentColor" strokeOpacity={0.5} />
        {[-1, 0, 1, 2, 3, 4].map((v) => (
          <g key={v}>
            <line x1={zx(v)} x2={zx(v)} y1={AXIS_Y} y2={AXIS_Y + 5} stroke="currentColor" strokeOpacity={0.5} />
            <text x={zx(v)} y={AXIS_Y + 19} fontSize={12} textAnchor="middle" fill="currentColor" opacity={0.7}>
              {fmt(v)}
            </text>
          </g>
        ))}
        <text x={LEFT - 8} y={AXIS_Y + 19} fontSize={13} textAnchor="end" fill="currentColor" opacity={0.8}>
          running sum z
        </text>
      </svg>
    </DiagramFrame>
  );
}
