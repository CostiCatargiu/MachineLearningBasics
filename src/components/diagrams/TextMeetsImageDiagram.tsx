import type { ReactNode } from "react";
import { DiagramFrame } from "../content/Layout";

const IMG = "#22d3ee";
const TXT = "#f472b6";
const MIX = "#7c5cff";

// Each panel has an image lane (left, x = 80) and a text lane (right, x = 220).
const L = 80;
const R = 220;
const W = 112;

function Box({
  x,
  y,
  h = 34,
  w = W,
  color,
  lines,
  dashed,
}: {
  x: number;
  y: number;
  h?: number;
  w?: number;
  color: string;
  lines: string[];
  dashed?: boolean;
}) {
  return (
    <g>
      <rect
        x={x - w / 2}
        y={y}
        width={w}
        height={h}
        rx={7}
        fill={color}
        fillOpacity={0.16}
        stroke={color}
        strokeWidth={1.5}
        strokeDasharray={dashed ? "5 4" : undefined}
      />
      {lines.map((t, i) => (
        <text
          key={t}
          x={x}
          y={y + h / 2 + (i - (lines.length - 1) / 2) * 16}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={13}
          fill="currentColor"
        >
          {t}
        </text>
      ))}
    </g>
  );
}

function Arrow({ d, dashed }: { d: string; dashed?: boolean }) {
  return (
    <path
      d={d}
      fill="none"
      stroke="currentColor"
      strokeOpacity={0.7}
      strokeWidth={1.5}
      strokeDasharray={dashed ? "5 4" : undefined}
      markerEnd="url(#tmi-arrow)"
    />
  );
}

// The arrowhead marker is defined once, in the first panel; the other panels refer to it by id.
function Panel({
  title,
  note,
  defs,
  children,
}: {
  title: string;
  note: string;
  defs?: boolean;
  children: ReactNode;
}) {
  // Wrapped in a div, so the phone rule that gives static diagrams a minimum width does not apply: one panel fits 390 px.
  return (
    <div>
      <svg
        viewBox="0 0 300 360"
        className="mx-auto h-auto w-full max-w-[22rem]"
        role="img"
        aria-label={`${title}: ${note}`}
      >
        {defs && (
          <defs>
            <marker
              id="tmi-arrow"
              viewBox="0 0 10 10"
              refX={9}
              refY={5}
              markerWidth={7}
              markerHeight={7}
              orient="auto-start-reverse"
            >
              <path d="M0 0L10 5L0 10z" fill="currentColor" />
            </marker>
          </defs>
        )}
        <text
          x={150}
          y={20}
          textAnchor="middle"
          fontSize={16}
          fontWeight={700}
          fill="currentColor"
        >
          {title}
        </text>
        <Box x={L} y={36} color={IMG} lines={["image"]} />
        <Box x={R} y={36} color={TXT} lines={["your words"]} />
        {children}
        <text
          x={150}
          y={350}
          textAnchor="middle"
          fontSize={13}
          fill="currentColor"
          opacity={0.75}
        >
          {note}
        </text>
      </svg>
    </div>
  );
}

/** Where the text meets the image in OWL-ViT, Grounding DINO and YOLO-World. */
export function TextMeetsImageDiagram() {
  return (
    <DiagramFrame caption="Where the words meet the image. OWL-ViT compares them only at the end; Grounding DINO mixes them in many layers; YOLO-World encodes the words once, before any frame arrives (dashed), and then runs like a normal YOLO.">
      <div className="grid gap-6 md:grid-cols-3">
        <Panel
          defs
          title="OWL-ViT / OWLv2"
          note="Text meets image: only at the end"
        >
          <Arrow d={`M${L} 70 V104`} />
          <Arrow d={`M${R} 70 V104`} />
          <Box
            x={L}
            y={106}
            h={92}
            color={IMG}
            lines={["Vision", "Transformer", "(no text", "inside)"]}
          />
          <Box x={R} y={106} color={TXT} lines={["text encoder"]} />
          <Arrow d={`M${L} 198 V222`} />
          <Arrow d={`M${R} 140 V222`} />
          <Box
            x={L}
            y={224}
            h={40}
            w={136}
            color={IMG}
            lines={["a box and an", "embedding per token"]}
          />
          <Box
            x={R}
            y={224}
            h={40}
            color={TXT}
            lines={["text", "embeddings"]}
          />
          <Arrow d={`M${L} 264 L140 288`} />
          <Arrow d={`M${R} 264 L160 288`} />
          <Box
            x={150}
            y={290}
            h={36}
            color={MIX}
            lines={["cosine similarity"]}
          />
        </Panel>
        <Panel title="Grounding DINO" note="Text meets image: in many layers">
          <Arrow d={`M${L} 70 V92`} />
          <Arrow d={`M${R} 70 V92`} />
          <Box x={L} y={94} color={IMG} lines={["image backbone"]} />
          <Box x={R} y={94} color={TXT} lines={["text encoder"]} />
          {[0, 1, 2].map((i) => (
            <g key={i}>
              <rect
                x={30}
                y={146 + i * 40}
                width={240}
                height={30}
                rx={7}
                fill={MIX}
                fillOpacity={0.16}
                stroke={MIX}
                strokeWidth={1.5}
              />
              <text
                x={150}
                y={161 + i * 40}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={13}
                fill="currentColor"
              >
                {i === 2
                  ? "decoder: queries become boxes"
                  : "cross-attention: image ↔ words"}
              </text>
            </g>
          ))}
          <Arrow d={`M${L} 128 V144`} />
          <Arrow d={`M${R} 128 V144`} />
          <Arrow d={`M150 256 V288`} />
          <Box
            x={150}
            y={290}
            h={36}
            w={180}
            color={MIX}
            lines={["a score per prompt word"]}
          />
        </Panel>
        <Panel title="YOLO-World" note="Text meets image: once, then folded in">
          <Arrow d={`M${L} 70 V92`} />
          <Arrow d={`M${R} 70 V92`} dashed />
          <Box x={L} y={94} color={IMG} lines={["YOLO backbone"]} />
          <Box
            x={R}
            y={94}
            h={46}
            color={TXT}
            lines={["text encoder,", "once"]}
            dashed
          />
          <Arrow d={`M${L} 128 V158`} />
          <Arrow d={`M${R} 140 V158`} dashed />
          <Box
            x={R}
            y={160}
            h={40}
            color={TXT}
            lines={["text", "embeddings"]}
            dashed
          />
          <Box
            x={L}
            y={160}
            h={40}
            color={MIX}
            lines={["neck", "(RepVL-PAN)"]}
          />
          <Arrow d={`M${R - W / 2} 180 H${L + W / 2 + 2}`} dashed />
          <Arrow d={`M${L} 200 V222`} />
          <Box
            x={L}
            y={224}
            h={40}
            color={MIX}
            lines={["head: compare", "with the text"]}
          />
          <Arrow d={`M${R} 200 V244 H${L + W / 2 + 2}`} dashed />
          <Arrow d={`M${L} 264 L140 288`} />
          <Box
            x={150}
            y={290}
            h={36}
            color={IMG}
            lines={["boxes, every frame"]}
          />
        </Panel>
      </div>
    </DiagramFrame>
  );
}
