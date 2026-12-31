"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";
import { AMBER, CYAN, GREEN, PINK } from "./palette";

// The ten past loans of lesson 5: income (thousand per month), age, repaid.
const LOANS: [number, number, boolean][] = [
  [3.2, 45, true],
  [4.1, 31, true],
  [2.8, 52, true],
  [5.0, 38, true],
  [3.6, 27, true],
  [2.9, 44, false],
  [1.9, 35, false],
  [2.2, 48, false],
  [1.5, 29, false],
  [2.4, 57, true],
];
type Loan = (typeof LOANS)[number];
const gini = (g: Loan[]) => {
  const p = g.filter((l) => l[2]).length / g.length;
  return 1 - p * p - (1 - p) * (1 - p);
};
/** Average impurity of the two sides of a split, weighted by their sizes. */
const after = (g: Loan[], test: (l: Loan) => boolean) => {
  const a = g.filter(test);
  const b = g.filter((l) => !test(l));
  return (a.length * gini(a) + b.length * gini(b)) / g.length;
};
const G0 = gini(LOANS);
const G_AGE = after(LOANS, (l) => l[1] > 40);
const G_INC = after(LOANS, (l) => l[0] > 2.5);
const f = (v: number) => v.toFixed(3).replace(/0$/, "");

const steps: AnimStep[] = [
  { label: <>Ten past loans: 6 repaid, 4 not. The mix has Gini impurity {f(G0)}, and the tree looks for a question that separates the colours.</> },
  { label: <>Try &quot;age above 40?&quot;. Both sides still hold 3 repaid and 2 not, so the impurity stays at {f(G_AGE)}. This question is useless.</> },
  { label: <>Try &quot;income above 2.5?&quot;. The right side is almost all repaid. The impurity falls from {f(G0)} to <b>{f(G_INC)}</b>, so this question wins.</> },
  { label: <>It becomes the root of the tree. Now repeat the search <b>inside each side</b>.</> },
  { label: <>Left side: &quot;income above 2.3?&quot; separates the one repaid loan from the three others. Both new groups are pure.</> },
  { label: <>Right side: &quot;income above 3.05?&quot; gives a pure group of four. The group in between keeps one of each.</> },
  { label: <>Stop at depth 2. One more question would fix the last two loans, but it would <b>memorize a single person</b>, not learn a rule.</> },
  { label: <>A new applicant with income 3.4 and age 33: above 2.5, then above 3.05. The leaf says <b>repaid</b>.</> },
];

const X = (inc: number) => 44 + (inc - 1) * 78;
const Y = (age: number) => 262 - (age - 22) * 6;

function Node({ x, y, on, hot, lines, color = AMBER }: { x: number; y: number; on: boolean; hot?: boolean; lines: string[]; color?: string }) {
  return (
    <g opacity={on ? 1 : 0}>
      <rect x={x - 58} y={y - 21} width={116} height={42} rx={9} fill={color} fillOpacity={hot ? 0.38 : 0.14} stroke={color} strokeWidth={hot ? 2.5 : 1.5} />
      {lines.map((l, i) => (
        <text key={l} x={x} y={y + 5 + (i - (lines.length - 1) / 2) * 16} textAnchor="middle" fontSize={13.5} fontWeight={600} fill="currentColor">
          {l}
        </text>
      ))}
    </g>
  );
}

export function TreeSplitAnimDiagram() {
  return (
    <AnimatedDiagram
      phoneScroll
      title="How a decision tree picks its questions"
      steps={steps}
      ariaLabel="Ten loans as points by income and age. A split on age above 40 leaves the impurity at 0.48. A split on income above 2.5 lowers it to 0.317 and becomes the root. The left side is split at income 2.3 and the right side at 3.05, which gives four leaves. A new applicant with income 3.4 falls in the leaf that predicts repaid."
      caption="Every question is a straight cut at one value of one feature, so the regions are always boxes."
    >
      {(s) => {
        const root = s >= 3;
        const line = (on: boolean, x: number, dash = false) => (
          <line x1={X(x)} x2={X(x)} y1={36} y2={268} stroke={AMBER} strokeWidth={3} strokeDasharray={dash ? "7 5" : undefined} opacity={on ? 1 : 0} />
        );
        return (
          <svg viewBox="0 0 780 306" className="mx-auto h-auto w-full max-w-4xl">
            {/* the regions of the finished tree */}
            <g opacity={s >= 5 ? 1 : 0}>
              <rect x={36} y={36} width={X(2.3) - 36} height={232} fill={PINK} fillOpacity={0.12} />
              <rect x={X(2.3)} y={36} width={X(2.5) - X(2.3)} height={232} fill={GREEN} fillOpacity={0.16} />
              <rect x={X(3.05)} y={36} width={376 - X(3.05)} height={232} fill={GREEN} fillOpacity={0.12} />
            </g>
            <rect x={36} y={36} width={340} height={232} fill="none" stroke="currentColor" strokeOpacity={0.3} />
            <text x={206} y={298} textAnchor="middle" fontSize={14} fill="currentColor" opacity={0.75}>
              income (thousand per month)
            </text>
            {[2, 3, 4, 5].map((v) => (
              <text key={v} x={X(v)} y={283} textAnchor="middle" fontSize={12.5} fill="currentColor" opacity={0.6}>
                {v}
              </text>
            ))}
            <text x={18} y={152} textAnchor="middle" fontSize={14} fill="currentColor" opacity={0.75} transform="rotate(-90 18 152)" style={{ transformBox: "view-box" }}>
              age
            </text>
            <line x1={36} x2={376} y1={Y(40)} y2={Y(40)} stroke={AMBER} strokeWidth={3} strokeDasharray="7 5" opacity={s === 1 ? 1 : 0} />
            {line(s === 2, 2.5, true)}
            {line(root, 2.5)}
            {line(s >= 4, 2.3)}
            {line(s >= 5, 3.05)}
            {LOANS.map(([inc, age, ok]) => (
              <g key={age}>
                <circle cx={X(inc)} cy={Y(age)} r={9} fill={ok ? GREEN : PINK} fillOpacity={0.85} />
                <text x={X(inc)} y={Y(age) + 4.5} textAnchor="middle" fontSize={12} fontWeight={700} fill="#0b1020">
                  {ok ? "✓" : "✗"}
                </text>
              </g>
            ))}
            <g opacity={s === 7 ? 1 : 0}>
              <circle cx={X(3.4)} cy={Y(33)} r={12} fill={CYAN} fillOpacity={0.35} stroke={CYAN} strokeWidth={3} />
              <text x={X(3.4)} y={Y(33) + 5} textAnchor="middle" fontSize={14} fontWeight={700} fill="currentColor">
                ?
              </text>
            </g>
            <g fontSize={13.5} fill="currentColor">
              <circle cx={44} cy={18} r={7} fill={GREEN} />
              <text x={57} y={23}>
                repaid
              </text>
              <circle cx={122} cy={18} r={7} fill={PINK} />
              <text x={135} y={23}>
                not repaid
              </text>
            </g>

            {/* impurity meter, replaced by the tree once the root is chosen */}
            <g opacity={s <= 2 ? 1 : 0}>
              <text x={420} y={70} fontSize={15} fontWeight={600} fill="currentColor">
                Impurity: lower is better
              </text>
              {[
                { name: "before", v: G0, on: true },
                { name: "age > 40", v: G_AGE, on: s >= 1 },
                { name: "income > 2.5", v: G_INC, on: s >= 2 },
              ].map((r, i) => (
                <g key={r.name} opacity={r.on ? 1 : 0.15}>
                  <text x={510} y={112 + i * 48} textAnchor="end" fontSize={14} fill="currentColor">
                    {r.name}
                  </text>
                  <rect x={522} y={96 + i * 48} width={r.v * 380} height={24} rx={5} fill={i === 2 ? GREEN : AMBER} fillOpacity={0.35} stroke={i === 2 ? GREEN : AMBER} />
                  <text x={522 + r.v * 380 + 8} y={113 + i * 48} fontSize={15} fontWeight={700} fill="currentColor">
                    {f(r.v)}
                  </text>
                </g>
              ))}
            </g>
            <g opacity={root ? 1 : 0}>
              <g stroke="currentColor" strokeOpacity={0.45} strokeWidth={1.5}>
                <path d="M585 81 L485 129 M585 81 L685 129" fill="none" />
                <path d="M485 171 L443 219 M485 171 L527 219" fill="none" opacity={s >= 4 ? 1 : 0} />
                <path d="M685 171 L643 219 M685 171 L727 219" fill="none" opacity={s >= 5 ? 1 : 0} />
              </g>
              <path d="M585 81 L685 129 M685 171 L727 219" fill="none" stroke={CYAN} strokeWidth={4} opacity={s === 7 ? 1 : 0} />
              <g fontSize={13} fill="currentColor" opacity={0.7}>
                <text x={518} y={100} textAnchor="end">
                  no
                </text>
                <text x={652} y={100}>
                  yes
                </text>
              </g>
              <Node x={585} y={60} on hot={s === 3 || s === 7} lines={["income > 2.5?"]} />
              <Node x={485} y={150} on={s >= 4} hot={s === 4} lines={["income > 2.3?"]} />
              <Node x={485} y={150} on={s === 3} lines={["next question?"]} />
              <Node x={685} y={150} on={s === 3 || s === 4} lines={["next question?"]} />
              <Node x={685} y={150} on={s >= 5} hot={s === 5 || s === 7} lines={["income > 3.05?"]} />
              {[
                { x: 443, t: "not repaid", n: "3 of 3", c: PINK, at: 4 },
                { x: 527, t: "repaid", n: "1 of 1", c: GREEN, at: 4 },
                { x: 643, t: "undecided", n: "1 of each", c: AMBER, at: 5 },
                { x: 727, t: "repaid", n: "4 of 4", c: GREEN, at: 5 },
              ].map((l) => (
                <g key={l.x} opacity={s >= l.at ? 1 : 0}>
                  <rect x={l.x - 40} y={220} width={80} height={46} rx={9} fill={l.c} fillOpacity={(s === 7 && l.x === 727) || (s === 6 && l.x === 643) ? 0.45 : 0.16} stroke={l.c} strokeWidth={(s === 7 && l.x === 727) || (s === 6 && l.x === 643) ? 3 : 1.5} />
                  <text x={l.x} y={240} textAnchor="middle" fontSize={13} fontWeight={700} fill="currentColor">
                    {l.t}
                  </text>
                  <text x={l.x} y={257} textAnchor="middle" fontSize={12.5} fill="currentColor" opacity={0.75}>
                    {l.n}
                  </text>
                </g>
              ))}
            </g>
          </svg>
        );
      }}
    </AnimatedDiagram>
  );
}
