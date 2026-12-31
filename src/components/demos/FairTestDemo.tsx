"use client";

import { useEffect, useState } from "react";
import { DemoFrame } from "./ui";
import { Choice } from "./gen/controls";
import { loadPair } from "./inside/twoStage";
import type { NetId, Pair, Row } from "./inside/twoStage";

const NETS: { id: NetId; name: string; color: string }[] = [
  { id: "one", name: "One stage", color: "#22d3ee" },
  { id: "two", name: "Two stages", color: "#a78bfa" },
  { id: "wide", name: "One stage, same work as two", color: "#a3e635" },
];
type Tab = "iou" | "size" | "crowd" | "keep";
const TABS: Record<Tab, { name: string; x: string; groups: string[]; get: (r: Row, limit: 0 | 1) => number[] | undefined }> = {
  iou: { name: "How exact must the box be?", x: "smallest IoU that counts as found", groups: ["0.5", "0.6", "0.7", "0.75", "0.8", "0.9"], get: (r) => r.iou },
  size: { name: "Size", x: "width of the object in pixels", groups: ["5 to 9", "9 to 18", "18 to 36"], get: (r, l) => r.size[l] },
  crowd: { name: "Crowded pictures", x: "objects in the picture", groups: ["1 to 3", "4 to 7", "8 to 10"], get: (r, l) => r.crowd[l] },
  keep: { name: "Number of proposals", x: "proposals for the second stage", groups: ["1", "2", "5", "10", "20", "50"], get: (r, l) => r.keep?.map((k) => k[l]) },
};
const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
const Y = (v: number, lo: number) => 250 - ((v - lo) / (100 - lo)) * 220;

/** Results of three detectors, each trained five times, on 600 new pictures. */
export function FairTestDemo() {
  const [data, setData] = useState<Pair["results"] | null>(null);
  const [failed, setFailed] = useState(false);
  const [tab, setTab] = useState<Tab>("iou");
  const [limit, setLimit] = useState<0 | 1>(1);
  const [at, setAt] = useState(3);
  useEffect(() => {
    let on = true;
    loadPair().then(
      (n) => on && setData(n.results),
      () => on && setFailed(true),
    );
    return () => {
      on = false;
    };
  }, []);
  const t = TABS[tab];
  const g = Math.min(at, t.groups.length - 1);
  const nets = tab === "keep" ? NETS.slice(1, 2) : NETS;
  const values = (id: NetId, i: number) => (data ? data[id].map((r) => t.get(r, limit)?.[i] ?? 0) : []);
  const all = data ? nets.flatMap((n) => t.groups.flatMap((_, i) => values(n.id, i))) : [0];
  const lo = Math.max(0, Math.floor((Math.min(...all) - 4) / 20) * 20);
  const step = 560 / t.groups.length;
  const X = (i: number, n: number) => 66 + step * (i + 0.5) + (n - (nets.length - 1) / 2) * Math.min(38, step / 3.6);
  const pair = (b: NetId) => {
    const d = values("two", g).map((v, i) => v - values(b, g)[i]);
    return { d: d.length ? mean(d) : 0, up: d.filter((v) => v > 0).length, n: d.length };
  };
  const [a, w] = [pair("one"), pair("wide")];
  const say = (p: { d: number; up: number; n: number }) => (p.up === p.n ? "better in all" : p.up === 0 ? "worse in all" : `better in ${p.up} of`);
  const ks = tab === "keep" ? t.groups.map((_, i) => mean(values("two", i))) : [];

  return (
    <DemoFrame title="A fair test: five trainings each" subtitle="Same backbone design, pictures, steps and losses. Each small dot is one training with its own random numbers; the bar is their mean.">
      <div data-demo="fair-test" data-ready={!!data} data-tab={tab} data-diff={`${a.d.toFixed(1)}/${w.d.toFixed(1)}`} className="space-y-4">
        <Choice<Tab>
          label="Compare by"
          options={(Object.keys(TABS) as Tab[]).map((k) => [k, TABS[k].name])}
          value={tab}
          onChange={(v) => {
            setTab(v);
            setAt(v === "iou" ? 3 : v === "keep" ? 4 : 0);
          }}
        />
        {tab !== "iou" && (
          <Choice<0 | 1>
            label="A box counts from"
            options={[
              [0, "IoU 0.5"],
              [1, "IoU 0.75"],
            ]}
            value={limit}
            onChange={setLimit}
          />
        )}
        {failed && <p className="text-sm text-rose-300">The results could not be loaded.</p>}
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <div className="overflow-x-auto rounded-xl bg-inset p-2">
            <svg viewBox="0 0 640 310" className="h-auto w-full min-w-[32rem] sm:min-w-0" role="img" aria-label={`Average precision by ${t.x}`}>
              {[0, 20, 40, 60, 80, 100]
                .filter((v) => v >= lo)
                .map((v) => (
                  <g key={v}>
                    <line x1={60} x2={632} y1={Y(v, lo)} y2={Y(v, lo)} stroke="currentColor" strokeOpacity={0.18} />
                    <text x={50} y={Y(v, lo) + 5} fontSize={15} textAnchor="end" fill="currentColor" opacity={0.75}>
                      {v}
                    </text>
                  </g>
                ))}
              <text x={60} y={16} fontSize={14} fill="currentColor" opacity={0.75}>
                AP, %
              </text>
              {t.groups.map((name, i) => (
                <g key={name} role="button" tabIndex={0} aria-label={`${name}, ${t.x}`} aria-pressed={i === g} className="cursor-pointer" onClick={() => setAt(i)} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setAt(i))}>
                  <rect x={66 + step * i + 3} y={22} width={step - 6} height={256} rx={8} fill="currentColor" fillOpacity={i === g ? 0.09 : 0} />
                  <text x={66 + step * (i + 0.5)} y={272} fontSize={15} fontWeight={i === g ? 700 : 400} textAnchor="middle" fill="currentColor">
                    {name}
                  </text>
                  {data &&
                    nets.map((n, j) => {
                      const v = values(n.id, i);
                      return (
                        <g key={n.id}>
                          <rect x={X(i, j) - 11} y={Y(mean(v), lo) - 2} width={22} height={4} rx={2} fill={n.color} />
                          {v.map((q, k) => (
                            <circle key={k} cx={X(i, j) + (k - 2) * 3.2} cy={Y(q, lo)} r={3} fill={n.color} fillOpacity={0.75} />
                          ))}
                        </g>
                      );
                    })}
                </g>
              ))}
              <text x={632} y={300} fontSize={14} textAnchor="end" fill="currentColor" opacity={0.75}>
                {t.x}
              </text>
            </svg>
            <p className="px-2 pt-1 text-sm text-foreground/75 sm:hidden">Swipe the picture sideways to see all of it.</p>
            <div className="flex flex-wrap gap-x-5 gap-y-1 px-2 pb-1 text-sm">
              {nets.map((n) => (
                <span key={n.id} className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: n.color }} />
                  {n.name}
                </span>
              ))}
            </div>
          </div>
          <div className="space-y-3">
            <p className="font-semibold">
              {t.groups[g]} <span className="font-normal text-foreground/75">({t.x})</span>
            </p>
            <table className="w-full text-sm">
              <tbody>
                {nets.map((n) => {
                  const v = values(n.id, g);
                  return (
                    <tr key={n.id} className="border-t border-border">
                      <td className="py-2 pr-2">
                        <span className="mr-2 inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: n.color }} />
                        {n.name}
                      </td>
                      <td className="py-2 text-right font-semibold tabular-nums">{v.length ? mean(v).toFixed(1) : "–"}</td>
                      <td className="py-2 pl-3 text-right whitespace-nowrap text-foreground/75 tabular-nums">{v.length ? `${Math.min(...v).toFixed(1)} to ${Math.max(...v).toFixed(1)}` : ""}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {tab === "keep" ? (
              data && (
                <p className="rounded-lg border border-border bg-soft p-3 text-sm">
                  With {t.groups[g]} {g ? "proposals" : "proposal"} the detector reaches <b>{((100 * ks[g]) / ks[5]).toFixed(0)} %</b> of its accuracy with 50. The pictures hold 1 to 10 objects.
                </p>
              )
            ) : (
              <div className="space-y-2 rounded-lg border border-border bg-soft p-3 text-sm">
                <p>
                  Two stages against the plain one-stage model: <b>{`${a.d >= 0 ? "+" : "−"}${Math.abs(a.d).toFixed(1)}`}</b> points, {say(a)} {a.n || 5} runs.
                </p>
                <p>
                  Against the one-stage model with the same work: <b>{`${w.d >= 0 ? "+" : "−"}${Math.abs(w.d).toFixed(1)}`}</b> points, {say(w)} {w.n || 5} runs.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </DemoFrame>
  );
}
