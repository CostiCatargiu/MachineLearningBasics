// Small procedural "photos" for the augmentation demo, 320 × 240 pixels.
// Fixed colors on purpose: they are image content, so they look the same in both themes.

export const IMG_W = 320;
export const IMG_H = 240;

export type Box = { x1: number; y1: number; x2: number; y2: number };
export type SceneId = "street" | "digit" | "sign";

export const SCENES: { id: SceneId; label: string; cls: string; box: Box }[] = [
  { id: "street", label: "Street (detection)", cls: "car", box: { x1: 52, y1: 136, x2: 186, y2: 204 } },
  { id: "digit", label: "Digit 6 (classification)", cls: "6", box: { x1: 98, y1: 42, x2: 216, y2: 206 } },
  { id: "sign", label: "Sign with text (OCR)", cls: "STOP", box: { x1: 176, y1: 46, x2: 284, y2: 154 } },
];

function Street({ idp }: { idp: string }) {
  return (
    <g>
      <defs>
        <linearGradient id={`${idp}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#60a5fa" />
          <stop offset="1" stopColor="#dbeafe" />
        </linearGradient>
      </defs>
      <rect x={0} y={0} width={IMG_W} height={130} fill={`url(#${idp}-sky)`} />
      <circle cx={268} cy={42} r={20} fill="#fde047" />
      <rect x={0} y={78} width={46} height={58} fill="#94a3b8" />
      <rect x={50} y={96} width={34} height={40} fill="#cbd5e1" />
      {[0, 1, 2].map((r) => [0, 1].map((c) => <rect key={`${r}-${c}`} x={8 + c * 20} y={86 + r * 16} width={10} height={9} fill="#e2e8f0" />))}
      <rect x={232} y={92} width={10} height={44} fill="#78350f" />
      <circle cx={237} cy={84} r={26} fill="#16a34a" />
      <circle cx={222} cy={98} r={16} fill="#15803d" />
      <rect x={0} y={130} width={IMG_W} height={110} fill="#6b7280" />
      <rect x={0} y={130} width={IMG_W} height={6} fill="#9ca3af" />
      {[10, 80, 150, 220, 290].map((x) => (
        <rect key={x} x={x} y={218} width={36} height={6} fill="#f8fafc" />
      ))}
      {/* the car, facing right */}
      <polygon points="80,168 100,140 150,140 170,168" fill="#dc2626" />
      <polygon points="92,166 106,146 128,146 128,166" fill="#bfdbfe" />
      <polygon points="134,166 134,146 146,146 160,166" fill="#bfdbfe" />
      <rect x={52} y={164} width={134} height={26} rx={8} fill="#dc2626" />
      <rect x={176} y={170} width={8} height={7} fill="#fde047" />
      <rect x={54} y={170} width={6} height={7} fill="#7f1d1d" />
      {[82, 156].map((x) => (
        <g key={x}>
          <circle cx={x} cy={190} r={14} fill="#111827" />
          <circle cx={x} cy={190} r={6} fill="#9ca3af" />
        </g>
      ))}
    </g>
  );
}

function Digit() {
  return (
    <g>
      <rect x={0} y={0} width={IMG_W} height={IMG_H} fill="#f1f5f9" />
      {Array.from({ length: 11 }, (_, i) => (
        <line key={i} x1={0} x2={IMG_W} y1={14 + i * 22} y2={14 + i * 22} stroke="#bfdbfe" strokeWidth={1} />
      ))}
      <line x1={36} x2={36} y1={0} y2={IMG_H} stroke="#fca5a5" strokeWidth={1.5} />
      <g fill="none" stroke="#1e293b" strokeWidth={16} strokeLinecap="round">
        <path d="M 196 60 C 160 44 118 66 114 132 C 112 160 120 186 152 192" />
        <circle cx={158} cy={154} r={40} />
      </g>
    </g>
  );
}

function Sign() {
  const r = 54;
  const cx = 230;
  const cy = 100;
  const pts = Array.from({ length: 8 }, (_, i) => {
    const a = ((i + 0.5) * Math.PI) / 4;
    return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
  }).join(" ");
  return (
    <g>
      <rect x={0} y={0} width={IMG_W} height={IMG_H} fill="#bae6fd" />
      <ellipse cx={70} cy={50} rx={40} ry={14} fill="#f8fafc" />
      <ellipse cx={100} cy={40} rx={26} ry={12} fill="#f8fafc" />
      <rect x={0} y={190} width={IMG_W} height={50} fill="#65a30d" />
      <rect x={225} y={150} width={10} height={70} fill="#64748b" />
      <polygon points={pts} fill="#dc2626" stroke="#f8fafc" strokeWidth={4} />
      <text x={cx} y={cy + 11} textAnchor="middle" fontSize={31} fontWeight={800} fill="#f8fafc" fontFamily="Arial, Helvetica, sans-serif">
        STOP
      </text>
      <rect x={30} y={150} width={60} height={50} fill="#a16207" />
      <polygon points="24,152 60,120 96,152" fill="#7c2d12" />
    </g>
  );
}

/** idp: a prefix for SVG ids, unique per drawing. */
export function SceneImage({ id, idp }: { id: SceneId; idp: string }) {
  if (id === "street") return <Street idp={idp} />;
  if (id === "digit") return <Digit />;
  return <Sign />;
}
