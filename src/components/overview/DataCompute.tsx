import Link from "next/link";
import { SectionHeading } from "@/components/home/SectionHeading";
import { ChartFrame } from "./ChartFrame";
import { COLORS, formatParams, lessonLink, modelSizes } from "./data";
import { datasets } from "./dataBottom";

const W = 720;
const ROW = 58;
const M = { l: 130, r: 46, t: 10, b: 46 };
const LOG0 = 4;
const LOG1 = 8;

function DatasetChart() {
  const rows = [...datasets].sort((a, b) => a.images - b.images);
  const H = M.t + rows.length * ROW + M.b;
  const pw = W - M.l - M.r;
  const x = (v: number) => M.l + ((Math.log10(v) - LOG0) / (LOG1 - LOG0)) * pw;
  const ticks = [1e4, 1e5, 1e6, 1e7, 1e8];
  const tickLabel = ["10,000", "100,000", "1 million", "10 million", "100 million"];
  const label = `Bar chart of image dataset sizes, on a log scale: ${rows
    .map((d) => `${d.name} (${d.year}) ${d.approx ? "about " : ""}${d.images.toLocaleString("en-US")} ${d.what}`)
    .join("; ")}.`;

  return (
    <ChartFrame
      id="chart-datasets"
      title="Image datasets grew 200 times between MNIST and ImageNet"
      takeaway="From 70,000 handwritten digits in 1998 to about 14 million labelled photos in 2009. That scale is what let deep CNNs learn."
      minWidth={560}
      caption="Number of images in each dataset, on a log scale: each grid line is 10 times more. Bars start at 10,000 images. People made the labels by hand."
      source="the papers that introduced MNIST, CIFAR-10, ImageNet, the ILSVRC challenge and COCO. Sizes are rounded."
    >
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={label}>
        {ticks.map((t, i) => (
          <g key={t}>
            <line x1={x(t)} x2={x(t)} y1={M.t} y2={H - M.b} stroke="currentColor" strokeOpacity={i === 0 ? 0.35 : 0.1} />
            <text x={x(t)} y={H - M.b + 18} fontSize={12} textAnchor="middle" fill="currentColor" opacity={0.65}>
              {tickLabel[i]}
            </text>
          </g>
        ))}
        <text x={M.l + pw / 2} y={H - 6} fontSize={12} textAnchor="middle" fill="currentColor" opacity={0.65}>
          Number of images (log scale)
        </text>
        {rows.map((d, i) => {
          const y0 = M.t + i * ROW + 8;
          const bh = 22;
          const end = x(d.images);
          const value = `${d.approx ? "about " : ""}${d.images >= 1e6 ? `${+(d.images / 1e6).toFixed(2)} million` : d.images.toLocaleString("en-US")}`;
          return (
            <g key={d.name}>
              <title>{`${d.name} (${d.year}): ${value} ${d.what}, ${d.task}`}</title>
              <text x={M.l - 12} y={y0 + 13} fontSize={13} fontWeight={700} textAnchor="end" fill="currentColor">
                {d.name}
              </text>
              <text x={M.l - 12} y={y0 + 29} fontSize={11.5} textAnchor="end" fill="currentColor" opacity={0.6}>
                {d.year}
              </text>
              <rect x={M.l} y={y0} width={end - M.l} height={bh} rx={6} fill={d.color} fillOpacity={0.8} />
              <text x={end + 8} y={y0 + bh / 2 + 4.5} fontSize={13} fontWeight={700} fill="currentColor">
                {value}
              </text>
              <text x={M.l + 2} y={y0 + bh + 15} fontSize={11.5} fill="currentColor" opacity={0.65}>
                {d.what}, {d.task}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="mt-3 rounded-xl border border-dashed border-border bg-inset px-4 py-3" style={{ borderLeft: `3px solid ${COLORS.green}` }}>
        <p className="text-sm font-semibold" style={{ color: COLORS.green }}>
          And text for language models
        </p>
        <p className="mt-0.5 text-sm text-foreground/70">
          LLMs learn from text, not labelled images: large parts of the public web, books, articles and source code. No person labels it. The next word is the label.
        </p>
      </div>
    </ChartFrame>
  );
}

/** A 4 by 4 matrix product: one cell needs one row and one column, so all 16 cells can be computed at the same time. */
function MatmulDiagram() {
  const c = 22;
  const g = 3;
  const n = 4;
  const size = n * c + (n - 1) * g;
  const cell = (ox: number, oy: number, r: number, k: number) => ({ x: ox + k * (c + g), y: oy + r * (c + g) });
  const A = { x: 10, y: 40 };
  const B = { x: 150, y: 40 };
  const C = { x: 300, y: 40 };
  const coresX = 470;
  const label =
    "Diagram of a matrix multiplication. Each cell of the result needs one row of the first matrix and one column of the second, and no other cell. So a GPU can compute all 16 cells at once on 16 cores, while a single CPU core computes them one after another.";
  return (
    <svg viewBox="0 0 680 230" className="h-auto w-full" role="img" aria-label={label}>
      {[
        { o: A, name: "Inputs", color: COLORS.violet, hl: (r: number) => r === 1 },
        { o: B, name: "Weights", color: COLORS.amber, hl: (_r: number, k: number) => k === 2 },
      ].map((m) => (
        <g key={m.name}>
          <text x={m.o.x + size / 2} y={m.o.y - 12} fontSize={12} fontWeight={600} textAnchor="middle" fill="currentColor" opacity={0.75}>
            {m.name}
          </text>
          {Array.from({ length: n * n }, (_, i) => {
            const r = Math.floor(i / n);
            const k = i % n;
            const p = cell(m.o.x, m.o.y, r, k);
            const on = m.hl(r, k);
            return <rect key={i} x={p.x} y={p.y} width={c} height={c} rx={4} fill={m.color} fillOpacity={on ? 0.9 : 0.18} />;
          })}
        </g>
      ))}
      <text x={A.x + size + 22} y={A.y + size / 2 + 6} fontSize={20} textAnchor="middle" fill="currentColor" opacity={0.6}>
        ×
      </text>
      <text x={B.x + size + 27} y={B.y + size / 2 + 6} fontSize={20} textAnchor="middle" fill="currentColor" opacity={0.6}>
        =
      </text>
      <text x={C.x + size / 2} y={C.y - 12} fontSize={12} fontWeight={600} textAnchor="middle" fill="currentColor" opacity={0.75}>
        Outputs
      </text>
      {Array.from({ length: n * n }, (_, i) => {
        const r = Math.floor(i / n);
        const k = i % n;
        const p = cell(C.x, C.y, r, k);
        const on = r === 1 && k === 2;
        return (
          <rect key={i} x={p.x} y={p.y} width={c} height={c} rx={4} fill={COLORS.cyan} fillOpacity={on ? 0.95 : 0.35} stroke={on ? COLORS.cyan : "none"} strokeWidth={2} />
        );
      })}
      <text x={10} y={180} fontSize={12} fill="currentColor" opacity={0.8}>
        <tspan fontWeight={700} fill={COLORS.cyan}>
          One output cell
        </tspan>{" "}
        = one row × one column.
      </text>
      <text x={10} y={198} fontSize={12} fill="currentColor" opacity={0.8}>
        No cell waits for another one.
      </text>

      <g>
        <text x={coresX} y={28} fontSize={12} fontWeight={600} fill="currentColor" opacity={0.75}>
          CPU core: one after another
        </text>
        {Array.from({ length: 16 }, (_, i) => (
          <rect key={i} x={coresX + i * 12.5} y={38} width={10} height={14} rx={2} fill={COLORS.slate} fillOpacity={i < 3 ? 0.9 : 0.25} />
        ))}
        <text x={coresX} y={70} fontSize={11} fill="currentColor" opacity={0.6}>
          16 steps
        </text>
        <text x={coresX} y={104} fontSize={12} fontWeight={600} fill="currentColor" opacity={0.75}>
          GPU cores: all at once
        </text>
        {Array.from({ length: 16 }, (_, i) => (
          <rect key={i} x={coresX + (i % 8) * 25} y={114 + Math.floor(i / 8) * 20} width={21} height={16} rx={3} fill={COLORS.cyan} fillOpacity={0.85} />
        ))}
        <text x={coresX} y={170} fontSize={11} fill="currentColor" opacity={0.6}>
          1 step
        </text>
      </g>
      <text x={10} y={224} fontSize={11.5} fill="currentColor" opacity={0.6}>
        A real layer has millions of cells, and a GPU has thousands of cores.
      </text>
    </svg>
  );
}

function WhyGpus() {
  const l = lessonLink("cnn-architectures");
  const alexnet = modelSizes.find((m) => m.name === "AlexNet")!;
  const facts = [
    { value: "2", label: "GPUs for AlexNet", color: COLORS.cyan },
    { value: "5 to 6", label: "days of training", color: COLORS.amber },
    { value: formatParams(alexnet.params), label: "parameters", color: COLORS.violet },
  ];
  const steps = [
    { title: "Forward pass", text: "Each layer multiplies the inputs by its weights to make a guess." },
    { title: "Backward pass", text: "Backpropagation sends the error back through the same multiplications." },
    { title: "Repeat", text: "Again and again, one batch of images at a time. Transformers train the same way." },
  ];
  return (
    <ChartFrame
      id="chart-gpus"
      title="Why GPUs: one network layer is one big multiplication"
      takeaway="AlexNet trained on 2 consumer graphics cards (GPUs) for about 5 to 6 days. The network was split across the two cards."
      minWidth={520}
      caption={
        <>
          A layer multiplies its inputs by its weights. Every output number can be computed on its own, so a graphics card splits the work across its cores.
          {l && (
            <>
              {" "}
              <Link href={l.href} className="font-medium text-accent-2 hover:underline">
                Lesson {l.week}: {l.title}
              </Link>
            </>
          )}
        </>
      }
      source="Krizhevsky, Sutskever and Hinton, ImageNet Classification with Deep Convolutional Neural Networks (2012): two GTX 580 GPUs, five to six days."
    >
      <MatmulDiagram />
      <ul className="mt-4 grid grid-cols-3 gap-2 text-center">
        {facts.map((f) => (
          <li key={f.label} className="rounded-xl border border-border bg-inset px-2 py-3">
            <span className="block text-xl font-bold tracking-tight" style={{ color: f.color }}>
              {f.value}
            </span>
            <span className="mt-0.5 block text-xs text-foreground/65">{f.label}</span>
          </li>
        ))}
      </ul>
      <ol className="mt-3 grid gap-2 sm:grid-cols-3">
        {steps.map((s, i) => (
          <li key={s.title} className="rounded-xl border border-border bg-inset px-3 py-2.5">
            <p className="text-sm font-semibold">
              <span className="mr-1.5 text-accent-2 tabular-nums">{i + 1}.</span>
              {s.title}
            </p>
            <p className="mt-0.5 text-xs leading-snug text-foreground/65">{s.text}</p>
          </li>
        ))}
      </ol>
    </ChartFrame>
  );
}

export function DataCompute() {
  return (
    <section id="compute" aria-labelledby="compute-title" className="mx-auto max-w-[1600px] scroll-mt-24 px-5 pt-20 sm:px-8">
      <SectionHeading
        eyebrow="Data and compute"
        id="compute-title"
        title="More examples, faster chips"
        text="A deep network learns from examples, so it needs a lot of them. Training it is mostly multiplying large tables of numbers, which graphics cards do well."
      />
      <div className="mt-8 grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <DatasetChart />
        <WhyGpus />
      </div>
    </section>
  );
}
