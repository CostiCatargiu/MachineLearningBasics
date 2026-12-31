import { asset } from "@/lib/site";
import type { ReactNode } from "react";

const styles = {
  info: { icon: "ℹ️", box: "border-sky-400/40 bg-sky-400/10", title: "text-sky-300" },
  tip: { icon: "💡", box: "border-emerald-400/40 bg-emerald-400/10", title: "text-emerald-300" },
  warning: { icon: "⚠️", box: "border-amber-400/40 bg-amber-400/10", title: "text-amber-300" },
  math: { icon: "∑", box: "border-violet-400/40 bg-violet-400/10", title: "text-violet-300" },
  exercise: { icon: "✍️", box: "border-pink-400/40 bg-pink-400/10", title: "text-pink-300" },
} as const;

export function Callout({
  type = "info",
  title,
  wide,
  children,
}: {
  type?: keyof typeof styles;
  title?: string;
  /** Full width instead of beside the text. */
  wide?: boolean;
  children: ReactNode;
}) {
  const s = styles[type];
  // On wide screens, info, tip and warning boxes sit in the right margin beside the text.
  const aside = !wide && title !== "Key ideas" && (type === "info" || type === "tip" || type === "warning");
  return (
    <div
      data-aside={aside ? "" : undefined}
      data-wide={wide || title === "Key ideas" ? "" : undefined}
      className={`my-6 rounded-xl border px-5 py-4 ${s.box} [&>*:first-child]:mt-0 [&>*:last-child]:mb-0`}
    >
      {title && (
        <p className={`!mt-0 !mb-2 flex items-center gap-2 font-semibold ${s.title}`}>
          <span aria-hidden>{s.icon}</span>
          {title}
        </p>
      )}
      {children}
    </div>
  );
}

/** An image or animated GIF with a caption. Put files in /public/images and use src="/images/name.gif". */
export function Figure({
  src,
  alt,
  caption,
  width,
}: {
  src: string;
  alt?: string;
  caption?: ReactNode;
  width?: number | string;
}) {
  return (
    <figure data-wide className="not-prose my-8 text-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={asset(src)}
        alt={alt ?? (typeof caption === "string" ? caption : "")}
        style={{ width: width ?? "100%" }}
        className="mx-auto max-w-full rounded-xl border border-border bg-soft"
        loading="lazy"
      />
      {caption && <figcaption className="mt-2 text-sm text-foreground/60">{caption}</figcaption>}
    </figure>
  );
}

export function YouTube({ id, title, start }: { id: string; title?: string; start?: number }) {
  return (
    <div data-wide className="not-prose my-8 aspect-video overflow-hidden rounded-xl border border-border">
      <iframe
        className="h-full w-full"
        src={`https://www.youtube-nocookie.com/embed/${id}${start ? `?start=${start}` : ""}`}
        title={title ?? "YouTube video"}
        allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
      />
    </div>
  );
}

/**
 * Opens a notebook in Google Colab.
 * github="user/repo/blob/main/notebooks/intro.ipynb" opens a notebook stored on GitHub;
 * href="https://colab.research.google.com/drive/..." opens any Colab link.
 */
export function ColabButton({
  github,
  href,
  label = "Open in Colab",
  children,
}: {
  github?: string;
  href?: string;
  label?: string;
  children?: ReactNode;
}) {
  const url = href ?? (github ? `https://colab.research.google.com/github/${github}` : "https://colab.research.google.com/");
  return (
    <div className="not-prose my-6 flex flex-wrap items-center gap-4 rounded-xl border border-border bg-panel/70 px-5 py-4">
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 rounded-lg bg-[#f9ab00] px-4 py-2 text-sm font-semibold text-black hover:brightness-110"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
          <path fill="#e8710a" d="M4.5 12a4.5 4.5 0 0 1 7.7-3.2l-2 2a1.7 1.7 0 1 0 0 2.4l2 2A4.5 4.5 0 0 1 4.5 12z" />
          <path fill="#000" d="M19.5 12a4.5 4.5 0 0 0-7.7-3.2l2 2a1.7 1.7 0 1 1 0 2.4l-2 2a4.5 4.5 0 0 0 7.7-3.2z" />
        </svg>
        {label}
      </a>
      {children && <div className="text-sm text-foreground/70">{children}</div>}
    </div>
  );
}
