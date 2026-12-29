const { chromium } = require("@playwright/test");

// A limited text-contrast check, not a complete accessibility audit.
// Original project artwork and illustrative collage images are outside its scope.
(async () => {
  const browser = await chromium.launch();
  let failures = 0;
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce" });
    for (const theme of ["light", "dark"]) {
      await page.addInitScript(theme => localStorage.setItem("fieldwork:theme", theme), theme);
      for (const path of ["/", "/projects", "/people", "/live", "/workspace/morrow", "/projects/new", "/deploy", "/live/receipt/1"]) {
        await page.goto(`http://127.0.0.1:3000${path}`, { waitUntil: "networkidle" });
        const issues = await page.evaluate(() => {
          const parse = color => { const values = color.match(/[\d.]+/g)?.map(Number); return values ? [values[0], values[1], values[2], values[3] ?? 1] : [0, 0, 0, 0]; };
          const blend = (front, back) => [0, 1, 2].map(index => front[index] * front[3] + back[index] * (1 - front[3])).concat([1]);
          const luminance = color => color.slice(0, 3).map(value => { value /= 255; return value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4; }).reduce((sum, value, index) => sum + value * [.2126, .7152, .0722][index], 0);
          const found = new Map();
          for (const element of document.querySelectorAll("main *,header *,footer *")) {
            if (element.closest(".project-art,.people-collage,svg,.skip-link,.preview-sidebar") || !element.getClientRects().length || !Array.from(element.childNodes).some(node => node.nodeType === 3 && node.textContent.trim())) continue;
            const style = getComputedStyle(element);
            if (style.visibility === "hidden" || +style.opacity < 1 || element.closest("[disabled]")) continue;
            const chain = [];
            for (let parent = element; parent; parent = parent.parentElement) chain.unshift(parent);
            let background = [255, 255, 255, 1];
            for (const parent of chain) background = blend(parse(getComputedStyle(parent).backgroundColor), background);
            const a = luminance(blend(parse(style.color), background));
            const b = luminance(background);
            const ratio = (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
            const large = parseFloat(style.fontSize) >= 24 || (parseFloat(style.fontSize) >= 18.66 && +style.fontWeight >= 700);
            if (ratio < (large ? 3 : 4.5) - .01) {
              const selector = element.className || element.parentElement.className;
              found.set(selector, { selector, text: element.textContent.trim().slice(0, 48), ratio: +ratio.toFixed(2) });
            }
          }
          return [...found.values()];
        });
        failures += issues.length;
        console.log(JSON.stringify({ theme, path, textContrastIssues: issues }));
      }
    }
  } finally { await browser.close(); }
  if (failures) throw new Error(`${failures} text contrast issues need review.`);
})().catch(error => { console.error(error.message); process.exitCode = 1; });
