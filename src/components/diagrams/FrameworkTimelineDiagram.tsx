import { DiagramFrame } from "../content/Layout";

const Y0 = 2007;
const Y1 = 2024;
const W = 1300;
const LEFT = 70;
const RIGHT = 1180;
const TRACK_END = W - 10;
const COL = (RIGHT - LEFT) / (Y1 - Y0);
/** Center of the column of a year. */
const x = (year: number) => LEFT + (year - Y0 + 0.5) * COL;

const LANES = ["theano", "caffe", "keras", "tensorflow", "jax", "pytorch"] as const;
type Lane = (typeof LANES)[number];
const LANE_TOP = 88;
const LANE_GAP = 74;
const y = (lane: Lane) => LANE_TOP + LANES.indexOf(lane) * LANE_GAP;
const BOX_H = 50;
const H = LANE_TOP + (LANES.length - 1) * LANE_GAP + BOX_H / 2 + 14;

const COLORS: Record<Lane, string> = {
  theano: "#7c5cff",
  caffe: "#7c5cff",
  keras: "#f472b6",
  tensorflow: "#fbbf24",
  jax: "#22d3ee",
  pytorch: "#34d399",
};

type Release = { lane: Lane; year: number; name: string; by: string; w: number };

const RELEASES: Release[] = [
  { lane: "theano", year: 2007, name: "Theano", by: "Université de Montréal", w: 170 },
  { lane: "caffe", year: 2013, name: "Caffe", by: "Yangqing Jia, UC Berkeley", w: 176 },
  { lane: "keras", year: 2015, name: "Keras", by: "François Chollet", w: 132 },
  { lane: "tensorflow", year: 2015, name: "TensorFlow", by: "Google Brain", w: 132 },
  { lane: "pytorch", year: 2017, name: "PyTorch", by: "Facebook AI Research", w: 152 },
  { lane: "jax", year: 2018, name: "JAX", by: "Google", w: 110 },
  { lane: "tensorflow", year: 2019, name: "TensorFlow 2.0", by: "eager by default", w: 140 },
  { lane: "keras", year: 2023, name: "Keras 3", by: "multi-backend", w: 128 },
  { lane: "pytorch", year: 2023, name: "PyTorch 2.0", by: "torch.compile", w: 128 },
];

/** Each lane's track; a track without an end is still developed and fades out at the right edge. */
const TRACKS: { lane: Lane; from: number; to: number | null }[] = [
  { lane: "theano", from: 2007, to: 2017 },
  { lane: "keras", from: 2015, to: null },
  { lane: "tensorflow", from: 2015, to: null },
  { lane: "jax", from: 2018, to: null },
  { lane: "pytorch", from: 2017, to: null },
];

export function FrameworkTimelineDiagram() {
  const tf2Top = y("tensorflow") - BOX_H / 2;
  const joinStart = x(2017.3);
  const k3Right = x(2023) + 64;
  const bracketX = W - 60;
  const backends = ["tensorflow", "jax", "pytorch"] as const;

  return (
    <DiagramFrame caption="Deep learning frameworks from 2007 to 2023 and who built them. Keras became the main API of TensorFlow 2.0; Keras 3 runs on TensorFlow, JAX or PyTorch. Tracks that fade out at the right are still developed.">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full max-sm:min-w-[760px]!"
        role="img"
        aria-label="Timeline from 2007 to 2023. Theano from Université de Montréal, 2007, developed until 2017. Caffe by Yangqing Jia at UC Berkeley, 2013. Keras by François Chollet and TensorFlow from Google Brain, both 2015. PyTorch from Facebook AI Research, 2017. JAX from Google, 2018. TensorFlow 2.0 in 2019, with Keras as its main API. Keras 3 and PyTorch 2.0 in 2023; Keras 3 runs on TensorFlow, JAX or PyTorch."
        fontSize={13}
      >
        <defs>
          <marker id="fwt-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 z" fill="currentColor" />
          </marker>
          {LANES.map((l) => (
            <linearGradient key={l} id={`fwt-fade-${l}`} x1="0" x2="1" y1="0" y2="0">
              <stop offset="0%" stopColor={COLORS[l]} stopOpacity={0.75} />
              <stop offset="100%" stopColor={COLORS[l]} stopOpacity={0.1} />
            </linearGradient>
          ))}
        </defs>

        {/* year axis */}
        <line x1={LEFT} x2={TRACK_END} y1={38} y2={38} stroke="currentColor" opacity={0.35} />
        {Array.from({ length: Y1 - Y0 }, (_, i) => Y0 + i).map((yr) => (
          <g key={yr}>
            <line x1={x(yr)} x2={x(yr)} y1={42} y2={H - 6} stroke="currentColor" opacity={0.07} />
            <line x1={x(yr)} x2={x(yr)} y1={34} y2={42} stroke="currentColor" opacity={0.4} />
            <text x={x(yr)} y={24} textAnchor="middle" fill="currentColor" opacity={0.65} fontSize={13}>
              {yr}
            </text>
          </g>
        ))}

        {/* tracks */}
        {TRACKS.map((t) => {
          const end = t.to === null ? TRACK_END : x(t.to);
          return (
            <g key={t.lane}>
              <line
                x1={x(t.from)}
                x2={end}
                y1={y(t.lane)}
                y2={y(t.lane)}
                stroke={t.to === null ? `url(#fwt-fade-${t.lane})` : COLORS[t.lane]}
                strokeOpacity={t.to === null ? 1 : 0.6}
                strokeWidth={3}
              />
              {t.to !== null && (
                <>
                  <line x1={end} x2={end} y1={y(t.lane) - 9} y2={y(t.lane) + 9} stroke={COLORS[t.lane]} strokeWidth={3} />
                  <text x={end + 10} y={y(t.lane) + 4} fill="currentColor" opacity={0.7} fontSize={13}>
                    development ended in {t.to}
                  </text>
                </>
              )}
            </g>
          );
        })}

        {/* Keras joins TensorFlow */}
        <path
          d={`M${joinStart} ${y("keras")} C ${joinStart + 60} ${y("keras")}, ${x(2019) - 10} ${y("keras") + 10}, ${x(2019)} ${tf2Top - 3}`}
          fill="none"
          stroke="#f472b6"
          strokeWidth={2.2}
          strokeDasharray="6 4"
          markerEnd="url(#fwt-arrow)"
        >
          <animate attributeName="stroke-dashoffset" from="20" to="0" dur="1.6s" repeatCount="indefinite" />
        </path>
        <text x={joinStart} y={y("keras") - 12} fill="currentColor" fontSize={13} opacity={0.85}>
          Keras becomes the main API of TensorFlow 2.0
        </text>

        {/* Keras 3 runs on three backends */}
        <path
          d={`M${k3Right} ${y("keras")} H ${bracketX} V ${y("pytorch")}`}
          fill="none"
          stroke="#f472b6"
          strokeWidth={2.2}
          strokeDasharray="5 4"
        >
          <animate attributeName="stroke-dashoffset" from="18" to="0" dur="1.6s" repeatCount="indefinite" />
        </path>
        {backends.map((l) => (
          <circle key={l} cx={bracketX} cy={y(l)} r={6} fill={COLORS[l]} stroke="currentColor" strokeWidth={1.5} />
        ))}
        <text x={bracketX - 14} y={y("keras") + 46} textAnchor="end" fill="currentColor" fontSize={13} opacity={0.85}>
          Keras 3 runs on TensorFlow, JAX or PyTorch
        </text>

        {/* releases: an opaque panel under each box hides the track behind it */}
        {RELEASES.map((r) => {
          const cx = x(r.year);
          const cy = y(r.lane);
          const box = { x: cx - r.w / 2, y: cy - BOX_H / 2, width: r.w, height: BOX_H, rx: 10 };
          return (
            <g key={r.name}>
              <rect {...box} fill="var(--panel)" />
              <rect {...box} fill={COLORS[r.lane]} fillOpacity={0.22} stroke={COLORS[r.lane]} strokeWidth={1.8} />
              <text x={cx} y={cy - 4} textAnchor="middle" fill="currentColor" fontWeight={700} fontSize={14}>
                {r.name}
              </text>
              <text x={cx} y={cy + 14} textAnchor="middle" fill="currentColor" opacity={0.75} fontSize={13}>
                {r.by}
              </text>
            </g>
          );
        })}
      </svg>
    </DiagramFrame>
  );
}
