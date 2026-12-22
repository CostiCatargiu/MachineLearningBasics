// The drawn street scene of OpenVocabDetectDemo (640 x 360). Lines use currentColor so they follow the theme.

export function StreetScene() {
  return (
    <g>
      <rect x={0} y={0} width={640} height={210} fill="#22d3ee" fillOpacity={0.08} />
      <rect x={410} y={24} width={230} height={196} fill="currentColor" fillOpacity={0.07} stroke="currentColor" strokeOpacity={0.3} />
      {[0, 1, 2].map((r) =>
        [0, 1, 2].map((c) => (
          <rect
            key={`${r}-${c}`}
            x={442 + c * 66}
            y={68 + r * 50}
            width={48}
            height={36}
            fill={r === 0 && c === 0 ? "#fbbf24" : "currentColor"}
            fillOpacity={r === 0 && c === 0 ? 0.55 : 0.1}
            stroke="currentColor"
            strokeOpacity={0.35}
          />
        )),
      )}
      <rect x={0} y={210} width={640} height={150} fill="currentColor" fillOpacity={0.06} />
      <path d="M0 240 H640" stroke="currentColor" strokeOpacity={0.25} strokeWidth={2} />
      <path d="M20 348 H90 M150 348 H220 M280 348 H350 M410 348 H480 M540 348 H610" stroke="currentColor" strokeOpacity={0.35} strokeWidth={3} />

      {/* tree */}
      <rect x={52} y={140} width={12} height={96} fill="#a16207" fillOpacity={0.55} stroke="currentColor" strokeOpacity={0.5} />
      <circle cx={58} cy={92} r={48} fill="#34d399" fillOpacity={0.4} stroke="currentColor" strokeOpacity={0.5} strokeWidth={2} />

      {/* traffic light */}
      <rect x={301} y={134} width={5} height={196} fill="currentColor" fillOpacity={0.5} />
      <rect x={290} y={58} width={27} height={76} rx={4} fill="currentColor" fillOpacity={0.25} stroke="currentColor" strokeWidth={2} />
      <circle cx={303} cy={73} r={7} fill="#ef4444" fillOpacity={0.85} />
      <circle cx={303} cy={96} r={7} fill="currentColor" fillOpacity={0.25} />
      <circle cx={303} cy={119} r={7} fill="currentColor" fillOpacity={0.25} />

      {/* person with a backpack */}
      <circle cx={146} cy={146} r={14} fill="#fb923c" fillOpacity={0.35} stroke="currentColor" strokeWidth={2.5} />
      <path d="M134 166 H160 L164 250 H130 Z" fill="#60a5fa" fillOpacity={0.4} stroke="currentColor" strokeWidth={2.5} strokeLinejoin="round" />
      <path d="M137 250 L132 328 M157 250 L162 328 M134 172 L120 228 M160 172 L170 214" stroke="currentColor" strokeWidth={3} strokeLinecap="round" fill="none" />
      <rect x={160} y={184} width={34} height={56} rx={8} fill="#f472b6" fillOpacity={0.5} stroke="currentColor" strokeWidth={2} />
      <path d="M164 200 H190" stroke="currentColor" strokeWidth={1.5} />

      {/* dog */}
      <ellipse cx={258} cy={302} rx={32} ry={13} fill="#a16207" fillOpacity={0.4} stroke="currentColor" strokeWidth={2} />
      <circle cx={293} cy={290} r={10} fill="#a16207" fillOpacity={0.4} stroke="currentColor" strokeWidth={2} />
      <path d="M240 312 V330 M250 314 V330 M268 314 V330 M278 312 V330 M226 298 Q218 288 222 282 M296 282 L303 284" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" fill="none" />

      {/* car */}
      <path d="M340 316 V290 L356 284 L384 250 H470 L500 284 L526 290 V316 Z" fill="#7c5cff" fillOpacity={0.3} stroke="currentColor" strokeWidth={2.5} strokeLinejoin="round" />
      <path d="M392 258 H424 V284 H368 Z M432 258 H466 L488 284 H432 Z" fill="currentColor" fillOpacity={0.15} stroke="currentColor" strokeWidth={1.5} />
      <circle cx={382} cy={318} r={14} fill="currentColor" fillOpacity={0.8} />
      <circle cx={486} cy={318} r={14} fill="currentColor" fillOpacity={0.8} />

      {/* suitcase */}
      <rect x={556} y={262} width={46} height={62} rx={5} fill="#34d399" fillOpacity={0.4} stroke="currentColor" strokeWidth={2.5} />
      <path d="M572 262 V252 H586 V262 M570 272 V314 M588 272 V314" stroke="currentColor" strokeWidth={2} fill="none" />
      <circle cx={564} cy={328} r={4} fill="currentColor" />
      <circle cx={594} cy={328} r={4} fill="currentColor" />
    </g>
  );
}
