import { DiagramFrame } from "../content/Layout";

/** The training loop: data → model → prediction → loss → update the weights, with a dot travelling around it. */
export function LearningLoopDiagram() {
  const box = "fill-current";
  return (
    <DiagramFrame caption="The model makes a prediction, the loss measures the error, and the weights are nudged to reduce it. Repeat thousands of times.">
      <svg viewBox="0 0 440 200" className="mx-auto h-auto w-full max-w-xl" role="img" aria-label="The learning loop: data goes into the model, the model makes a prediction, the loss measures how wrong it is, and gradient descent updates the model's weights.">
        <defs>
          <linearGradient id="ll-model" x1="0" x2="1">
            <stop offset="0" stopColor="#7c5cff" />
            <stop offset="1" stopColor="#22d3ee" />
          </linearGradient>
          <marker id="ll-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M0,0 L10,5 L0,10 z" fill="currentColor" opacity="0.6" />
          </marker>
        </defs>

        <g stroke="currentColor" strokeOpacity="0.5" strokeWidth="2" fill="none" markerEnd="url(#ll-arrow)">
          <path d="M106 53 H140" />
          <path d="M272 53 H304" />
          <path d="M370 84 V130" />
          <path d="M306 163 C 250 200, 210 175, 207 94" stroke="#fbbf24" strokeOpacity="0.9" />
        </g>

        <g fontSize="17" fontWeight="600" textAnchor="middle" fill="currentColor">
          <rect x="6" y="22" width="100" height="62" rx="12" className={box} fillOpacity="0.06" stroke="currentColor" strokeOpacity="0.25" />
          <text x="56" y="50">Data</text>
          <text x="56" y="72" fontSize="15" fontWeight="400" opacity="0.7">
            x, y
          </text>

          <rect x="142" y="14" width="130" height="78" rx="14" fill="url(#ll-model)" fillOpacity="0.3" stroke="#7c5cff" strokeWidth="2" />
          <text x="207" y="47" fontSize="18">
            Model
          </text>
          <text x="207" y="71" fontSize="15" fontWeight="400" opacity="0.8">
            weights w, b
          </text>

          <rect x="306" y="22" width="128" height="62" rx="12" className={box} fillOpacity="0.06" stroke="currentColor" strokeOpacity="0.25" />
          <text x="370" y="50">Prediction</text>
          <text x="370" y="72" fontSize="15" fontWeight="400" opacity="0.7">
            ŷ
          </text>

          <rect x="306" y="132" width="128" height="62" rx="12" fill="#f472b6" fillOpacity="0.15" stroke="#f472b6" />
          <text x="370" y="158">Loss</text>
          <text x="370" y="180" fontSize="15" fontWeight="400" opacity="0.75">
            how wrong is ŷ?
          </text>

          <text x="196" y="140" fontSize="16" textAnchor="end">
            update the weights
          </text>
          <text x="196" y="160" fontSize="15" fontWeight="400" textAnchor="end" opacity="0.75">
            by gradient descent
          </text>
        </g>

        <circle r="7" fill="#fbbf24">
          <animateMotion dur="4s" repeatCount="indefinite" path="M106 53 H142 M272 53 H306 M370 84 V132 M306 163 C 250 200, 210 175, 207 92" />
        </circle>
      </svg>
    </DiagramFrame>
  );
}
