import type { Box } from "./geometry";

// A small synthetic street scene, 400 × 230 "pixels". Shapes only, so it looks the same in both themes.
export const SCENE_W = 400;
export const SCENE_H = 230;
const HORIZON = 92;

export type SceneObject = { kind: "car" | "person"; box: Box; color: string };

function Car({ box, color }: { box: Box; color: string }) {
  const { x1, y1, x2, y2 } = box;
  const w = x2 - x1;
  const h = y2 - y1;
  const r = h * 0.17;
  return (
    <g>
      <polygon
        points={`${x1 + 0.18 * w},${y1 + 0.42 * h} ${x1 + 0.3 * w},${y1 + 0.02 * h} ${x1 + 0.72 * w},${y1 + 0.02 * h} ${x1 + 0.86 * w},${y1 + 0.42 * h}`}
        fill={color}
      />
      <polygon
        points={`${x1 + 0.27 * w},${y1 + 0.4 * h} ${x1 + 0.35 * w},${y1 + 0.12 * h} ${x1 + 0.68 * w},${y1 + 0.12 * h} ${x1 + 0.77 * w},${y1 + 0.4 * h}`}
        fill="white"
        fillOpacity={0.45}
      />
      <rect x={x1} y={y1 + 0.38 * h} width={w} height={0.46 * h} rx={Math.min(8, h * 0.12)} fill={color} />
      <rect x={x2 - 0.07 * w} y={y1 + 0.5 * h} width={0.05 * w} height={0.08 * h} fill="#fbbf24" />
      {[0.22, 0.78].map((f) => (
        <circle key={f} cx={x1 + f * w} cy={y2 - r} r={r} fill="#1e293b" stroke="#94a3b8" strokeWidth={1.5} />
      ))}
    </g>
  );
}

function Person({ box, color }: { box: Box; color: string }) {
  const { x1, y1, x2, y2 } = box;
  const w = x2 - x1;
  const h = y2 - y1;
  const cx = x1 + w / 2;
  const sw = Math.max(2.5, w * 0.16);
  return (
    <g stroke={color} strokeWidth={sw} strokeLinecap="round" fill="none">
      <circle cx={cx} cy={y1 + 0.1 * h} r={0.09 * h} fill={color} stroke="none" />
      <line x1={cx} y1={y1 + 0.22 * h} x2={cx} y2={y1 + 0.58 * h} />
      <line x1={cx} y1={y1 + 0.28 * h} x2={x1 + 0.08 * w} y2={y1 + 0.52 * h} />
      <line x1={cx} y1={y1 + 0.28 * h} x2={x2 - 0.08 * w} y2={y1 + 0.5 * h} />
      <line x1={cx} y1={y1 + 0.58 * h} x2={x1 + 0.15 * w} y2={y2 - sw / 2} />
      <line x1={cx} y1={y1 + 0.58 * h} x2={x2 - 0.15 * w} y2={y2 - sw / 2} />
    </g>
  );
}

/** Draws the background and the objects. Put it inside an <svg viewBox="0 0 400 230" className="text-foreground">. */
export function Scene({ objects, opacity = 1 }: { objects: SceneObject[]; opacity?: number }) {
  return (
    <g opacity={opacity}>
      {[
        [20, 40, 50],
        [80, 58, 32],
        [128, 30, 62],
        [300, 48, 44],
        [352, 26, 66],
      ].map(([x, w, h]) => (
        <rect key={x} x={x} y={HORIZON - h} width={w} height={h} fill="currentColor" fillOpacity={0.07} />
      ))}
      <rect x={0} y={HORIZON} width={SCENE_W} height={SCENE_H - HORIZON} fill="currentColor" fillOpacity={0.06} />
      <line x1={0} x2={SCENE_W} y1={HORIZON} y2={HORIZON} stroke="currentColor" strokeOpacity={0.2} />
      <line
        x1={0}
        x2={SCENE_W}
        y1={SCENE_H - 14}
        y2={SCENE_H - 14}
        stroke="currentColor"
        strokeOpacity={0.25}
        strokeWidth={3}
        strokeDasharray="22 16"
      />
      {objects.map((o, i) =>
        o.kind === "car" ? <Car key={i} box={o.box} color={o.color} /> : <Person key={i} box={o.box} color={o.color} />,
      )}
    </g>
  );
}
