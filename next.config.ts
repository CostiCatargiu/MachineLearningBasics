import type { NextConfig } from "next";
import createMDX from "@next/mdx";

// GITHUB_PAGES=true builds the static version for GitHub Pages into out/ (see docs/GITHUB-PAGES.md).
// That version has no server, so files called *.server.ts(x) (accounts, instructor pages, API) are left out,
// and files called *.static.ts take their place where one exists.
const pages = process.env.GITHUB_PAGES === "true";
const basePath = pages ? (process.env.PAGES_BASE_PATH ?? "").replace(/\/+$/, "") : "";
const common = ["js", "jsx", "md", "mdx", "ts", "tsx"];

const nextConfig: NextConfig = {
  ...(pages
    ? { output: "export", trailingSlash: true, basePath, pageExtensions: ["static.ts", ...common] }
    : // both are not supported by the static export
      { cacheComponents: true, partialPrefetching: true, pageExtensions: ["server.ts", "server.tsx", ...common] }),
  env: { NEXT_PUBLIC_STATIC_SITE: pages ? "1" : "", NEXT_PUBLIC_BASE_PATH: basePath },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

// Turbopack needs the plugins as names, not imported functions.
// rehype-slug gives every heading an id, used by the table of contents and search.
const withMDX = createMDX({
  options: {
    remarkPlugins: ["remark-gfm", "remark-math"],
    rehypePlugins: ["rehype-slug", ["rehype-katex", { strict: false }]],
  },
});

export default withMDX(nextConfig);
