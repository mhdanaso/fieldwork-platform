const { chromium } = require("@playwright/test");
const fs = require("node:fs");
(async () => {
  fs.mkdirSync("docs/screenshots", { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1, colorScheme: "light", reducedMotion: "reduce" });
  const errors = [];
  const screenshotOptions = { fullPage: true, animations: "disabled", style: "nextjs-portal { display: none !important; }" };
  page.on("pageerror", error => errors.push(error.message));
  for (const [name, path] of [["home-desktop", "/"], ["project-board", "/projects"], ["project-room", "/workspace/morrow"]]) {
    await page.goto(`http://127.0.0.1:3000${path}`, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `docs/screenshots/${name}.png`, ...screenshotOptions, fullPage: name !== "home-desktop" });
    console.log(`${name}: ${await page.title()}`);
  }
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("http://127.0.0.1:3000", { waitUntil: "networkidle" });
  await page.screenshot({ path: "docs/screenshots/home-dark.png", ...screenshotOptions, fullPage: false });
  await page.emulateMedia({ colorScheme: "light" });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("http://127.0.0.1:3000", { waitUntil: "networkidle" });
  await page.screenshot({ path: "docs/screenshots/home-mobile.png", ...screenshotOptions });
  await page.getByRole("button", { name: "Open navigation", exact: true }).click();
  await page.getByRole("dialog").waitFor();
  await page.screenshot({ path: "docs/screenshots/mobile-navigation.png", ...screenshotOptions, fullPage: false });
  console.log(JSON.stringify({ browserErrors: errors }));
  await browser.close();
  if (errors.length) throw new Error("The visual check encountered browser errors.");
})().catch(error => { console.error(error); process.exitCode = 1; });
