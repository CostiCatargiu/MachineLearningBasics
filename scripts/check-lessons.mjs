// Checks lessons in a real browser (Microsoft Edge) against a running site:
//   - every <CodeCell> runs without a Python error
//   - every <Exercise>: the solution passes all tests, and the starter code does not
//   - no broken math (KaTeX errors) and no page errors
//
// Usage (with the site running, for example through start.bat):
//   node scripts/check-lessons.mjs                 all lessons
//   node scripts/check-lessons.mjs the-neuron      one or more lessons by slug
//   BASE_URL=http://localhost:3001 node scripts/check-lessons.mjs
import { chromium } from "playwright-core";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const RUN_TIMEOUT = 240_000;
const PAGE_TIMEOUT = 120_000;

let slugs = process.argv.slice(2);
if (!slugs.length) {
  const { lessons } = await (await fetch(`${BASE}/api/lessons`)).json();
  slugs = lessons.map((l) => l.slug);
}

const browser = await chromium.launch({ channel: "msedge", headless: true });
const context = await browser.newContext({ viewport: { width: 1400, height: 1000 } });
const page = await context.newPage();
page.setDefaultNavigationTimeout(PAGE_TIMEOUT);
page.on("dialog", (d) => d.accept());
const pageErrors = [];
page.on("pageerror", (e) => pageErrors.push(e.message));

let failures = 0;
const fail = (msg) => {
  failures++;
  console.log(`  ✗ ${msg}`);
};
const ok = (msg) => console.log(`  ✓ ${msg}`);

async function waitForRun(root, before) {
  await page.waitForFunction(
    ([el, n]) => Number(el.getAttribute("data-runs")) > n,
    [await root.elementHandle(), before],
    { timeout: RUN_TIMEOUT },
  );
}

for (const slug of slugs) {
  console.log(`\n${slug}`);
  pageErrors.length = 0;
  const res = await page.goto(`${BASE}/lessons/${slug}`);
  if (!res || res.status() !== 200) {
    fail(`page returned ${res?.status()}`);
    continue;
  }
  await page.locator("article, .border-dashed").first().waitFor({ timeout: 60_000 });
  if (!(await page.locator("article").count())) {
    console.log("  - lesson not written yet");
    continue;
  }

  const katexErrors = await page.locator("article .katex-error").count();
  if (katexErrors) fail(`${katexErrors} math formula(s) failed to render`);
  else ok("math renders");

  const cells = page.locator("[data-codecell]");
  const nCells = await cells.count();
  for (let i = 0; i < nCells; i++) {
    const cell = cells.nth(i);
    await cell.scrollIntoViewIfNeeded();
    const before = Number(await cell.getAttribute("data-runs"));
    await cell.getByRole("button", { name: "▶ Run" }).click();
    try {
      await waitForRun(cell, before);
    } catch {
      fail(`code cell ${i + 1}: did not finish within ${RUN_TIMEOUT / 1000}s`);
      continue;
    }
    const err = cell.locator("[data-error]");
    if (await err.count()) fail(`code cell ${i + 1}: ${(await err.innerText()).split("\n").slice(-1)[0]}`);
    else ok(`code cell ${i + 1} runs (${await cell.locator('img[alt^="Plot"]').count()} plot(s))`);
  }

  const exercises = page.locator("[data-exercise]");
  const nEx = await exercises.count();
  for (let i = 0; i < nEx; i++) {
    const ex = exercises.nth(i);
    const id = await ex.getAttribute("data-exercise");
    await ex.scrollIntoViewIfNeeded();

    // 1. The starter code must not pass.
    let before = Number(await ex.getAttribute("data-runs"));
    await ex.getByRole("button", { name: "✓ Run & check" }).click();
    try {
      await waitForRun(ex, before);
    } catch {
      fail(`exercise ${id}: starter run timed out`);
      continue;
    }
    const starterFails = await ex.locator('[data-test="fail"]').count();
    if (starterFails) ok(`exercise ${id}: starter code fails ${starterFails} test(s), as it should`);
    else fail(`exercise ${id}: the starter code already passes all tests`);

    // 2. The solution must pass every test.
    const showBtn = ex.getByRole("button", { name: "Show solution" });
    if (!(await showBtn.count())) {
      fail(`exercise ${id}: has no <Solution>`);
      continue;
    }
    await showBtn.click();
    await ex.getByRole("button", { name: "Copy the solution into the editor" }).click();
    before = Number(await ex.getAttribute("data-runs"));
    await ex.getByRole("button", { name: "✓ Run & check" }).click();
    try {
      await waitForRun(ex, before);
    } catch {
      fail(`exercise ${id}: solution run timed out`);
      continue;
    }
    const failed = ex.locator('[data-test="fail"]');
    const passedN = await ex.locator('[data-test="pass"]').count();
    if (await failed.count()) {
      const msgs = await failed.allInnerTexts();
      fail(`exercise ${id}: the solution fails ${msgs.length} test(s): ${msgs.map((m) => m.replace(/\s+/g, " ")).join(" | ")}`);
    } else if (passedN === 0) fail(`exercise ${id}: no tests ran`);
    else ok(`exercise ${id}: solution passes all ${passedN} tests`);
  }

  const quizzes = await page.locator("article >> text=Check yourself").count();
  console.log(`  · ${nCells} code cell(s), ${nEx} exercise(s), ${quizzes} quiz(zes)`);
  for (const e of pageErrors) fail(`page error: ${e}`);
}

await browser.close();
console.log(failures ? `\n${failures} problem(s) found.` : "\nAll checks passed.");
process.exit(failures ? 1 : 0);
