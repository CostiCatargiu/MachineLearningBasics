/**
 * The lesson article that is on screen. The router keeps earlier pages mounted but hidden,
 * so `document.querySelector("article")` can return a lesson the reader left long ago.
 * Start from an element of the current page when there is one, else take the visible article.
 */
export function currentLessonArticle(from?: Element | null): HTMLElement | null {
  const grid = from?.closest("[data-lesson-grid]");
  const own = grid?.querySelector<HTMLElement>("article.lesson-article");
  if (own) return own;
  const all = Array.from(document.querySelectorAll<HTMLElement>("article.lesson-article"));
  return all.find((a) => a.offsetParent !== null) ?? null;
}

/** Id of the last heading whose top has passed `offset` pixels from the top of the window. */
export function headingOnScreen(els: HTMLElement[], offset = 130): string {
  let id = "";
  for (const el of els) {
    if (el.getBoundingClientRect().top < offset) id = el.id;
    else break;
  }
  return id || els[0]?.id || "";
}
