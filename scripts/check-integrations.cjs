const fs = require("node:fs");

// Read local configuration without printing any key or token values.
if (fs.existsSync(".env.local")) process.loadEnvFile(".env.local");
const root = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
async function main() {
  if (!root || !key) throw new Error("Set the two public Supabase values in .env.local first.");
  const url = new URL(root);
  if (url.protocol !== "https:") throw new Error("Use the HTTPS Supabase project URL.");
  const headers = { apikey: key };
  let failed = false;
  for (const table of ["profiles", "briefs", "work_requests"]) {
    const response = await fetch(`${url.origin}/rest/v1/${table}?select=id&limit=1`, { headers, signal: AbortSignal.timeout(20000) });
    const result = await response.json();
    const expectedPrivate = table === "work_requests";
    const passed = expectedPrivate ? [401, 403].includes(response.status) && result.code === "42501" : response.ok && Array.isArray(result);
    if (!passed) failed = true;
    console.log(JSON.stringify({ check: table, status: response.status, expected: expectedPrivate ? "Anonymous access denied" : "Public read allowed", passed, ...(response.ok && Array.isArray(result) ? { returnedRows: result.length } : { errorCode: result.code || null }) }));
  }
  const response = await fetch(`${url.origin}/auth/v1/settings`, { headers, signal: AbortSignal.timeout(20000) });
  const settings = await response.json();
  const entries = Object.entries(settings.external || {}).filter(([name]) => /ethereum|web3/i.test(name));
  console.log(JSON.stringify({ check: "wallet-auth-settings", status: response.status, providers: Object.fromEntries(entries), note: "A real sign-in is still required to validate wallet authentication." }));
  if (!response.ok) failed = true;
  if (process.argv[2]) {
    const site = new URL(process.argv[2]);
    if (site.protocol !== "https:") throw new Error("Use the HTTPS production URL.");
    const { chromium } = require("@playwright/test");
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage();
      await page.goto(`${site.origin}/live`, { waitUntil: "networkidle" });
      const row = page.locator(".config-list li").filter({ hasText: "Community database" });
      const configured = /Configured/.test(await row.innerText());
      if (!configured) failed = true;
      console.log(JSON.stringify({ check: "production-database-config", passed: configured }));
      if (configured) {
        const [briefResponse] = await Promise.all([
          page.waitForResponse(r => new URL(r.url()).pathname === "/rest/v1/briefs", { timeout: 20000 }),
          page.getByRole("button", { name: "Live community", exact: true }).click()
        ]);
        const correctProject = new URL(briefResponse.url()).origin === url.origin;
        const passed = briefResponse.ok() && correctProject;
        if (!passed) failed = true;
        console.log(JSON.stringify({ check: "production-community-read", status: briefResponse.status(), correctProject, passed }));
      }
    } finally { await browser.close(); }
  }
  if (failed) process.exitCode = 1;
}
main().catch(error => { console.error("Integration check failed:", error.message); process.exitCode = 1; });
