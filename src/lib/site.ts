// Where the site runs. Both values are set in next.config.ts when the site is built.

/** The static build (GitHub Pages) has no server: no accounts, no feedback box, progress stays in this browser. */
export const STATIC_SITE = process.env.NEXT_PUBLIC_STATIC_SITE === "1";

/** The folder of the site, for example "/MachineLearningBasics" on GitHub Pages. Empty when the site has its own address. */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** The address of a file from public/. Next.js adds the folder only in <Link>, so every fetch, worker, <img> and <a> needs this. */
export const asset = (path: string) => (path.startsWith("/") && !path.startsWith("//") ? BASE_PATH + path : path);

/** The address of a page in a plain <a>. The static build stores each page as a folder, so its address ends in a slash. */
export function pageHref(href: string) {
  if (!href.startsWith("/") || href.startsWith("//")) return href;
  if (!STATIC_SITE) return BASE_PATH + href;
  const [, page, rest] = /^([^?#]*)(.*)$/.exec(href)!;
  return BASE_PATH + (page.endsWith("/") || /\.\w+$/.test(page) ? page : `${page}/`) + rest;
}
