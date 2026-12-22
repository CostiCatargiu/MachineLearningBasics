// Screenshots for visual review: node scripts/screenshot.mjs <path> <out.png> [light] [width] [selector-to-scroll-to]
import { chromium } from "playwright-core";

const [path = "/", out = "shot.png", theme = "dark", width = "1400", selector] = process.argv.slice(2);
const browser = await chromium.launch({ channel: "msedge", headless: true });
const context = await browser.newContext({ viewport: { width: Number(width), height: 1000 } });
await context.addInitScript((t) => localStorage.setItem("theme", t), theme);
const page = await context.newPage();
page.on("pageerror", (e) => console.log("[pageerror]", e.message));
await page.goto((process.env.BASE_URL ?? "http://localhost:3000") + path);
await page.waitForTimeout(2500);
if (selector) await page.locator(selector).first().scrollIntoViewIfNeeded();
await page.waitForTimeout(500);
await page.screenshot({ path: out, fullPage: !selector });
await browser.close();
console.log("saved", out);
