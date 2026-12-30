import { test, expect, type Page } from "@playwright/test";
import { existsSync, readFileSync } from "node:fs";
import { decodeFunctionData, encodeFunctionResult, type Hex } from "viem";
import { escrowAbi, tokenAbi } from "../src/lib/chain";

// Isolated fixtures only: never use a real wallet, login, database write, or transaction.
const env = existsSync(".env.local") ? readFileSync(".env.local", "utf8") : "";
const setting = (name: string) => process.env[name] || env.match(new RegExp(`^${name}\\s*=\\s*["']?([^\\s"']+)`, "m"))?.[1];
const origin = setting("NEXT_PUBLIC_SUPABASE_URL") ? new URL(setting("NEXT_PUBLIC_SUPABASE_URL")!).origin : "";
const contract = setting("NEXT_PUBLIC_ESCROW_ADDRESS") || "";
const rpc = setting("NEXT_PUBLIC_BASE_RPC_URL") || "https://sepolia.base.org";
const clientAddress = "0x1000000000000000000000000000000000000001";
const professionalAddress = "0x2000000000000000000000000000000000000002";
const reviewerAddress = "0x3000000000000000000000000000000000000003";
const clientId = "00000000-0000-4000-8000-000000000001";
const professionalId = "00000000-0000-4000-8000-000000000002";
const brief = { id: "00000000-0000-4000-8000-000000000003", owner_id: clientId, title: "Selected project for isolated agreement checks", description: "Build a responsive project page with desktop and mobile layouts, readable text, and working navigation.", category: "Development", amount: 125.5, skills: ["React"], status: "selected", selected_user_id: professionalId };
const application = { id: "00000000-0000-4000-8000-000000000004", brief_id: brief.id, member_id: professionalId, introduction: "An isolated application from the selected professional.", proposed_wallet: professionalAddress, status: "selected" };
const historyKey = `fieldwork:recent:84532:${contract.toLowerCase()}`;

async function setup(page: Page, options: { professional?: boolean; legacy?: boolean; blockedStorage?: boolean } = {}) {
  const address = options.professional ? professionalAddress : clientAddress;
  const id = options.professional ? professionalId : clientId;
  const subject = `web3:ethereum:${address}`;
  const user = { id, aud: "authenticated", role: "authenticated", app_metadata: {}, user_metadata: {}, created_at: "2026-01-01T00:00:00Z", identities: [{ id: subject, identity_id: id, user_id: id, provider: "web3", identity_data: { sub: subject } }] };
  const session = { user, access_token: `${Buffer.from(JSON.stringify({ alg: "none", typ: "JWT" })).toString("base64url")}.${Buffer.from(JSON.stringify({ sub: id, aud: "authenticated", exp: Math.floor(Date.now() / 1000) + 3600 })).toString("base64url")}.fixture`, refresh_token: "not-a-real-token", token_type: "bearer", expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600 };
  const writes: string[] = [];
  const sourceReads: string[] = [];
  let agreementReads = 0;
  let selected = true;
  let failId = "";
  let holdBrief = false;
  let heldBriefs = 0;
  let releaseBrief = () => {};
  const briefGate = new Promise<void>(resolve => { releaseBrief = resolve; });
  await page.exposeBinding("unexpectedAgreementWrite", (_source, method: string) => { writes.push(method); throw new Error("This read-only fixture does not permit wallet writes"); });
  await page.addInitScript(({ address, key, session, contract, legacy, blockedStorage }) => {
    localStorage.setItem(key, JSON.stringify(session));
    if (legacy) {
      localStorage.setItem(`fieldwork:terms:${contract}:2`, "{}");
      localStorage.setItem("fieldwork:terms:0x4000000000000000000000000000000000000004:999", "{}");
      localStorage.setItem("fieldwork:recent:84532:0x4000000000000000000000000000000000000004", JSON.stringify({ version: 1, ids: ["999"] }));
    }
    if (blockedStorage) {
      const original = Storage.prototype.setItem;
      Storage.prototype.setItem = function(key, value) { if (key.startsWith("fieldwork:recent:")) throw new DOMException("Fixture quota", "QuotaExceededError"); return original.call(this, key, value); };
    }
    let active = address;
    const listeners = new Map<string, (...args: unknown[]) => void>();
    const provider = {
      request: async ({ method }: { method: string }) => {
        if (method === "eth_requestAccounts" || method === "eth_accounts") return [active];
        if (method === "eth_chainId") return "0x14a34";
        if (method === "wallet_switchEthereumChain") return null;
        return (window as unknown as { unexpectedAgreementWrite: (method: string) => Promise<never> }).unexpectedAgreementWrite(method);
      },
      on: (event: string, listener: (...args: unknown[]) => void) => listeners.set(event, listener),
      removeListener: (event: string) => listeners.delete(event)
    };
    window.addEventListener("eip6963:requestProvider", () => window.dispatchEvent(new CustomEvent("eip6963:announceProvider", { detail: { info: { uuid: "agreement-tools-fixture", name: "Rabby fixture" }, provider } })));
    window.addEventListener("fixture-account-change", event => { active = (event as CustomEvent<string>).detail; listeners.get("accountsChanged")?.([active]); });
  }, { address, key: `sb-${new URL(origin).hostname.split(".")[0]}-auth-token`, session, contract, legacy: options.legacy || false, blockedStorage: options.blockedStorage || false });
  await page.route(`${origin}/**`, async route => {
    const url = new URL(route.request().url());
    const method = route.request().method();
    if (method === "OPTIONS") return route.fulfill({ status: 204, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*" } });
    if (url.pathname === "/auth/v1/user") return route.fulfill({ json: user });
    if (url.pathname === "/auth/v1/logout") return route.fulfill({ json: {} });
    if (method !== "GET") { writes.push(url.pathname); return route.fulfill({ status: 500, json: { message: "Unexpected fixture write" } }); }
    if (url.pathname === "/rest/v1/profiles") return route.fulfill({ json: [] });
    if (url.pathname === "/rest/v1/briefs") {
      const value = { ...brief, status: selected ? "selected" : "open", selected_user_id: selected ? professionalId : null };
      if (url.searchParams.has("id")) { sourceReads.push("brief"); if (holdBrief) { heldBriefs++; await briefGate; } return route.fulfill({ json: value }); }
      return route.fulfill({ json: [value] });
    }
    if (url.pathname === "/rest/v1/work_requests") {
      if (url.searchParams.has("member_id")) { sourceReads.push("application"); return route.fulfill({ json: application }); }
      return route.fulfill({ json: [application] });
    }
    return route.fulfill({ status: 500, json: { message: "Unexpected fixture read" } });
  });
  await page.route(`${new URL(rpc).origin}/**`, async route => {
    const body = route.request().postDataJSON();
    const answer = (request: { id: number; method: string; params?: Array<{ to: string; data: Hex }> }) => {
      const ok = (result: unknown) => ({ jsonrpc: "2.0", id: request.id, result });
      if (request.method === "eth_chainId") return ok("0x14a34");
      if (request.method === "eth_call") {
        const tx = request.params![0];
        if (tx.to.toLowerCase() !== contract.toLowerCase()) return ok(encodeFunctionResult({ abi: tokenAbi, functionName: "balanceOf", result: 10000n * 10n ** 18n }));
        const call = decodeFunctionData({ abi: escrowAbi, data: tx.data });
        if (call.functionName === "cancellations") return ok(encodeFunctionResult({ abi: escrowAbi, functionName: "cancellations", result: ["0x0000000000000000000000000000000000000000", 0n] }));
        if (call.functionName === "getAgreement") {
          agreementReads++;
          const id = String(call.args[0]);
          if (!["1", "2"].includes(id) || failId === id) return { jsonrpc: "2.0", id: request.id, error: { code: -32000, message: "Fixture record unavailable" } };
          return ok(encodeFunctionResult({ abi: escrowAbi, functionName: "getAgreement", result: { client: clientAddress, professional: professionalAddress, reviewer: reviewerAddress, amount: 100n * 10n ** 18n, dueAt: 1800000000n, reviewWindow: 172800n, disputeWindow: 604800n, submittedAt: 1790000000n, disputedAt: id === "2" ? 1790000100n : 0n, termsHash: `0x${"a".repeat(64)}`, evidenceHash: `0x${"b".repeat(64)}`, state: id === "1" ? 5 : 6 } }));
        }
      }
      return { jsonrpc: "2.0", id: request.id, error: { code: -32601, message: "Unexpected fixture RPC" } };
    };
    return route.fulfill({ json: Array.isArray(body) ? body.map(answer) : answer(body) });
  });
  await page.goto("/live");
  await expect(page.locator(".community-account")).toContainText(address);
  return { writes, sourceReads, agreementReads: () => agreementReads, unselect: () => { selected = false; }, fail: (id: string) => { failId = id; }, holdBrief: () => { holdBrief = true; }, heldBriefs: () => heldBriefs, releaseBrief };
}
async function openAgreement(page: Page, id: string) {
  await page.getByRole("button", { name: "Read & manage", exact: true }).click();
  await page.getByLabel("Agreement ID", { exact: true }).fill(id);
  await page.getByRole("button", { name: "Read contract state", exact: false }).click();
}
async function showRecent(page: Page) {
  const toggle = page.getByRole("button", { name: "Recent agreements", exact: true });
  if (await toggle.getAttribute("aria-expanded") === "false") await toggle.click();
}
test.beforeEach(({ baseURL }) => {
  test.skip(!origin || !contract, "Local public integration configuration is needed for interception.");
  test.skip(!/^http:\/\/(127\.0\.0\.1|localhost):/.test(baseURL || ""), "Fixtures must only run against the local app.");
});

test("the owner prepares a selected application without submitting a transaction", async ({ page }) => {
  const fixture = await setup(page);
  await page.getByRole("button", { name: "Connect a wallet", exact: true }).click();
  await page.getByRole("button", { name: "Live community", exact: true }).click();
  await page.getByRole("button", { name: "Prepare agreement", exact: true }).click();
  const form = page.locator(".agreement-create-form");
  await expect(form.getByRole("heading", { name: brief.title, exact: true })).toBeVisible();
  await expect(page.getByLabel("Professional’s Ethereum address", { exact: true })).toHaveValue(professionalAddress);
  await expect(page.getByLabel("Amount · FIELDTEST", { exact: true })).toHaveValue("125.50");
  await expect(page.getByLabel("Deliverable and acceptance criteria", { exact: true })).toHaveValue(brief.description);
  await expect(page.getByLabel("Agreed reviewer’s Ethereum address", { exact: true })).toHaveValue("");
  await expect(form.getByRole("checkbox", { name: "I have confirmed the payment address shown above with the professional.", exact: true })).not.toBeChecked();
  expect(fixture.sourceReads).toEqual(["brief", "application"]);
  expect(fixture.writes).toEqual([]);
  await form.screenshot({ path: "test-results/prepared-agreement.png" });
  await page.setViewportSize({ width: 320, height: 812 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
});

test("preparation rejects a selection that changed after the board was displayed", async ({ page }) => {
  const fixture = await setup(page);
  await page.getByRole("button", { name: "Connect a wallet", exact: true }).click();
  await page.getByRole("button", { name: "Live community", exact: true }).click();
  await expect(page.getByRole("button", { name: "Prepare agreement", exact: true })).toBeVisible();
  fixture.unselect();
  await page.getByRole("button", { name: "Prepare agreement", exact: true }).click();
  await expect(page.locator(".form-error")).toContainText("Only the owner of a brief with a selected collaborator");
  await expect(page.locator(".agreement-create-form")).toHaveCount(0);
  expect(fixture.writes).toEqual([]);
});

test("the selected professional cannot prepare the client's agreement", async ({ page }) => {
  await setup(page, { professional: true });
  await page.getByRole("button", { name: "Live community", exact: true }).click();
  await expect(page.getByRole("heading", { name: brief.title, exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Prepare agreement", exact: true })).toHaveCount(0);
});

test("switching wallets while preparation is pending cannot open the previous client's draft", async ({ page }) => {
  const fixture = await setup(page);
  await page.getByRole("button", { name: "Connect a wallet", exact: true }).click();
  await page.getByRole("button", { name: "Live community", exact: true }).click();
  fixture.holdBrief();
  await page.getByRole("button", { name: "Prepare agreement", exact: true }).click();
  await expect.poll(fixture.heldBriefs).toBe(1);
  await page.evaluate(address => window.dispatchEvent(new CustomEvent("fixture-account-change", { detail: address })), professionalAddress);
  fixture.releaseBrief();
  await expect(page.locator(".form-error")).toContainText("The connected account changed");
  await expect(page.locator(".agreement-create-form")).toHaveCount(0);
  expect(fixture.writes).toEqual([]);
});

test("recent agreements persist across reloads, recompute roles, and do not retain failed-read statuses", async ({ page }) => {
  const fixture = await setup(page);
  await page.getByRole("button", { name: "Connect a wallet", exact: true }).click();
  await openAgreement(page, "001");
  await showRecent(page);
  let row = page.getByRole("article", { name: "Recent agreement 1", exact: true });
  await expect(row).toContainText("Settled");
  await expect(row).toContainText("Your role: Client");
  await page.reload();
  await showRecent(page);
  row = page.getByRole("article", { name: "Recent agreement 1", exact: true });
  await expect(row).toContainText("Settled");
  await page.getByRole("button", { name: "Connect a wallet", exact: true }).click();
  await page.evaluate(address => window.dispatchEvent(new CustomEvent("fixture-account-change", { detail: address })), professionalAddress);
  await page.getByRole("button", { name: "Connect a wallet", exact: true }).click();
  await expect(row).toContainText("Your role: Professional");
  fixture.fail("1");
  await page.getByRole("button", { name: "Refresh recent agreements", exact: true }).click();
  await expect(row).toContainText("Could not read this record");
  await expect(row.getByText("Settled", { exact: true })).toHaveCount(0);
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)!).ids, historyKey)).toEqual(["1"]);
  expect(fixture.writes).toEqual([]);
});

test("existing saved terms import only IDs for the configured escrow", async ({ page }) => {
  await setup(page, { legacy: true });
  await showRecent(page);
  const row = page.getByRole("article", { name: "Recent agreement 2", exact: true });
  await expect(row).toContainText("Refunded");
  await page.locator(".recent-agreements").screenshot({ path: "test-results/recent-agreements.png" });
  await expect(page.getByRole("article", { name: "Recent agreement 999", exact: true })).toHaveCount(0);
  await page.setViewportSize({ width: 320, height: 812 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
});

test("a storage failure preserves the verified recent record for the current page session", async ({ page }) => {
  await setup(page, { blockedStorage: true });
  await openAgreement(page, "1");
  await showRecent(page);
  await expect(page.getByRole("article", { name: "Recent agreement 1", exact: true })).toContainText("Settled");
  await expect(page.locator(".recent-storage-warning")).toContainText("until you close this page");
});

test("recent agreements stay collapsed without RPC reads and are checked again when reopened", async ({ page }) => {
  const fixture = await setup(page, { legacy: true });
  const toggle = page.getByRole("button", { name: "Recent agreements", exact: true });
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(toggle).toContainText("1");
  await expect(page.getByRole("article", { name: "Recent agreement 2", exact: true })).toHaveCount(0);
  expect(fixture.agreementReads()).toBe(0);
  await page.locator(".recent-agreements").screenshot({ path: "test-results/recent-collapsed.png" });
  await toggle.focus(); await page.keyboard.press("Enter");
  const row = page.getByRole("article", { name: "Recent agreement 2", exact: true });
  await expect(row).toContainText("Refunded");
  await toggle.click();
  await expect(row).toHaveCount(0);
  fixture.fail("2");
  await toggle.click();
  await expect(row).toContainText("Could not read this record");
  await expect(row.getByText("Refunded", { exact: true })).toHaveCount(0);
  expect(fixture.writes).toEqual([]);
});
