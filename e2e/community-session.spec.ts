import { test, expect, type Page } from "@playwright/test";
import { existsSync, readFileSync } from "node:fs";
import { encodeFunctionData } from "viem";
import { escrowAbi, tokenAbi } from "../src/lib/chain";

// All wallet, authentication, database, and RPC calls are local fixtures.
// No actual signatures, community writes, or transactions are made.
const env = existsSync(".env.local") ? readFileSync(".env.local", "utf8") : "";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL || env.match(/^NEXT_PUBLIC_SUPABASE_URL\s*=\s*["']?([^\s"']+)/m)?.[1];
const origin = url ? new URL(url).origin : "";
const rpc = process.env.NEXT_PUBLIC_BASE_RPC_URL || env.match(/^NEXT_PUBLIC_BASE_RPC_URL\s*=\s*["']?([^\s"']+)/m)?.[1] || "https://sepolia.base.org";
const escrow = process.env.NEXT_PUBLIC_ESCROW_ADDRESS || env.match(/^NEXT_PUBLIC_ESCROW_ADDRESS\s*=\s*["']?([^\s"']+)/m)?.[1] || "";
const token = process.env.NEXT_PUBLIC_TOKEN_ADDRESS || env.match(/^NEXT_PUBLIC_TOKEN_ADDRESS\s*=\s*["']?([^\s"']+)/m)?.[1] || "";
const claimData = encodeFunctionData({ abi: tokenAbi, functionName: "claim" });
const tokenData = encodeFunctionData({ abi: escrowAbi, functionName: "token" });
const clientAddress = "0x1000000000000000000000000000000000000001";
const professionalAddress = "0x2000000000000000000000000000000000000002";
function actor(id: string, address: string) {
  const subject = `web3:ethereum:${address}`;
  return { id, aud: "authenticated", role: "authenticated", app_metadata: { provider: "web3" }, user_metadata: {}, created_at: "2026-01-01T00:00:00Z", identities: [{ id: subject, identity_id: id, provider_id: subject, user_id: id, provider: "web3", identity_data: { sub: subject, custom_claims: { chain: "ethereum", address } } }] };
}
const client = actor("00000000-0000-4000-8000-000000000001", clientAddress);
const professional = actor("00000000-0000-4000-8000-000000000002", professionalAddress);
const brief = { id: "00000000-0000-4000-8000-000000000003", owner_id: client.id, title: "Isolated community session test project", description: "An isolated test brief for the client and professional account-switch flow.", category: "Development", amount: 100, skills: ["React"], status: "open", selected_user_id: null };
const privateRequest = { id: "00000000-0000-4000-8000-000000000004", brief_id: brief.id, member_id: "00000000-0000-4000-8000-000000000005", introduction: "A private introduction visible only in the client fixture.", proposed_wallet: professionalAddress, status: "pending" };
function session(user: typeof client) {
  return { access_token: `${Buffer.from(JSON.stringify({ alg: "none", typ: "JWT" })).toString("base64url")}.${Buffer.from(JSON.stringify({ sub: user.id, aud: "authenticated", exp: Math.floor(Date.now() / 1000) + 3600 })).toString("base64url")}.isolated-fixture`, refresh_token: "not-a-real-refresh-token", token_type: "bearer", expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user };
}
async function setup(page: Page, wallet = professionalAddress) {
  let authenticated: typeof client | null = client;
  let logoutCount = 0;
  let signInCount = 0;
  let holdRequests = false;
  let heldReads = 0;
  let release = () => {};
  const gate = new Promise<void>(resolve => { release = resolve; });
  let holdClaim = false;
  let claimReads = 0;
  let walletWrites = 0;
  let releaseClaim = () => {};
  const claimGate = new Promise<void>(resolve => { releaseClaim = resolve; });
  await page.exposeBinding("fixtureWalletWrite", () => { walletWrites++; throw new Error("This fixture does not permit wallet writes"); });
  await page.addInitScript(({ key, value, wallet }) => {
    if (!sessionStorage.getItem("session-fixture-seeded")) { localStorage.setItem(key, JSON.stringify(value)); sessionStorage.setItem("session-fixture-seeded", "yes"); }
    let address = wallet;
    const listeners = new Map<string, (...args: unknown[]) => void>();
    const provider = {
      request: async ({ method }: { method: string }) => {
        if (method === "eth_accounts" || method === "eth_requestAccounts") return [address];
        if (method === "eth_chainId") return "0x14a34";
        if (method === "wallet_switchEthereumChain") return null;
        if (method === "personal_sign") return `0x${"1".repeat(130)}`;
        if (method === "eth_sendTransaction") return (window as unknown as { fixtureWalletWrite: () => Promise<never> }).fixtureWalletWrite();
        throw new Error(`Unexpected isolated wallet call: ${method}`);
      },
      on: (event: string, listener: (...args: unknown[]) => void) => listeners.set(event, listener),
      removeListener: (event: string) => listeners.delete(event)
    };
    window.addEventListener("eip6963:requestProvider", () => window.dispatchEvent(new CustomEvent("eip6963:announceProvider", { detail: { info: { uuid: "isolated-rabby-session", name: "Rabby fixture" }, provider } })));
    window.addEventListener("fixture-account-change", event => { address = (event as CustomEvent<string>).detail; listeners.get("accountsChanged")?.([address]); });
  }, { key: `sb-${new URL(origin).hostname.split(".")[0]}-auth-token`, value: session(client), wallet });
  await page.route(`${origin}/**`, async route => {
    const path = new URL(route.request().url()).pathname;
    const method = route.request().method();
    if (method === "OPTIONS") return route.fulfill({ status: 204, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*" } });
    if (path === "/auth/v1/user") return route.fulfill({ json: authenticated });
    if (path === "/auth/v1/logout") { logoutCount++; authenticated = null; return route.fulfill({ json: {} }); }
    if (path === "/auth/v1/token" && method === "POST") {
      expect(route.request().postDataJSON().message.toLowerCase()).toContain(professionalAddress);
      signInCount++; authenticated = professional; return route.fulfill({ json: session(professional) });
    }
    if (path === "/rest/v1/profiles") return route.fulfill({ json: [] });
    if (path === "/rest/v1/briefs") return route.fulfill({ json: [brief] });
    if (path === "/rest/v1/work_requests") {
      const result = authenticated?.id === client.id ? [privateRequest] : [];
      if (holdRequests) { heldReads++; await gate; }
      return route.fulfill({ json: result });
    }
    return route.fulfill({ status: 500, json: { message: "Unexpected isolated community request" } });
  });
  await page.route(`${new URL(rpc).origin}/**`, async route => {
    const body = route.request().postDataJSON();
    for (const request of Array.isArray(body) ? body : [body]) if (request.method === "eth_call" && request.params?.[0]?.to?.toLowerCase() === token.toLowerCase() && request.params?.[0]?.data === claimData) { claimReads++; if (holdClaim) await claimGate; }
    const answer = (request: { id: number; method: string; params?: Array<{ to: string; data: string }> }) => {
      const call = request.params?.[0];
      const result = request.method === "eth_chainId" ? "0x14a34" : call?.to?.toLowerCase() === escrow.toLowerCase() && call?.data === tokenData ? `0x${token.slice(2).padStart(64, "0")}` : call?.data === claimData ? "0x" : `0x${"0".repeat(64)}`;
      return { jsonrpc: "2.0", id: request.id, result };
    };
    return route.fulfill({ json: Array.isArray(body) ? body.map(answer) : answer(body) });
  });
  await page.goto("/live");
  await expect(page.locator(".community-account")).toContainText(clientAddress);
  return { logouts: () => logoutCount, signIns: () => signInCount, hold: () => { holdRequests = true; }, heldReads: () => heldReads, release, holdClaim: () => { holdClaim = true; }, claimReads: () => claimReads, releaseClaim, walletWrites: () => walletWrites };
}

test.beforeEach(({ baseURL }) => {
  test.skip(!origin, "Public local Supabase configuration is needed for interception.");
  test.skip(!/^http:\/\/(127\.0\.0\.1|localhost):/.test(baseURL || ""), "Fixtures may only run against the local app.");
});

test("connecting a different wallet clears a restored client session before professional sign-in", async ({ page }) => {
  const fixture = await setup(page);
  await page.getByRole("button", { name: "Live community", exact: true }).click();
  await expect(page.getByRole("button", { name: "View work requests", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Connect a wallet", exact: true }).click();
  await expect(page.getByRole("button", { name: "Sign in to community", exact: true })).toBeEnabled();
  await expect(page.getByRole("button", { name: "View work requests", exact: true })).toHaveCount(0);
  expect(fixture.logouts()).toBe(1);
  await page.getByRole("button", { name: "Sign in to community", exact: true }).click();
  await expect(page.locator(".community-account")).toContainText(professionalAddress);
  await expect(page.getByRole("button", { name: "Request this work", exact: true })).toBeVisible();
  expect(fixture.signIns()).toBe(1);
});

test("the navigation account menu signs out, clears wallet state and private views, and survives refresh", async ({ page }) => {
  const fixture = await setup(page, clientAddress);
  await page.getByRole("button", { name: "Connect a wallet", exact: true }).click();
  await page.getByRole("button", { name: "Work requests", exact: true }).click();
  await expect(page.getByText(privateRequest.introduction, { exact: true })).toBeVisible();
  const trigger = page.getByRole("button", { name: "Open account menu", exact: true });
  await trigger.click();
  await expect(page.getByRole("menu")).toBeVisible();
  await page.getByRole("menu").screenshot({ path: "test-results/account-menu-light.png" });
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("menuitem", { name: "Your profile", exact: false })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("menuitem", { name: "Sign out", exact: true })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("link", { name: "Sign in with wallet", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Connect a wallet", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Reconnect wallet", exact: true })).toHaveCount(0);
  await expect(page.getByText(privateRequest.introduction, { exact: true })).toHaveCount(0);
  await expect(page.getByText("Signed out of Fieldwork.", { exact: true })).toBeVisible();
  expect(fixture.logouts()).toBe(1);
  await page.reload();
  await expect(page.getByRole("link", { name: "Sign in with wallet", exact: true })).toBeVisible();
  await expect(page.locator(".community-account")).toHaveCount(0);
});

test("sign-out prevents a pending simulation from opening a later wallet transaction", async ({ page }) => {
  test.skip(!escrow || !token, "Local public contract configuration is required for interception.");
  const fixture = await setup(page, clientAddress);
  await page.getByRole("button", { name: "Connect a wallet", exact: true }).click();
  fixture.holdClaim();
  await page.getByRole("button", { name: "Claim free test tokens", exact: true }).click();
  await expect.poll(fixture.claimReads).toBe(1);
  await page.getByRole("button", { name: "Open account menu", exact: true }).click();
  await page.getByRole("menuitem", { name: "Sign out", exact: true }).click();
  await expect(page.getByRole("link", { name: "Sign in with wallet", exact: true })).toBeVisible();
  fixture.releaseClaim();
  await expect(page.locator(".form-error")).toContainText("Your account changed");
  expect(fixture.walletWrites()).toBe(0);
});

test("account changes immediately hide private requests and ignore a previous actor's delayed read", async ({ page }) => {
  const fixture = await setup(page, clientAddress);
  await page.getByRole("button", { name: "Connect a wallet", exact: true }).click();
  await page.getByRole("button", { name: "Live community", exact: true }).click();
  await page.getByRole("button", { name: "Work requests", exact: true }).click();
  await expect(page.getByText(privateRequest.introduction, { exact: true })).toBeVisible();
  fixture.hold();
  await page.getByRole("button", { name: "Refresh live community", exact: true }).click();
  await expect.poll(fixture.heldReads).toBe(1);
  await page.evaluate(address => window.dispatchEvent(new CustomEvent("fixture-account-change", { detail: address })), professionalAddress);
  await expect(page.getByText(privateRequest.introduction, { exact: true })).toHaveCount(0);
  fixture.release();
  await page.getByRole("button", { name: "Connect a wallet", exact: true }).click();
  await page.getByRole("button", { name: "Sign in to community", exact: true }).click();
  await expect(page.locator(".community-account")).toContainText(professionalAddress);
  await page.getByRole("button", { name: "Work requests", exact: true }).click();
  await expect(page.getByText(privateRequest.introduction, { exact: true })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "No requests yet." })).toBeVisible();
});
