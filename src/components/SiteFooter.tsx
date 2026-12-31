import { STATIC_SITE } from "@/lib/site";
import Link from "next/link";
import { lessons, modules } from "@/content/lessons";

export function SiteFooter() {
  return (
    <footer className="mt-10 border-t border-border/60 bg-panel/40">
      <div className="mx-auto grid max-w-[1720px] gap-10 px-4 py-12 sm:px-6 md:grid-cols-2 xl:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div>
          <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-accent to-accent-2 text-sm font-bold text-white">ML</span>
            Learn ML
          </Link>
          <p className="mt-3 max-w-sm text-sm text-foreground/60">
            A free, interactive introduction to machine learning, computer vision and language models. Demos, Python in the
            browser, and exercises that check your work.
          </p>
        </div>
        <div>
          <p className="mb-3 text-xs font-semibold tracking-wider text-foreground/50 uppercase">Modules</p>
          <ul className="space-y-2 text-sm">
            {modules.map((m) => {
              const first = lessons.find((l) => l.module === m.id)!;
              return (
                <li key={m.id}>
                  <Link href={`/lessons/${first.slug}`} className="flex items-center gap-2 text-foreground/70 hover:text-foreground">
                    <span className="h-2 w-2 rounded-full" style={{ background: m.color }} />
                    {m.title}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
        <div>
          <p className="mb-3 text-xs font-semibold tracking-wider text-foreground/50 uppercase">Explore</p>
          <ul className="space-y-2 text-sm text-foreground/70">
            <li>
              <Link href="/guide" className="hover:text-foreground">
                How to use this site
              </Link>
            </li>
            <li>
              <Link href="/lessons" className="hover:text-foreground">
                All {lessons.length} lessons
              </Link>
            </li>
            <li>
              <Link href="/history" className="hover:text-foreground">
                History of AI
              </Link>
            </li>
            <li>
              <Link href="/playground" className="hover:text-foreground">
                Playground
              </Link>
            </li>
            <li>
              <Link href="/glossary" className="hover:text-foreground">
                Glossary
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <p className="mb-3 text-xs font-semibold tracking-wider text-foreground/50 uppercase">Your learning</p>
          <ul className="space-y-2 text-sm text-foreground/70">
            <li>
              <Link href="/account" className="hover:text-foreground">
                My progress
              </Link>
            </li>
            {!STATIC_SITE && (
              <li>
                <Link href="/login" className="hover:text-foreground">
                  Sign in or create a free account
                </Link>
              </li>
            )}
          </ul>
        </div>
      </div>
      <div className="border-t border-border/60 py-5 text-center text-xs text-foreground/45">
        Learn ML · free and open to everyone · Python runs in your browser
      </div>
    </footer>
  );
}
