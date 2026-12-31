import { DiagramFrame } from "../content/Layout";

const VIOLET = "#7c5cff";
const PINK = "#f472b6";
const AMBER = "#fbbf24";

const PANEL_W = 270;
const PANEL_H = 180;
const PANEL_GAP = 30;
const TOP = 52;

type Mode = "classify" | "localize" | "detect" | "segment";

const panels: { mode: Mode; title: string; caption: [string, string] }[] = [
  { mode: "classify", title: "Classification", caption: ["What is in the image?", "One label for the whole image."] },
  { mode: "localize", title: "Localization", caption: ["What and where?", "One box for the main object."] },
  { mode: "detect", title: "Object detection", caption: ["Every object: a box,", "a class and a score."] },
  { mode: "segment", title: "Segmentation", caption: ["Every pixel: a mask", "for each object."] },
];

// The same small street scene in every panel: a car and a person on the ground.
function Scene({ mode }: { mode: Mode }) {
  const seg = mode === "segment";
  const carFill = seg ? VIOLET : "currentColor";
  const personFill = seg ? PINK : "currentColor";
  const fillOpacity = seg ? 0.55 : 0.14;
  const stroke = (c: string) => (seg ? c : "currentColor");
  return (
    <g strokeWidth={1.5}>
      <circle cx={246} cy={28} r={12} fill={AMBER} fillOpacity={seg ? 0.08 : 0.25} stroke={AMBER} strokeOpacity={seg ? 0.3 : 0.8} />
      <line x1={0} x2={PANEL_W} y1={153} y2={153} stroke="currentColor" strokeOpacity={0.35} />
      <g fill={carFill} fillOpacity={fillOpacity} stroke={stroke(VIOLET)} strokeOpacity={seg ? 1 : 0.75} strokeLinejoin="round">
        <path d="M68 110 L88 86 L138 86 L156 110 Z" />
        <rect x={40} y={108} width={130} height={32} rx={8} />
        <circle cx={76} cy={140} r={13} />
        <circle cx={136} cy={140} r={13} />
      </g>
      <g fill={personFill} fillOpacity={fillOpacity} stroke={stroke(PINK)} strokeOpacity={seg ? 1 : 0.75} strokeLinejoin="round">
        <circle cx={209} cy={82} r={9} />
        <rect x={201} y={94} width={16} height={32} rx={5} />
        <rect x={202} y={124} width={6} height={29} rx={3} />
        <rect x={210} y={124} width={6} height={29} rx={3} />
      </g>
    </g>
  );
}

function Box({ x, y, w, h, color, label, right }: { x: number; y: number; w: number; h: number; color: string; label: string; right?: boolean }) {
  const tagW = label.length * 7.4 + 12;
  const tagX = right ? x + w + 1.25 - tagW : x - 1.25;
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={2} fill="none" stroke={color} strokeWidth={2.5} />
      <rect x={tagX} y={y - 20} width={tagW} height={20} rx={3} fill={color} fillOpacity={0.3} stroke={color} strokeWidth={1.25} />
      <text x={tagX + 6} y={y - 5.5} fill="currentColor" fontSize={13} fontWeight={600}>
        {label}
      </text>
    </g>
  );
}

export function DetectionTasksDiagram() {
  return (
    <DiagramFrame caption="One scene, four tasks. Each step to the right says more about where the objects are.">
      <svg
        viewBox="0 0 1200 292"
        className="h-auto w-full max-sm:min-w-[760px]!"
        role="img"
        aria-label="The same street scene with a car and a person, four ways. Classification gives one label, car. Localization draws one box around the car. Object detection draws a box with a class and a score for each object: car 0.94 and person 0.88. Segmentation colours the pixels of the car and of the person as separate masks."
        fontSize={14}
      >
        {panels.map((p, i) => {
          const x = 15 + i * (PANEL_W + PANEL_GAP);
          return (
            <g key={p.mode} transform={`translate(${x} 0)`}>
              <text x={PANEL_W / 2} y={24} textAnchor="middle" fill="currentColor" fontSize={16} fontWeight={600}>
                {p.title}
              </text>
              <g transform={`translate(0 ${TOP})`}>
                <rect width={PANEL_W} height={PANEL_H} rx={10} fill="currentColor" fillOpacity={0.03} stroke="currentColor" strokeOpacity={0.3} />
                <Scene mode={p.mode} />
                {p.mode === "classify" && (
                  <g>
                    <rect x={10} y={10} width={58} height={26} rx={13} fill={VIOLET} fillOpacity={0.3} stroke={VIOLET} strokeWidth={1.25} />
                    <text x={39} y={28} textAnchor="middle" fill="currentColor" fontSize={14} fontWeight={600}>
                      {'"car"'}
                    </text>
                  </g>
                )}
                {p.mode === "localize" && <Box x={34} y={78} w={142} h={81} color={VIOLET} label="car" />}
                {p.mode === "detect" && (
                  <g>
                    <Box x={34} y={78} w={142} h={81} color={VIOLET} label="car 0.94" />
                    <Box x={194} y={67} w={30} h={92} color={PINK} label="person 0.88" right />
                  </g>
                )}
                {p.mode === "segment" && (
                  <g fontSize={13} fontWeight={600} fill="currentColor">
                    <text x={70} y={74}>car</text>
                    <text x={184} y={64}>person</text>
                  </g>
                )}
              </g>
              <g textAnchor="middle" fill="currentColor" fontSize={13}>
                <text x={PANEL_W / 2} y={TOP + PANEL_H + 28} fillOpacity={0.85}>
                  {p.caption[0]}
                </text>
                <text x={PANEL_W / 2} y={TOP + PANEL_H + 47} fillOpacity={0.6}>
                  {p.caption[1]}
                </text>
              </g>
            </g>
          );
        })}
      </svg>
    </DiagramFrame>
  );
}
