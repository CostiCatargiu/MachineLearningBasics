import { DiagramFrame } from "../content/Layout";

// One instruction-tuning example as a row of tokens: the prompt part gives no loss, the answer part does.
const VIOLET = "#7c5cff";
const AMBER = "#fbbf24";
const GREEN = "#34d399";

type Tok = { t: string; answer: boolean; special?: boolean };
const PROMPT: Tok[] = ["<user>", "Name", "a", "primary", "colour", ".", "<assistant>"].map((t) => ({ t, answer: false, special: t.startsWith("<") }));
const ANSWER: Tok[] = ["Red", "is", "a", "primary", "colour", ".", "<end>"].map((t) => ({ t, answer: true, special: t.startsWith("<") }));
const TOKS = [...PROMPT, ...ANSWER];

const CHAR = 7.6;
const PAD = 12;
const GAP = 5;
const w = (t: string) => Math.max(30, t.length * CHAR + PAD);
const XS = TOKS.reduce<number[]>((xs, t, i) => [...xs, i === 0 ? 16 : xs[i - 1] + w(TOKS[i - 1].t) + GAP], []);
const END = XS[TOKS.length - 1] + w(TOKS[TOKS.length - 1].t);
const Y = 50;

/** An instruction-tuning example: special tokens mark the speakers, and only the answer tokens add to the loss. */
export function SftExampleDiagram() {
  const firstAnswer = PROMPT.length;
  const ax = XS[firstAnswer];
  const px = XS[0];
  return (
    <DiagramFrame
      caption={
        <>
          One training example, cut into tokens (shown as words for reading). Special tokens such as &lt;user&gt; and &lt;assistant&gt; mark who speaks. Every position predicts the token after it, as in pretraining,
          but only the {ANSWER.length} predictions of the answer, from the token &lt;assistant&gt; on, count in the loss.
        </>
      }
    >
      <svg
        viewBox={`0 0 ${Math.ceil(END + 16)} 170`}
        className="h-auto w-full"
        role="img"
        aria-label={`An instruction-tuning example as tokens: ${TOKS.map((t) => t.t).join(" ")}. The prompt tokens are grey and add nothing to the loss. The ${ANSWER.length} answer tokens are green; the model's prediction of each of them adds minus the log of its probability to the loss, and the loss is their average.`}
      >
        <g fill="currentColor">
          <text x={px} y={Y - 30} fontSize={14} fontWeight={700}>
            Prompt: no loss
          </text>
          <line x1={px} x2={ax - GAP - 2} y1={Y - 22} y2={Y - 22} stroke={AMBER} strokeWidth={2} />
          <text x={ax} y={Y - 30} fontSize={14} fontWeight={700}>
            Answer: these targets count in the loss
          </text>
          <line x1={ax} x2={END} y1={Y - 22} y2={Y - 22} stroke={GREEN} strokeWidth={2} />
          {TOKS.map((tk, i) => {
            const color = tk.special ? VIOLET : tk.answer ? GREEN : AMBER;
            return (
              <g key={i}>
                <rect x={+XS[i].toFixed(2)} y={Y} width={+w(tk.t).toFixed(2)} height={32} rx={6} fill={color} fillOpacity={tk.answer ? 0.28 : 0.12} stroke={color} strokeOpacity={tk.answer ? 1 : 0.6} />
                <text x={+(XS[i] + w(tk.t) / 2).toFixed(2)} y={Y + 21} textAnchor="middle" fontSize={13} fontWeight={tk.special ? 700 : 500} opacity={tk.answer ? 1 : 0.75}>
                  {tk.t}
                </text>
              </g>
            );
          })}
          {ANSWER.map((tk, i) => {
            const j = firstAnswer + i;
            const from = XS[j - 1] + w(TOKS[j - 1].t) / 2;
            const to = XS[j] + w(tk.t) / 2;
            return (
              <path
                key={i}
                d={`M ${from.toFixed(2)} ${Y + 36} Q ${((from + to) / 2).toFixed(2)} ${Y + 62} ${to.toFixed(2)} ${Y + 36}`}
                fill="none"
                stroke={GREEN}
                strokeWidth={1.6}
                markerEnd="url(#sft-arrow)"
              />
            );
          })}
          <defs>
            <marker id="sft-arrow" viewBox="0 0 8 8" refX={7} refY={4} markerWidth={7} markerHeight={7} orient="auto">
              <path d="M0 0 L8 4 L0 8 z" fill={GREEN} />
            </marker>
          </defs>
          <text x={px} y={Y + 92} fontSize={13}>
            Each green arrow is one prediction: the tokens so far predict the next answer token, which adds −log p to the loss.
          </text>
          <text x={px} y={Y + 112} fontSize={13} opacity={0.8}>
            Loss = the average of these {ANSWER.length} terms. The prompt tokens are read, but never predicted.
          </text>
        </g>
      </svg>
    </DiagramFrame>
  );
}
