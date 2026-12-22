import type { ReactNode } from "react";
import { DiagramFrame } from "../content/Layout";

const VIOLET = "#7c5cff";
const CYAN = "#22d3ee";
const AMBER = "#fbbf24";
const GREEN = "#34d399";

// Supervised: two labelled classes on either side of a learned boundary.
const CATS = [
  [45, 122],
  [60, 152],
  [82, 132],
  [70, 102],
  [100, 152],
  [112, 130],
];
const DOGS = [
  [122, 62],
  [150, 82],
  [176, 112],
  [142, 106],
  [186, 72],
  [108, 82],
];

// Unsupervised: points without labels that fall into three groups.
const CLUSTERS = [
  { cx: 58, cy: 78, pts: [[-12, -8], [6, -14], [14, 4], [-4, 10], [-16, 8], [2, -2]] },
  { cx: 158, cy: 72, pts: [[-10, -10], [10, -8], [14, 8], [-6, 12], [0, 0], [-16, 2]] },
  { cx: 108, cy: 142, pts: [[-14, -6], [4, -12], [16, 0], [6, 12], [-8, 10], [0, 0]] },
];

function Panel({ title, sub, children }: { title: string; sub: string; children: ReactNode }) {
  return (
    <svg viewBox="0 0 220 214" className="mx-auto h-auto w-full max-w-[17rem]" aria-hidden>
      <text x={110} y={20} textAnchor="middle" fill="currentColor" fontSize={17} fontWeight={700}>
        {title}
      </text>
      <rect x={14} y={32} width={192} height={150} rx={10} fill="currentColor" fillOpacity={0.04} stroke="currentColor" strokeOpacity={0.2} />
      {children}
      <text x={110} y={204} textAnchor="middle" fill="currentColor" fontSize={14} opacity={0.8}>
        {sub}
      </text>
    </svg>
  );
}

/** The three kinds of machine learning, side by side: labelled points, unlabelled groups, and an agent rewarded for its actions. */
export function LearningKindsDiagram() {
  return (
    <DiagramFrame caption="Supervised learning gets the answers, unsupervised learning finds groups without answers, and reinforcement learning learns from rewards for its actions.">
      <div
        role="img"
        aria-label="Three panels. Supervised: violet dots labelled cat and cyan squares labelled dog, separated by a dashed line the model learned. Unsupervised: grey dots without labels, and the model draws a dashed circle around each of three groups. Reinforcement: an agent sends an action to an environment, and the environment sends back a reward and the new situation."
        className="grid gap-4 sm:grid-cols-3"
      >
        <Panel title="Supervised" sub="every example has a label">
          <line x1={34} y1={45} x2={196} y2={167} stroke="currentColor" strokeOpacity={0.6} strokeWidth={2} strokeDasharray="6 5" />
          {CATS.map(([x, y]) => (
            <circle key={`c${x}-${y}`} cx={x} cy={y} r={6} fill={VIOLET} fillOpacity={0.35} stroke={VIOLET} strokeWidth={2} />
          ))}
          {DOGS.map(([x, y]) => (
            <rect key={`d${x}-${y}`} x={x - 6} y={y - 6} width={12} height={12} fill={CYAN} fillOpacity={0.35} stroke={CYAN} strokeWidth={2} />
          ))}
          <text x={30} y={172} fill={VIOLET} fontSize={14} fontWeight={700}>
            cat
          </text>
          <text x={190} y={52} textAnchor="end" fill={CYAN} fontSize={14} fontWeight={700}>
            dog
          </text>
        </Panel>

        <Panel title="Unsupervised" sub="no labels: the model finds groups">
          {CLUSTERS.map((c) => (
            <g key={`${c.cx}-${c.cy}`}>
              <circle cx={c.cx} cy={c.cy} r={28} fill={GREEN} fillOpacity={0.1} stroke={GREEN} strokeWidth={2} strokeDasharray="5 4" />
              {c.pts.map(([dx, dy]) => (
                <circle key={`${dx}-${dy}`} cx={c.cx + dx} cy={c.cy + dy} r={4.5} fill="currentColor" opacity={0.55} />
              ))}
            </g>
          ))}
        </Panel>

        <Panel title="Reinforcement" sub="actions earn rewards">
          <defs>
            <marker id="lk-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M0 0 L10 5 L0 10 z" fill="currentColor" />
            </marker>
            <marker id="lk-arrow-amber" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M0 0 L10 5 L0 10 z" fill={AMBER} />
            </marker>
          </defs>
          <rect x={24} y={86} width={70} height={42} rx={10} fill={VIOLET} fillOpacity={0.2} stroke={VIOLET} strokeWidth={2} />
          <text x={59} y={112} textAnchor="middle" fill="currentColor" fontSize={15} fontWeight={600}>
            agent
          </text>
          <rect x={120} y={86} width={78} height={42} rx={10} fill={CYAN} fillOpacity={0.2} stroke={CYAN} strokeWidth={2} />
          <text x={159} y={105} textAnchor="middle" fill="currentColor" fontSize={14} fontWeight={600}>
            game or
          </text>
          <text x={159} y={121} textAnchor="middle" fill="currentColor" fontSize={14} fontWeight={600}>
            world
          </text>
          <path d="M59 84 C 70 48, 140 48, 155 82" fill="none" stroke="currentColor" strokeOpacity={0.7} strokeWidth={2} markerEnd="url(#lk-arrow)" />
          <text x={107} y={52} textAnchor="middle" fill="currentColor" fontSize={14}>
            action
          </text>
          <path d="M159 130 C 148 168, 72 168, 61 132" fill="none" stroke={AMBER} strokeWidth={2.5} markerEnd="url(#lk-arrow-amber)" />
          <text x={110} y={176} textAnchor="middle" fill="currentColor" fontSize={14}>
            reward, new state
          </text>
        </Panel>
      </div>
    </DiagramFrame>
  );
}
