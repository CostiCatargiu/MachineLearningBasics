import { AMBER, BoxR, CYAN, Car, GREEN, PINK, Person, T, VIOLET } from "../proc/kit";
import type { TabId } from "../missions";

const GRID = [
  [20, 20, 80, 90, 90],
  [20, 30, 85, 95, 90],
  [15, 25, 80, 190, 95],
  [20, 20, 75, 90, 85],
];
const CODE = [
  [0, 30, VIOLET], [34, 40, CYAN],
  [0, 62, CYAN], [66, 22, AMBER],
  [14, 48, GREEN], [66, 34, CYAN],
  [14, 76, AMBER],
] as const;
const ROWS = [0, 0, 1, 1, 2, 2, 3];
// a fixed scatter of specks for the noisy half of the photo
const SPECKS = Array.from({ length: 46 }, (_, i) => [14 + ((i * 37) % 104), 14 + ((i * 53) % 92), i % 2] as const);

function Scene({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <rect x="10" y="10" width="112" height="100" rx="8" fill={CYAN} fillOpacity="0.14" />
      <circle cx="94" cy="34" r="11" fill={AMBER} fillOpacity="0.8" />
      <path d="M10 92 L44 48 L68 78 L86 58 L122 96 V102 a8 8 0 0 1 -8 8 H18 a8 8 0 0 1 -8 -8 Z" fill={VIOLET} fillOpacity="0.45" />
    </g>
  );
}

/** A small picture of what a lab does, for its card on the start page. */
export function LabArt({ id }: { id: TabId }) {
  return (
    <svg viewBox="0 0 260 120" aria-hidden className="block h-auto w-full">
      {id === "teach" && (
        <>
          <rect x="12" y="12" width="96" height="96" rx="10" fill={VIOLET} fillOpacity="0.14" stroke={VIOLET} strokeWidth="2.5" />
          <path d="M36 44 h40 v30 a12 12 0 0 1 -12 12 h-16 a12 12 0 0 1 -12 -12 z" fill={AMBER} fillOpacity="0.7" />
          <path d="M76 52 h8 a9 9 0 0 1 0 18 h-8" fill="none" stroke={AMBER} strokeWidth="5" />
          <circle cx="96" cy="24" r="5" fill="#ef4444" />
          {([["cup", 96, VIOLET], ["keys", 22, CYAN], ["nothing", 10, PINK]] as const).map(([t, w, c], i) => (
            <g key={t}>
              <T x={126} y={28 + i * 34} size={13}>
                {t}
              </T>
              <rect x="126" y={34 + i * 34} width="118" height="9" rx="4.5" fill="currentColor" fillOpacity="0.1" />
              <rect x="126" y={34 + i * 34} width={w} height="9" rx="4.5" fill={c} />
            </g>
          ))}
        </>
      )}
      {id === "fix" && (
        <>
          <path d="M22 10 V104 H168" fill="none" stroke="currentColor" strokeWidth="2" opacity="0.4" />
          <path d="M26 18 C40 70 60 92 164 98" fill="none" stroke={CYAN} strokeWidth="4" />
          <path d="M26 18 C44 58 64 66 96 58 S140 34 164 26" fill="none" stroke={PINK} strokeWidth="4" />
          <circle cx="204" cy="50" r="26" fill={AMBER} fillOpacity="0.18" stroke={AMBER} strokeWidth="5" />
          <path d="M223 69 l19 20" stroke={AMBER} strokeWidth="9" strokeLinecap="round" />
          <T x={204} y={60} size={30} b a="middle">
            ?
          </T>
        </>
      )}
      {id === "ops" && (
        <>
          {GRID.map((r, i) =>
            r.map((v, j) => (
              <g key={`${i}${j}`}>
                <rect x={12 + j * 27} y={7 + i * 27} width="25" height="25" rx="4" fill={VIOLET} fillOpacity={0.08 + v / 300} />
                <T x={24.5 + j * 27} y={24 + i * 27} size={11} a="middle">
                  {v}
                </T>
              </g>
            )),
          )}
          <rect x="64" y="33" width="81" height="81" rx="6" fill={AMBER} fillOpacity="0.14" stroke={AMBER} strokeWidth="3" />
          <path d="M152 74 h22 m-7 -6 l7 6 l-7 6" fill="none" stroke="currentColor" strokeWidth="2.5" opacity="0.6" />
          <rect x="184" y="50" width="52" height="48" rx="8" fill={AMBER} fillOpacity="0.25" stroke={AMBER} strokeWidth="2.5" />
          <T x={210} y={81} size={20} b a="middle">
            98
          </T>
        </>
      )}
      {id === "images" && (
        <>
          <Scene x={0} />
          {SPECKS.map(([x, y, w], i) => (
            <rect key={i} x={x} y={y} width="3.4" height="3.4" fill={w ? "#ffffff" : "#0b1020"} />
          ))}
          <path d="M127 60 h12 m-5 -5 l5 5 l-5 5" fill="none" stroke="currentColor" strokeWidth="2.5" opacity="0.6" />
          <Scene x={134} />
        </>
      )}
      {id === "detection" && (
        <>
          <Car b={[62, 38, 172, 96]} o={0.45} />
          <BoxR b={[56, 30, 178, 102]} color={GREEN} />
          <BoxR b={[86, 16, 206, 88]} color={PINK} dash />
          <rect x="86" y="30" width="92" height="58" fill={AMBER} fillOpacity="0.35" />
          <T x={132} y={65} size={17} b a="middle">
            IoU 0.44
          </T>
        </>
      )}
      {id === "live" && (
        <>
          <rect x="14" y="8" width="232" height="104" rx="10" fill="currentColor" fillOpacity="0.06" stroke="currentColor" strokeOpacity="0.25" />
          <Car b={[112, 48, 222, 100]} o={0.45} />
          <Person b={[46, 28, 82, 104]} o={0.45} />
          <BoxR b={[106, 36, 230, 104]} color={CYAN} label="car 0.91" fill={0.05} />
          <BoxR b={[28, 14, 98, 106]} color={PINK} label="person" fill={0.05} />
          <circle cx="234" cy="20" r="4.5" fill="#ef4444" />
        </>
      )}
      {id === "python" && (
        <>
          <rect x="12" y="8" width="118" height="104" rx="8" fill="#1e2230" />
          {CODE.map(([x, w, c], i) => (
            <rect key={i} x={22 + x} y={24 + ROWS[i] * 20} width={w} height="7" rx="3.5" fill={c} fillOpacity="0.85" />
          ))}
          <path d="M160 14 V104 H248" fill="none" stroke="currentColor" strokeWidth="2" opacity="0.4" />
          <path d="M164 24 C176 78 194 94 246 97" fill="none" stroke={PINK} strokeWidth="3.5" />
          <path d="M138 54 l12 8 l-12 8 z" fill={GREEN} />
        </>
      )}
      {id === "gallery" && (
        <>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <rect key={i} x={14 + (i % 3) * 80} y={8 + Math.floor(i / 3) * 54} width="72" height="48" rx="7" fill={[VIOLET, CYAN, AMBER, PINK, GREEN, VIOLET][i]} fillOpacity="0.14" stroke={[VIOLET, CYAN, AMBER, PINK, GREEN, VIOLET][i]} strokeOpacity="0.6" />
          ))}
          <path d="M22 18 C36 58 58 58 78 18" fill="none" stroke={VIOLET} strokeWidth="3" />
          {[[108, 24], [116, 40], [124, 28], [142, 44], [150, 32], [138, 22]].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="4" fill={i < 3 ? CYAN : PINK} />
          ))}
          <path d="M184 46 H196 V34 H208 V26 H220 V18 H232" fill="none" stroke={AMBER} strokeWidth="3" />
          {[0, 1, 2].map((i) => [0, 1, 2, 3].map((j) => <circle key={`${i}${j}`} cx={28 + i * 22} cy={71 + j * 10} r="3.2" fill={PINK} fillOpacity={0.4 + ((i + j) % 3) * 0.25} />))}
          <path d="M104 102 V88 M118 102 V74 M132 102 V82 M146 102 V68" stroke={GREEN} strokeWidth="7" />
          <path d="M184 86 h12 m8 0 h12 m8 0 h8" stroke={VIOLET} strokeWidth="12" strokeOpacity="0.8" />
        </>
      )}
    </svg>
  );
}
