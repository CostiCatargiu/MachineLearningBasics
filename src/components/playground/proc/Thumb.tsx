"use client";

import { memo, useMemo } from "react";
import { PROC_BY_ID } from "./procedures";

/** A small still of a procedure: its real picture at a telling step. */
export const Thumb = memo(function Thumb({ id, className = "" }: { id: string; className?: string }) {
  const p = PROC_BY_ID[id];
  const s = useMemo(() => {
    const { frames } = p.run(p.defaults);
    return frames[Math.round((p.thumb ?? 0.6) * (frames.length - 1))].s;
  }, [p]);
  return (
    <span aria-hidden className={`pointer-events-none block aspect-[2/1] overflow-hidden [&>*]:h-full [&_svg]:h-full [&_svg]:w-full ${className}`}>
      <p.View s={s} p={p.defaults} />
    </span>
  );
});
