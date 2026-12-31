"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useMotionChanges, useMotionPaused } from "@/lib/motion";

type Scene = { name: string; title: string; text: string; steps: number; ms: number; hold: number };

// Each scene lasts steps * ms + hold, about 3.5 seconds.
const scenes: Scene[] = [
  { name: "Neuron", title: "A neuron learns a line", text: "Each training step nudges the weights until the line splits the two classes.", steps: 6, ms: 480, hold: 620 },
  { name: "Convolution", title: "A kernel scans an image", text: "A 3×3 filter slides over the pixels and fills a feature map that lights up at edges.", steps: 16, ms: 180, hold: 620 },
  { name: "Detection", title: "A detector finds objects", text: "It proposes boxes with scores, then non-maximum suppression removes the duplicates.", steps: 7, ms: 430, hold: 490 },
  { name: "LLM", title: "A language model writes", text: "It gives every possible next token a probability, picks one, and repeats.", steps: 6, ms: 480, hold: 620 },
];

const PURPLE = "#7c5cff";
const CYAN = "#22d3ee";
const RED = "#f87171";
const GREEN = "#34d399";

function Chip({ x, y, text, color = "currentColor", anchor = "start" }: { x: number; y: number; text: string; color?: string; anchor?: "start" | "end" }) {
  const w = text.length * 6.6 + 18;
  const left = anchor === "end" ? x - w : x;
  return (
    <g>
      <rect x={left} y={y} width={w} height={22} rx={11} fill="var(--panel)" stroke="var(--border)" />
      <text x={left + w / 2} y={y + 15} fontSize={11.5} fontWeight={600} textAnchor="middle" fill={color}>
        {text}
      </text>
    </g>
  );
}

/* Scene 1: a line rotates until it separates two classes of dots. */
const center = { x: 240, y: 160 };
const cyanDots = [[90, 70], [140, 52], [70, 130], [130, 110], [190, 72], [110, 172], [170, 132], [232, 44], [60, 205]];
const purpleDots = [[300, 250], [360, 205], [410, 240], [330, 185], [282, 214], [400, 152], [420, 92], [250, 262], [352, 124]];
const angles = [38, 22, 6, -12, -26, -35];
const side = ([x, y]: number[], deg: number) => {
  const a = (deg * Math.PI) / 180;
  return -Math.sin(a) * (x - center.x) + Math.cos(a) * (y - center.y);
};

function NeuronScene({ step }: { step: number }) {
  const a = angles[step];
  const wrongCyan = cyanDots.map((p) => side(p, a) > 0);
  const wrongPurple = purpleDots.map((p) => side(p, a) < 0);
  const errors = [...wrongCyan, ...wrongPurple].filter(Boolean).length;
  const dot = (p: number[], color: string, wrong: boolean, key: string) => (
    <g key={key}>
      <circle cx={p[0]} cy={p[1]} r={11} fill="none" stroke={RED} strokeWidth={2} opacity={wrong ? 1 : 0} />
      <circle cx={p[0]} cy={p[1]} r={6.5} fill={color} stroke="var(--panel)" strokeWidth={1.5} />
    </g>
  );
  return (
    <g>
      <defs>
        <clipPath id="home-plot">
          <rect x={20} y={20} width={440} height={262} rx={14} />
        </clipPath>
      </defs>
      <rect x={20} y={20} width={440} height={262} rx={14} fill="currentColor" opacity={0.03} />
      <g clipPath="url(#home-plot)">
        <g style={{ transform: `translate(${center.x}px, ${center.y}px) rotate(${a}deg)`, transformOrigin: "0 0", transformBox: "view-box" }}>
          <rect x={-700} y={-700} width={1400} height={700} fill={CYAN} opacity={0.1} />
          <rect x={-700} y={0} width={1400} height={700} fill={PURPLE} opacity={0.12} />
          <line x1={-700} x2={700} y1={0} y2={0} stroke="currentColor" strokeWidth={2.5} />
        </g>
      </g>
      {cyanDots.map((p, i) => dot(p, CYAN, wrongCyan[i], `c${i}`))}
      {purpleDots.map((p, i) => dot(p, PURPLE, wrongPurple[i], `p${i}`))}
      <Chip x={30} y={30} text={`training step ${step + 1}`} />
      <Chip x={450} y={30} anchor="end" text={errors ? `${errors} mistakes` : "no mistakes"} color={errors ? RED : GREEN} />
    </g>
  );
}

/* Scene 2: a vertical-edge kernel slides over a 6×6 image. */
const image = [
  [0, 0, 0, 1, 1, 1],
  [0, 0, 1, 1, 1, 1],
  [0, 1, 1, 1, 1, 0],
  [1, 1, 1, 1, 0, 0],
  [1, 1, 1, 0, 0, 0],
  [1, 1, 0, 0, 0, 0],
];
const kernel = [
  [-1, 0, 1],
  [-1, 0, 1],
  [-1, 0, 1],
];
const featureMap = (() => {
  const out = [0, 1, 2, 3].map((r) =>
    [0, 1, 2, 3].map((c) => Math.abs(kernel.reduce((s, row, i) => s + row.reduce((t, k, j) => t + k * image[r + i][c + j], 0), 0))),
  );
  const max = Math.max(...out.flat()) || 1;
  return out.map((row) => row.map((v) => v / max));
})();

function KernelScene({ step }: { step: number }) {
  const r = Math.floor(step / 4);
  const c = step % 4;
  const cell = 27;
  const img = { x: 26, y: 78 };
  const ker = { x: 214, y: 132, cell: 18 };
  const out = { x: 338, y: 105 };
  return (
    <g>
      <text x={img.x} y={img.y - 14} fontSize={12} fontWeight={600} opacity={0.7} fill="currentColor">
        Image
      </text>
      {image.map((row, i) =>
        row.map((v, j) => (
          <rect key={`${i}-${j}`} x={img.x + j * cell} y={img.y + i * cell} width={cell - 2} height={cell - 2} rx={3} fill="currentColor" opacity={0.08 + v * 0.6} />
        )),
      )}
      <rect
        x={img.x - 2}
        y={img.y - 2}
        width={cell * 3 + 2}
        height={cell * 3 + 2}
        rx={5}
        fill={CYAN}
        fillOpacity={0.12}
        stroke={CYAN}
        strokeWidth={2.5}
        style={{ transform: `translate(${c * cell}px, ${r * cell}px)`, transition: "transform 160ms ease" }}
      />

      <text x={ker.x + 27} y={ker.y - 14} fontSize={12} fontWeight={600} opacity={0.7} textAnchor="middle" fill="currentColor">
        Kernel
      </text>
      {kernel.map((row, i) =>
        row.map((k, j) => (
          <g key={`${i}-${j}`}>
            <rect x={ker.x + j * ker.cell} y={ker.y + i * ker.cell} width={ker.cell - 2} height={ker.cell - 2} rx={3} fill={CYAN} opacity={k === 0 ? 0.12 : 0.3} />
            <text x={ker.x + j * ker.cell + 8} y={ker.y + i * ker.cell + 12} fontSize={9.5} textAnchor="middle" fill="currentColor">
              {k}
            </text>
          </g>
        )),
      )}
      <text x={196} y={ker.y + 31} fontSize={18} textAnchor="middle" fill="currentColor" opacity={0.5}>
        ×
      </text>
      <text x={300} y={ker.y + 31} fontSize={18} textAnchor="middle" fill="currentColor" opacity={0.5}>
        =
      </text>

      <text x={out.x} y={out.y - 14} fontSize={12} fontWeight={600} opacity={0.7} fill="currentColor">
        Feature map
      </text>
      {featureMap.map((row, i) =>
        row.map((v, j) => (
          <g key={`${i}-${j}`}>
            <rect x={out.x + j * cell} y={out.y + i * cell} width={cell - 2} height={cell - 2} rx={3} fill="currentColor" opacity={0.06} />
            <rect
              x={out.x + j * cell}
              y={out.y + i * cell}
              width={cell - 2}
              height={cell - 2}
              rx={3}
              fill="#fbbf24"
              opacity={i * 4 + j <= step ? 0.15 + v * 0.85 : 0}
            />
          </g>
        )),
      )}
      <rect
        x={out.x - 2}
        y={out.y - 2}
        width={cell + 2}
        height={cell + 2}
        rx={5}
        fill="none"
        stroke={CYAN}
        strokeWidth={2.5}
        style={{ transform: `translate(${c * cell}px, ${r * cell}px)`, transition: "transform 160ms ease" }}
      />
      <text x={240} y={268} fontSize={11.5} textAnchor="middle" fill="currentColor" opacity={0.6}>
        Bright cells in the feature map mark the edges of the shape.
      </text>
    </g>
  );
}

/* Scene 3: candidate boxes, non-maximum suppression, final detections. */
type Box = { x: number; y: number; w: number; h: number; score: number; label: string; color: string; keep: boolean; from: number };
const boxes: Box[] = [
  { x: 28, y: 118, w: 224, h: 122, score: 0.62, label: "car", color: CYAN, keep: false, from: 1 },
  { x: 70, y: 160, w: 150, h: 70, score: 0.81, label: "car", color: CYAN, keep: false, from: 1 },
  { x: 48, y: 140, w: 186, h: 94, score: 0.94, label: "car", color: CYAN, keep: true, from: 1 },
  { x: 306, y: 118, w: 64, h: 106, score: 0.71, label: "person", color: "#fbbf24", keep: false, from: 2 },
  { x: 318, y: 96, w: 46, h: 132, score: 0.88, label: "person", color: "#fbbf24", keep: true, from: 2 },
  { x: 386, y: 176, w: 70, h: 52, score: 0.76, label: "dog", color: GREEN, keep: true, from: 2 },
];

function DetectScene({ step }: { step: number }) {
  const stage = step < 3 ? "1. Propose boxes" : step < 5 ? "2. Remove duplicates (NMS)" : "3. Final detections";
  return (
    <g>
      <rect x={20} y={20} width={440} height={262} rx={14} fill="currentColor" opacity={0.03} />
      <rect x={20} y={232} width={440} height={50} fill="currentColor" opacity={0.06} />
      {/* car */}
      <path d="M95 182 L117 154 H177 L200 182 Z" fill={PURPLE} opacity={0.45} />
      <rect x={62} y={180} width={162} height={40} rx={10} fill={PURPLE} opacity={0.65} />
      <circle cx={98} cy={222} r={13} fill="currentColor" opacity={0.6} />
      <circle cx={188} cy={222} r={13} fill="currentColor" opacity={0.6} />
      {/* person */}
      <circle cx={341} cy={112} r={12} fill="#f472b6" opacity={0.8} />
      <rect x={329} y={127} width={24} height={52} rx={8} fill="#f472b6" opacity={0.75} />
      <rect x={331} y={176} width={8} height={48} rx={3} fill="#f472b6" opacity={0.75} />
      <rect x={343} y={176} width={8} height={48} rx={3} fill="#f472b6" opacity={0.75} />
      {/* dog */}
      <ellipse cx={414} cy={204} rx={24} ry={11} fill="#fb923c" opacity={0.75} />
      <circle cx={440} cy={192} r={9} fill="#fb923c" opacity={0.8} />
      <rect x={396} y={208} width={5} height={16} rx={2} fill="#fb923c" opacity={0.75} />
      <rect x={424} y={208} width={5} height={16} rx={2} fill="#fb923c" opacity={0.75} />

      <rect
        x={20}
        y={20}
        width={4}
        height={262}
        fill={CYAN}
        opacity={step < 2 ? 0.7 : 0}
        style={{ transform: `translateX(${[0, 220, 436][Math.min(step, 2)]}px)`, transition: "transform 430ms linear, opacity 300ms ease" }}
      />

      {boxes.map((b, i) => {
        const shown = step >= b.from && (b.keep || step < 4);
        const flagged = !b.keep && step >= 3;
        const color = flagged ? RED : b.color;
        const tag = step >= 5 ? `${b.label} ${b.score.toFixed(2)}` : b.score.toFixed(2);
        const tw = tag.length * 6.4 + 10;
        return (
          <g key={i} opacity={shown ? 1 : 0}>
            <rect x={b.x} y={b.y} width={b.w} height={b.h} rx={4} fill="none" stroke={color} strokeWidth={b.keep ? 2.5 : 1.8} strokeDasharray={flagged ? "6 4" : undefined} />
            {(b.keep || step < 3) && (
              <g>
                <rect x={b.x} y={b.y - 16} width={tw} height={16} rx={3} fill={color} />
                <text x={b.x + 5} y={b.y - 4} fontSize={10.5} fontWeight={700} fill="#0b1020">
                  {tag}
                </text>
              </g>
            )}
          </g>
        );
      })}
      <g opacity={step === 3 || step === 4 ? 1 : 0}>
        <Chip x={66} y={250} text="IoU above 0.5 with a higher score: removed" color={RED} />
      </g>
      <Chip x={30} y={30} text={stage} />
    </g>
  );
}

/* Scene 4: next-token probabilities, pick, append, repeat. */
const prompt = ["The", "cat", "sat", "on", "the"];
const rounds = [
  [["mat", 0.62], ["floor", 0.21], ["sofa", 0.09], ["roof", 0.05]],
  [[".", 0.48], ["and", 0.27], ["while", 0.14], ["with", 0.07]],
] as const;

function TokenScene({ step }: { step: number }) {
  const round = step >= 4 ? 1 : 0;
  const picked = (step >= 3 ? 1 : 0) + (step >= 5 ? 1 : 0);
  const highlight = step === 2 || step === 3 || step === 5;
  const tokens = [...prompt, "mat", "."];
  let x = 26;
  const placed = tokens.map((t) => {
    const w = t.length * 9 + 18;
    const p = { t, x, w };
    x += w + 6;
    return p;
  });
  const end = placed[prompt.length - 1 + picked];
  const cursorX = end.x + end.w + 4;
  return (
    <g>
      <text x={26} y={44} fontSize={12} fontWeight={600} opacity={0.7} fill="currentColor">
        Text so far
      </text>
      {placed.map((p, i) => {
        const isNew = i >= prompt.length;
        const shown = !isNew || i - prompt.length < picked;
        return (
          <g key={p.t} opacity={shown ? 1 : 0} style={{ transform: shown ? "translateY(0px)" : "translateY(40px)" }}>
            <rect x={p.x} y={56} width={p.w} height={30} rx={7} fill={isNew ? CYAN : PURPLE} fillOpacity={isNew ? 0.25 : 0.16} stroke={isNew ? CYAN : PURPLE} strokeOpacity={0.6} />
            <text x={p.x + p.w / 2} y={76} fontSize={15} textAnchor="middle" fill="currentColor">
              {p.t}
            </text>
          </g>
        );
      })}
      <rect className="home-blink" x={0} y={60} width={3} height={22} rx={1.5} fill={CYAN} style={{ transform: `translateX(${cursorX}px)` }} />

      <text x={26} y={124} fontSize={12} fontWeight={600} opacity={0.7} fill="currentColor">
        Probability of the next token
      </text>
      {rounds[round].map(([word, p], i) => {
        const y = 138 + i * 34;
        const top = i === 0 && highlight;
        const grown = step >= 1;
        return (
          <g key={i}>
            <text x={112} y={y + 16} fontSize={14} textAnchor="end" fill="currentColor" fontWeight={top ? 700 : 400}>
              {word}
            </text>
            <rect x={122} y={y} width={280} height={22} rx={5} fill="currentColor" opacity={0.07} />
            <rect
              x={122}
              y={y}
              width={280}
              height={22}
              rx={5}
              fill={top ? CYAN : PURPLE}
              opacity={top || !highlight ? 0.85 : 0.35}
              style={{ transform: `scaleX(${grown ? p : 0.001})`, transformOrigin: "left", transformBox: "fill-box" }}
            />
            <text x={454} y={y + 16} fontSize={13} textAnchor="end" fill="currentColor" opacity={grown ? 0.75 : 0}>
              {Math.round(p * 100)}%
            </text>
          </g>
        );
      })}
    </g>
  );
}

const sceneViews = [NeuronScene, KernelScene, DetectScene, TokenScene];

export function HeroAnimation({ links }: { links: { href: string; label: string }[] }) {
  const [pos, setPos] = useState({ scene: 0, step: 0 });
  // Set when the visitor presses play or pause here. It counts until the site-wide setting changes.
  const changes = useMotionChanges();
  const [byHand, setByHand] = useState<{ paused: boolean; changes: number } | null>(null);
  const paused = byHand?.changes === changes ? byHand.paused : null;
  const setPaused = (p: boolean) => setByHand({ paused: p, changes });
  const [visible, setVisible] = useState(false);
  // Paused for the whole site: by the visitor, or because the system asks for less motion.
  const reduced = useMotionPaused();
  const rootRef = useRef<HTMLElement>(null);
  const playing = visible && !(paused ?? reduced);
  const scene = scenes[pos.scene];
  // While the site is paused and nothing was pressed here, show each scene's finished picture.
  const step = !playing && paused === null && reduced ? scene.steps - 1 : pos.step;
  const View = sceneViews[pos.scene];

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.25 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!playing) return;
    const s = scenes[pos.scene];
    const wait = pos.step >= s.steps - 1 ? s.ms + s.hold : s.ms;
    const t = window.setTimeout(
      () => setPos((p) => (p.step + 1 < scenes[p.scene].steps ? { scene: p.scene, step: p.step + 1 } : { scene: (p.scene + 1) % scenes.length, step: 0 })),
      wait,
    );
    return () => window.clearTimeout(t);
  }, [playing, pos]);

  const link = links[pos.scene];

  return (
    <figure ref={rootRef} className="home-anim relative" data-scene={pos.scene} data-playing={playing ? "true" : "false"}>
      <div className="absolute -inset-6 -z-10 rounded-[2rem] bg-gradient-to-br from-accent/25 via-transparent to-accent-2/20 blur-2xl" aria-hidden />
      <div className="overflow-hidden rounded-2xl border border-border bg-panel/80 shadow-2xl shadow-accent/10 backdrop-blur">
        <div className="flex items-center gap-2 border-b border-border px-4 py-2.5 text-xs">
          <span className="flex gap-1.5" aria-hidden>
            <span className="h-2.5 w-2.5 rounded-full bg-foreground/15" />
            <span className="h-2.5 w-2.5 rounded-full bg-foreground/15" />
            <span className="h-2.5 w-2.5 rounded-full bg-foreground/15" />
          </span>
          <span className="ml-2 shrink-0 rounded-md bg-accent-2/15 px-1.5 py-0.5 text-[10px] font-bold tracking-wider whitespace-nowrap text-accent-2 uppercase">Live preview</span>
          <span className="hidden truncate font-medium text-foreground/70 sm:inline">What you will see inside the lessons</span>
          <span className="ml-auto shrink-0 font-mono text-foreground/45">
            {pos.scene + 1}/{scenes.length}
          </span>
          <button
            type="button"
            onClick={() => setPaused(playing)}
            aria-pressed={!playing}
            className={`flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 font-semibold transition ${
              playing ? "border-border bg-background/40 text-foreground/80 hover:bg-soft-strong" : "border-accent/60 bg-accent/15 text-foreground hover:bg-accent/25"
            }`}
          >
            {playing ? (
              <svg viewBox="0 0 16 16" className="h-3 w-3" fill="currentColor" aria-hidden>
                <rect x="3" y="2" width="3.5" height="12" rx="1" />
                <rect x="9.5" y="2" width="3.5" height="12" rx="1" />
              </svg>
            ) : (
              <svg viewBox="0 0 16 16" className="h-3 w-3" fill="currentColor" aria-hidden>
                <path d="M4 2.5v11l9-5.5z" />
              </svg>
            )}
            {playing ? "Pause" : "Play"}
          </button>
        </div>
        <div
          className="cursor-pointer bg-inset/50 px-2 py-2 text-foreground sm:px-4"
          onClick={() => setPaused(playing)}
          title={playing ? "Click to pause" : "Click to play"}
          role="img"
          aria-label="Animated preview of four lesson topics: a neuron learning a line between two classes, a kernel sliding over an image to build a feature map, an object detector removing duplicate boxes, and a language model choosing the next word."
        >
          <svg viewBox="0 0 480 300" className="block h-auto w-full" aria-hidden>
            <g key={pos.scene} className="home-scene">
              <View step={step} />
            </g>
          </svg>
        </div>
        <div className="border-t border-border px-4 py-3">
          <div className="flex items-center gap-2">
            <div className="grid flex-1 grid-cols-4 gap-1.5">
              {scenes.map((s, i) => (
                <button
                  key={s.name}
                  type="button"
                  onClick={() => setPos({ scene: i, step: 0 })}
                  aria-label={`Show scene ${i + 1}: ${s.title}`}
                  aria-pressed={i === pos.scene}
                  className={`group flex flex-col gap-1 rounded-md px-1 py-1 text-left text-[11px] font-semibold transition sm:text-xs ${i === pos.scene ? "text-foreground" : "text-foreground/50 hover:text-foreground/80"}`}
                >
                  <span className="relative h-1 overflow-hidden rounded-full bg-foreground/15">
                    <span
                      className="absolute inset-0 origin-left bg-accent-2"
                      style={{
                        transform: `scaleX(${i < pos.scene ? 1 : i === pos.scene ? (step + 1) / s.steps : 0})`,
                        transition: i === pos.scene ? `transform ${s.ms}ms linear` : "none",
                      }}
                    />
                  </span>
                  <span className="truncate">{s.name}</span>
                </button>
              ))}
            </div>
          </div>
          <figcaption className="mt-2 min-h-[3.75rem] sm:min-h-[2.75rem]">
            <span className="font-semibold">{scene.title}.</span> <span className="text-foreground/70">{scene.text}</span>{" "}
            {link && (
              <Link href={link.href} className="font-medium whitespace-nowrap text-accent-2 hover:underline">
                {link.label} →
              </Link>
            )}
          </figcaption>
        </div>
      </div>
    </figure>
  );
}
