"use client";

import { useEffect, useRef } from "react";
import type { Img } from "./imgproc";
import { paintImg } from "./imgproc";

/** A canvas that shows an 8-bit image, scaled to the width of its box. */
export function ImgCanvas({
  img,
  label,
  className = "",
  pixelated = false,
}: {
  img: Img;
  label: string;
  className?: string;
  pixelated?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (ref.current) paintImg(ref.current, img);
  }, [img]);
  return (
    <canvas
      ref={ref}
      width={img.w}
      height={img.h}
      aria-label={label}
      role="img"
      className={`block h-auto w-full ${className}`}
      style={{ aspectRatio: `${img.w} / ${img.h}`, imageRendering: pixelated ? "pixelated" : "auto" }}
    />
  );
}

/** Saves an image as a PNG file (call it from a click handler). */
export function downloadPng(img: Img, name: string) {
  const cv = document.createElement("canvas");
  paintImg(cv, img);
  const a = document.createElement("a");
  a.href = cv.toDataURL("image/png");
  a.download = name;
  a.click();
}
