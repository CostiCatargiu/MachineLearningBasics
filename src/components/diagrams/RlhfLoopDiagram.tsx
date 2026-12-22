import { DiagramFrame } from "../content/Layout";

const STEPS = [
  { x: 10, y: 40, color: "#7c5cff", title: "1. The model writes", lines: ["several answers", "to one prompt"] },
  { x: 230, y: 40, color: "#22d3ee", title: "2. People rank them", lines: ["best to worst, for", "example B, A, C"] },
  { x: 230, y: 190, color: "#f472b6", title: "3. A reward model", lines: ["learns to score", "like the people"] },
  { x: 10, y: 190, color: "#34d399", title: "4. The LLM is trained", lines: ["for a high reward,", "with a penalty"] },
];
const BW = 180;
const BH = 96;

/** The RLHF loop: answers, human rankings, a reward model, and reinforcement learning that stays close to the fine-tuned model. */
export function RlhfLoopDiagram() {
  return (
    <DiagramFrame caption="The four steps of RLHF. The penalty in step 4 keeps the LLM close to the fine-tuned model, so it cannot drift to strange text that fools the reward model. DPO skips step 3 and trains the LLM on the ranked pairs directly.">
      {/* Nested so the phone rule that gives static diagrams a minimum width does not apply: this one fits 390 px. */}
      <div>
        <div>
          <svg
            viewBox="0 0 420 330"
            className="mx-auto h-auto w-full max-w-lg"
            role="img"
            aria-label="A loop of four boxes. 1: the fine-tuned model writes several answers to one prompt. 2: people rank them from best to worst. 3: a reward model learns to give the preferred answers higher scores. 4: the LLM is trained with reinforcement learning to get high rewards, with a penalty for moving far from the fine-tuned model. Then the loop starts again."
          >
            <defs>
              <marker id="rlhf-arrow" viewBox="0 0 10 10" refX={9} refY={5} markerWidth={7} markerHeight={7} orient="auto-start-reverse">
                <path d="M0 0L10 5L0 10z" fill="currentColor" />
              </marker>
            </defs>
            <text x={210} y={22} textAnchor="middle" fontSize={16} fontWeight={700} fill="currentColor">
              Learning from human feedback
            </text>
            {STEPS.map((s) => (
              <g key={s.title}>
                <rect x={s.x} y={s.y} width={BW} height={BH} rx={10} fill={s.color} fillOpacity={0.16} stroke={s.color} strokeWidth={2} />
                <text x={s.x + BW / 2} y={s.y + 30} textAnchor="middle" fontSize={15} fontWeight={700} fill="currentColor">
                  {s.title}
                </text>
                {s.lines.map((l, i) => (
                  <text key={l} x={s.x + BW / 2} y={s.y + 56 + i * 20} textAnchor="middle" fontSize={14} fill="currentColor" opacity={0.85}>
                    {l}
                  </text>
                ))}
              </g>
            ))}
            <path d={`M${10 + BW + 4} 88 H226`} stroke="currentColor" strokeWidth={2} fill="none" markerEnd="url(#rlhf-arrow)" />
            <path d={`M320 ${40 + BH + 4} V186`} stroke="currentColor" strokeWidth={2} fill="none" markerEnd="url(#rlhf-arrow)" />
            <path d={`M226 238 H${10 + BW + 4}`} stroke="currentColor" strokeWidth={2} fill="none" markerEnd="url(#rlhf-arrow)" />
            <path d={`M100 186 V${40 + BH + 4}`} stroke="currentColor" strokeWidth={2} fill="none" strokeDasharray="6 4" markerEnd="url(#rlhf-arrow)" />
            <text x={108} y={168} fontSize={13} fill="currentColor" opacity={0.75}>
              repeat
            </text>
            <text x={210} y={312} textAnchor="middle" fontSize={14} fill="currentColor" opacity={0.85}>
              {"reward loss: −log σ(r(preferred) − r(other))"}
            </text>
          </svg>
        </div>
      </div>
    </DiagramFrame>
  );
}
