"use client";

import { useRef, useState } from "react";
import type { Img } from "../../demos/opencv/imgproc";
import { SAMPLES, loadPhoto } from "../imagelab/samples";
import type { SampleId } from "../imagelab/samples";
import type { Src } from "./compute";
import { Tip, chip } from "./ui";

type Upload = { img: Img; name: string; n: number };

const uploads: { last: Upload | null; count: number } = { last: null, count: 0 };

/**
 * The chosen sample (or the uploaded photo). `src` names it for the image job: the sample is drawn where
 * the job runs, so the page never draws it.
 */
export function useSource(initial: SampleId) {
  const [id, setId] = useState<SampleId | "upload">(initial);
  const [upload, setUpload] = useState<Upload | null>(uploads.last);
  const [error, setError] = useState<string | null>(null);
  const src: Src = id === "upload" && upload ? { upload: upload.n, img: upload.img } : { sample: id === "upload" ? initial : id };
  const about = id === "upload" && upload ? `Your photo ${upload.name}` : (SAMPLES.find((s) => s.id === id)?.about ?? "");
  const aspect = id === "upload" && upload ? `${upload.img.w} / ${upload.img.h}` : ASPECT["sample" in src ? src.sample : initial];
  return { id, setId, src, about, aspect, upload, setUpload, error, setError };
}

/** Width / height of the samples, for the placeholder shown before the first result. */
const ASPECT: Record<SampleId, string> = {
  coins: "4 / 3",
  document: "4 / 3",
  street: "4 / 3",
  portrait: "8 / 9",
  fruit: "8 / 5",
  stripes: "4 / 3",
  night: "4 / 3",
};

export type SourceState = ReturnType<typeof useSource>;

/** Sample buttons and an upload button. The photo stays in the browser. */
export function SourcePicker({ src, only }: { src: SourceState; only?: SampleId[] }) {
  const input = useRef<HTMLInputElement>(null);
  const list = only ? SAMPLES.filter((s) => only.includes(s.id)) : SAMPLES;
  return (
    <div className="flex flex-wrap items-center gap-1 text-xs" role="group" aria-label="Image">
      <span className="mr-1 text-sm text-foreground/80">Image:</span>
      {list.map((s) => (
        <Tip key={s.id} text={`Run the operation on this photo: ${s.about}`}>
          <button type="button" aria-pressed={src.id === s.id} className={chip(src.id === s.id)} onClick={() => src.setId(s.id)} data-sample={s.id}>
            {s.label}
          </button>
        </Tip>
      ))}
      <Tip text="Pick a picture from your device. It is processed in the browser and never uploaded to a server.">
        <button type="button" className={chip(src.id === "upload")} onClick={() => input.current?.click()} data-sample="upload">
          {src.upload ? "Your photo" : "Upload a photo"}
        </button>
      </Tip>
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (!f) return;
          loadPhoto(f, 400).then(
            (img) => {
              uploads.last = { img, name: f.name, n: ++uploads.count };
              src.setUpload(uploads.last);
              src.setError(null);
              src.setId("upload");
            },
            () => src.setError("That file could not be read as an image."),
          );
        }}
      />
      {src.error && <span className="ml-2 text-red-300">{src.error}</span>}
    </div>
  );
}
