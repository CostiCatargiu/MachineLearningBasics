# The site on GitHub Pages

Every push to `main` builds a static version of the site and publishes it at
https://costicatargiu.github.io/MachineLearningBasics/

## Switch it on (once)

1. Push the project to GitHub. The workflow is in `.github/workflows/pages.yml`.
2. On GitHub, open the repository: **Settings**, **Pages**. Under **Build and deployment**, set **Source** to **GitHub Actions**.
3. Open the **Actions** tab, choose **Publish on GitHub Pages** and press **Run workflow**. A run that started before step 2 fails; that is normal.

A run takes a few minutes. Its page shows the address of the site when it is done.

## What is different from the site on your computer

GitHub Pages only hands out files; it runs no server.

| | On GitHub Pages | With `start.bat` |
|---|---|---|
| Lessons, demos, Playground, Python, detectors, search, glossary | yes, all of it runs in the browser | yes |
| Progress | saved in the browser of the visitor | also in the account |
| Accounts, class code, instructor dashboard | no | yes |
| "Was this lesson clear?" box | no | yes |
| "Open in Colab" | opens the notebook straight from GitHub (the repository must be public) | downloads the notebook |

The files `*.server.ts` and `*.server.tsx` in `src/app/` belong to the server and are left out of the static version. A file `*.static.ts` takes the place of a server file.

## Try it on your computer

```bash
npm run build:pages      # writes the static site to out/
npm run preview:pages    # http://localhost:3200/MachineLearningBasics/
```

`build:pages` removes `.next`, so the next `start.bat` builds the normal site again.

## Links in new code

The site lives in the folder `/MachineLearningBasics/`. `<Link>` and links in lessons know that. For everything else use `src/lib/site.ts`:

- `asset("/models/x.json")` for files from `public/` (in `fetch`, `new Worker`, `<img>`, `<image>`),
- `pageHref("/playground?tab=live")` for a page in a plain `<a>`.

## Another repository name or your own domain

The workflow asks GitHub for the folder, so a renamed repository or a custom domain (**Settings**, **Pages**, **Custom domain**) needs no change; run the workflow again. For the preview on your computer, set `PAGES_BASE_PATH`.

## If a run fails

| Message | What to do |
|---|---|
| "Get Pages site failed" in `configure-pages` | Step 2 above is missing |
| An error in `npm run build:pages` | Run the same command on your computer; it shows the same error |
| The site is old after a green run | Reload with Ctrl+F5; browsers keep pages for about ten minutes |
