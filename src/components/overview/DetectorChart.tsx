import Link from "next/link";
import { ChartFrame, Legend, LegendDot } from "./ChartFrame";
import { lessonLink } from "./data";
import { cocoDetectors, detectorFamilyColor, detectorFamilyLabel, type DetectorFamily } from "./dataBottom";

const W = 640;
const H = 350;
const M = { l: 54, r: 14, t: 30, b: 56 };
const Y_MAX = 50;

export function DetectorChart() {
  const n = cocoDetectors.length;
  const pw = W - M.l - M.r;
  const ph = H - M.t - M.b;
  const step = pw / n;
  const bw = step * 0.6;
  const x = (i: number) => M.l + step * i + step / 2;
  const y = (v: number) => M.t + ph - (v / Y_MAX) * ph;
  const first = cocoDetectors[0];
  const best = cocoDetectors.reduce((a, b) => (b.ap > a.ap ? b : a));
  const lesson = lessonLink("detection-metrics");
  const families = [...new Set(cocoDetectors.map((d) => d.family))] as DetectorFamily[];
  const label = `Bar chart of COCO box AP, averaged over IoU 0.5 to 0.95, in percent, for milestone detectors: ${cocoDetectors
    .map((d) => `${d.name} (${d.year}, ${detectorFamilyLabel[d.family].toLowerCase()}) ${d.ap.toFixed(1)}${d.val ? " on val" : " on test-dev"}`)
    .join(", ")}.`;

  return (
    <ChartFrame
      id="chart-coco"
      title="Object detection: COCO accuracy about doubled in five years"
      takeaway={`Box AP rose from ${first.ap} for ${first.name} (${first.year}) to ${best.ap.toFixed(1)} for ${best.name} (${best.year}). In 2017 RetinaNet, a one-stage detector, caught up with the two-stage ones.`}
      legend={
        <Legend>
          {families.map((f) => (
            <LegendDot key={f} color={detectorFamilyColor[f]} label={`${detectorFamilyLabel[f]} detector`} square />
          ))}
        </Legend>
      }
      caption={
        <>
          Average precision of the boxes, over IoU thresholds from 0.5 to 0.95. Higher is better. Boxes must overlap the true object closely to count, so this score is much stricter than image accuracy.
          {lesson && (
            <>
              {" "}
              <Link href={lesson.href} className="font-medium text-accent-2 hover:underline">
                Lesson {lesson.week}: {lesson.title}
              </Link>{" "}
              explains AP step by step.
            </>
          )}
        </>
      }
      footnote="AP@[.5:.95] on COCO, from each paper; backbones and settings differ, so compare with care. All results on test-dev, except DETR (val)."
      source="the original paper of each detector: Fast R-CNN, Faster R-CNN, YOLO9000 (YOLOv2), SSD, RetinaNet (focal loss), Mask R-CNN, DETR."
    >
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={label}>
        {[0, 10, 20, 30, 40, 50].map((v) => (
          <g key={v}>
            <line x1={M.l} x2={W - M.r} y1={y(v)} y2={y(v)} stroke="currentColor" strokeOpacity={v === 0 ? 0.35 : 0.1} />
            <text x={M.l - 8} y={y(v) + 4} fontSize={12} textAnchor="end" fill="currentColor" opacity={0.6}>
              {v}
            </text>
          </g>
        ))}
        <text transform={`translate(14 ${M.t + ph / 2}) rotate(-90)`} fontSize={12} textAnchor="middle" fill="currentColor" opacity={0.65}>
          Box AP on COCO (%)
        </text>
        {cocoDetectors.map((d, i) => {
          const c = detectorFamilyColor[d.family];
          const yearChange = i === 0 || cocoDetectors[i - 1].year !== d.year;
          return (
            <g key={d.name}>
              <title>{`${d.name} (${d.year}): ${d.ap.toFixed(1)} box AP${d.val ? ", on val" : ", on test-dev"}`}</title>
              {yearChange && i > 0 && (
                <line x1={M.l + step * i} x2={M.l + step * i} y1={M.t} y2={H - M.b + 40} stroke="currentColor" strokeOpacity={0.12} />
              )}
              <rect x={x(i) - bw / 2} y={y(d.ap)} width={bw} height={y(0) - y(d.ap)} rx={5} fill={c} fillOpacity={0.85} />
              <text x={x(i)} y={y(d.ap) - 7} fontSize={13.5} fontWeight={700} textAnchor="middle" fill="currentColor">
                {d.ap.toFixed(1)}
                {d.val && <tspan fontSize={10} fontWeight={600} opacity={0.7}> val</tspan>}
              </text>
              <text x={x(i)} y={H - M.b + 19} fontSize={d.name.length > 10 ? 10.5 : 12} fontWeight={600} textAnchor="middle" fill={c}>
                {d.name}
              </text>
              <text x={x(i)} y={H - M.b + 35} fontSize={12} textAnchor="middle" fill="currentColor" opacity={0.7}>
                {d.year}
              </text>
            </g>
          );
        })}
      </svg>
    </ChartFrame>
  );
}
