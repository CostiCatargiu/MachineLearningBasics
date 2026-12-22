import type { ReactNode } from "react";

export function SectionHeading({ eyebrow, title, text, id, center = false }: { eyebrow: string; title: ReactNode; text?: ReactNode; id?: string; center?: boolean }) {
  return (
    <div className={center ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}>
      <p className="text-sm font-semibold tracking-wider text-accent-2 uppercase">{eyebrow}</p>
      <h2 id={id} className="mt-2 text-3xl font-bold tracking-tight text-balance md:text-4xl">
        {title}
      </h2>
      {text && <p className="mt-3 text-lg leading-relaxed text-foreground/70">{text}</p>}
    </div>
  );
}
