const assert = require("node:assert/strict");
const fs = require("node:fs");
const { chromium } = require("@playwright/test");

// Read-only production check in a fresh browser without a wallet or login.
// No fixture data, signatures, account creation, or transaction submission.
const site = "https://fieldwork-platform.vercel.app";
const escrow = "0x0a25c6f6d3fba9b830153beb93aa30653bda1225";
async function main() {
  fs.mkdirSync("docs/screenshots", { recursive: true });
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    for (const test of [
      { id: 1, state: "Settled", professional: "100", refund: "0", reason: "client-approved", screenshot: "testnet-payout" },
      { id: 2, state: "Refunded", professional: "0", refund: "100", reason: "reviewer-resolved", screenshot: "testnet-refund" }
    ]) {
      await page.setViewportSize({ width: 1440, height: 1100 });
      const response = await page.goto(`${site}/live/receipt/${test.id}`, { waitUntil: "domcontentloaded" });
      assert.equal(response.status(), 200);
      await page.waitForFunction(() => document.querySelector(".receipt-amount") || document.querySelector(".receipt .form-error"), undefined, { timeout: 45000 });
      const failure = page.locator(".receipt .form-error");
      if (await failure.count()) throw new Error(`Receipt ${test.id}: ${await failure.innerText()}`);
      const row = label => page.locator(".receipt .sheet-row").filter({ has: page.locator("span", { hasText: new RegExp(`^${label}$`) }) });
      assert.equal(await row("Contract status").locator("strong").innerText(), test.state);
      assert.equal(await row("Committed deposit").locator("strong").innerText(), "100 FIELDTEST");
      assert.equal((await page.locator(".receipt-amount").innerText()).replace(/\s+/g, " ").trim(), `${test.professional} FIELDTEST to professional`);
      assert.equal(await row("Returned to client").locator("span").last().innerText(), `${test.refund} FIELDTEST`);
      assert.equal(await row("Settlement route").locator("span").last().innerText(), test.reason);
      assert.ok((await page.locator(".receipt").innerText()).toLowerCase().includes(escrow));
      assert.equal(await page.evaluate(() => Boolean(window.ethereum)), false);
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({ path: `docs/screenshots/${test.screenshot}.png`, fullPage: true });
      await page.setViewportSize({ width: 375, height: 812 });
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `Receipt ${test.id} overflows on mobile`);
      console.log(JSON.stringify({ receipt: test.id, state: test.state, professionalFIELDTEST: test.professional, clientRefundFIELDTEST: test.refund, walletRequired: false, mobileOverflow: false, passed: true }));
    }
    assert.deepEqual(errors, [], "Public receipts must not throw browser errors");
  } finally { await browser.close(); }
}
main().catch(error => { console.error("Public demo check failed:", error.message); process.exitCode = 1; });
