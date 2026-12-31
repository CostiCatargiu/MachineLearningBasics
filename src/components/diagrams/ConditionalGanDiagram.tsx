import { DiagramFrame } from "../content/Layout";

const A = "#fbbf24";
const C = "#22d3ee";
const P = "#f472b6";

function Row({ y, title, inputs, out, judge }: { y: number; title: string; inputs: string[]; out: string; judge: string }) {
  const arrow = (d: string) => <path d={d} fill="none" stroke="currentColor" strokeWidth={2} opacity={0.75} />;
  return (
    <g>
      <text x={16} y={y + 46} fill="currentColor" fontWeight={700}>
        {title}
      </text>
      {inputs.map((t, i) => {
        const yy = y + 40 - (inputs.length - 1) * 20 + i * 40;
        return (
          <g key={t}>
            <rect x={210} y={yy - 16} width={132} height={32} rx={8} fill={i ? P : "currentColor"} fillOpacity={i ? 0.25 : 0.06} stroke={i ? P : "currentColor"} strokeOpacity={i ? 1 : 0.5} strokeWidth={1.8} />
            <text x={276} y={yy + 5} textAnchor="middle" fill="currentColor">
              {t}
            </text>
            {arrow(`M344 ${yy} L382 ${y + 40}`)}
          </g>
        );
      })}
      <path d={`M384 ${y + 18} L488 ${y} V${y + 80} L384 ${y + 62} Z`} fill={A} fillOpacity={0.25} stroke={A} strokeWidth={2} />
      <text x={438} y={y + 45} textAnchor="middle" fill="currentColor" fontWeight={700}>
        generator
      </text>
      {arrow(`M492 ${y + 40} h30 m-8 -6 l8 6 l-8 6`)}
      <text x={532} y={y + 45} fill="currentColor">
        {out}
      </text>
      {arrow(`M690 ${y + 40} h30 m-8 -6 l8 6 l-8 6`)}
      <path d={`M728 ${y} L846 ${y + 18} V${y + 62} L728 ${y + 80} Z`} fill={C} fillOpacity={0.25} stroke={C} strokeWidth={2} />
      <text x={786} y={y + 45} textAnchor="middle" fill="currentColor" fontWeight={700}>
        discriminator
      </text>
      <text x={858} y={y + 45} fill="currentColor">
        {judge}
      </text>
    </g>
  );
}

export function ConditionalGanDiagram() {
  return (
    <DiagramFrame caption="Three GANs that differ only in what goes in. The condition (pink) goes to both networks, so a good picture of the wrong thing counts as a fake.">
      <svg viewBox="0 0 1100 340" className="h-auto w-full max-sm:min-w-[860px]!" role="img" aria-label="A plain GAN gets noise, a conditional GAN gets noise and a label, and an image-to-image GAN gets a picture as its condition" fontSize={15}>
        <Row y={10} title="Plain GAN" inputs={["noise"]} out="some digit" judge="Is it real?" />
        <Row y={125} title="Conditional GAN" inputs={["noise", "label: 7"]} out="a 7" judge="Is it a real 7?" />
        <Row y={240} title="Image to image" inputs={["noise", "a sketch"]} out="a photo of it" judge="Does it fit the sketch?" />
      </svg>
    </DiagramFrame>
  );
}
