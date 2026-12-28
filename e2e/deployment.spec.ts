import { test, expect, type Page } from "@playwright/test";
import { existsSync, readFileSync } from "node:fs";
import { encodeDeployData, encodeFunctionResult, parseAbi, type Hex } from "viem";
import { deploymentBuild, testTokenDeployment, escrowDeployment } from "../src/lib/deployment-artifacts";

// Every RPC and wallet write below is intercepted. These fixtures never send a
// real transaction, ask for a real signature, or use a private key.
const account = "0x1000000000000000000000000000000000000001";
const token = "0x2000000000000000000000000000000000000002";
const escrow = "0x3000000000000000000000000000000000000003";
const blockHash = `0x${"9".repeat(64)}`;
const env = existsSync(".env.local") ? readFileSync(".env.local", "utf8") : "";
const rpcUrl = process.env.NEXT_PUBLIC_BASE_RPC_URL || env.match(/^NEXT_PUBLIC_BASE_RPC_URL\s*=\s*["']?([^\s"']+)/m)?.[1] || "https://sepolia.base.org";

type Creation = { data: Hex; from: string; value?: string; to?: string; gas?: string };
async function setupWallet(page: Page, options: { pending?: boolean; reject?: boolean; wrongChain?: boolean; zeroBalance?: boolean } = {}) {
  const creations: Creation[] = [];
  let mined = !options.pending;
  await page.exposeBinding("recordFieldworkCreation", (_source, tx: Creation) => {
    creations.push(tx);
    return `0x${creations.length.toString(16).padStart(64, "0")}`;
  });
  await page.addInitScript(({ account, reject, wrongChain }) => {
    const provider = {
      request: async ({ method, params }: { method: string; params?: unknown[] }) => {
        if (method === "eth_requestAccounts" || method === "eth_accounts") return [account];
        if (method === "eth_chainId") return wrongChain ? "0xaa36a7" : "0x14a34";
        if (method === "wallet_switchEthereumChain" || method === "wallet_addEthereumChain") return null;
        if (method === "eth_sendTransaction") {
          if (reject) throw Object.assign(new Error("User rejected the request."), { code: 4001 });
          return (window as unknown as { recordFieldworkCreation: (tx: unknown) => Promise<string> }).recordFieldworkCreation(params?.[0]);
        }
        throw new Error(`Unexpected wallet request in isolated test: ${method}`);
      },
      on: () => {}, removeListener: () => {}
    };
    window.addEventListener("eip6963:requestProvider", () => window.dispatchEvent(new CustomEvent("eip6963:announceProvider", { detail: { info: { uuid: "fieldwork-test-rabby", name: "Rabby (isolated fixture)" }, provider } })));
  }, { account, reject: options.reject || false, wrongChain: options.wrongChain || false });

  await page.route(`${new URL(rpcUrl).origin}/**`, async route => {
    if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "POST,OPTIONS" } });
    const body = route.request().postDataJSON();
    const answer = (request: { id: number; method: string; params?: unknown[] }) => {
      let result: unknown;
      const params = request.params || [];
      const index = typeof params[0] === "string" && /^0x[0-9a-fA-F]{64}$/.test(params[0]) ? Number(BigInt(params[0])) - 1 : -1;
      const creation = creations[index];
      const address = index === 0 ? token : escrow;
      switch (request.method) {
        case "eth_chainId": result = "0x14a34"; break;
        case "eth_getBalance": result = options.zeroBalance ? "0x0" : "0x16345785d8a0000"; break;
        case "eth_estimateGas": result = "0x1e8480"; break;
        case "eth_blockNumber": result = "0x66"; break;
        case "eth_getCode": result = "0x60006000"; break;
        case "eth_getTransactionReceipt": result = creation && mined ? { transactionHash: params[0], transactionIndex: "0x0", blockHash, blockNumber: "0x65", from: account, to: null, contractAddress: address, cumulativeGasUsed: "0x186a0", gasUsed: "0x186a0", effectiveGasPrice: "0x1", logs: [], logsBloom: `0x${"0".repeat(512)}`, status: "0x1", type: "0x2" } : null; break;
        case "eth_getTransactionByHash": result = creation ? { hash: params[0], from: account, to: null, input: creation.data, value: "0x0", gas: "0x1e8480", gasPrice: "0x1", maxFeePerGas: "0x2", maxPriorityFeePerGas: "0x1", blockHash: mined ? blockHash : null, blockNumber: mined ? "0x65" : null, transactionIndex: "0x0", nonce: `0x${index.toString(16)}`, chainId: "0x14a34", type: "0x2", accessList: [], v: "0x0", r: "0x1", s: "0x1" } : null; break;
        case "eth_getBlockByNumber": result = { number: "0x66", hash: blockHash, parentHash: blockHash, timestamp: "0x1", baseFeePerGas: "0x1", gasLimit: "0x1c9c380", gasUsed: "0x0", difficulty: "0x0", extraData: "0x", transactions: [] }; break;
        case "eth_call": result = encodeFunctionResult({ abi: parseAbi(["function token() view returns (address)"]), functionName: "token", result: token }); break;
        default: return { jsonrpc: "2.0", id: request.id, error: { code: -32601, message: `Unexpected RPC method in isolated test: ${request.method}` } };
      }
      return { jsonrpc: "2.0", id: request.id, result };
    };
    await route.fulfill({ json: Array.isArray(body) ? body.map(answer) : answer(body), headers: { "access-control-allow-origin": "*" } });
  });
  await page.goto("/deploy");
  return { creations, mine: () => { mined = true; } };
}

async function connectAndReview(page: Page) {
  await page.getByRole("button", { name: "Connect Rabby", exact: true }).click();
  await expect(page.getByText("0.1 Base Sepolia ETH", { exact: true })).toBeVisible();
  await page.getByRole("checkbox").check();
}

test.describe("Rabby deployment wizard", () => {
  test.beforeEach(({ baseURL }) => test.skip(!baseURL?.startsWith("http://127.0.0.1:") && !baseURL?.startsWith("http://localhost:"), "Synthetic wallets and RPCs are only used against the local app."));

  test("deploys the exact token and constructor-bound escrow, then exports the public addresses", async ({ page }) => {
    const fixture = await setupWallet(page);
    await expect(page.getByRole("button", { name: "Deploy test token", exact: true })).toBeDisabled();
    await connectAndReview(page);
    await page.getByRole("button", { name: "Deploy test token", exact: true }).click();
    await expect(page.locator(".deployment-receipt").getByText("Confirmed on chain", { exact: true })).toHaveCount(1);
    await page.getByRole("button", { name: "Deploy escrow", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Both contracts are confirmed.", exact: true })).toBeVisible();
    await expect(page.locator(".deployment-environment")).toContainText(`NEXT_PUBLIC_TOKEN_ADDRESS=${token}`);
    await expect(page.locator(".deployment-environment")).toContainText(`NEXT_PUBLIC_ESCROW_ADDRESS=${escrow}`);
    expect(fixture.creations).toHaveLength(2);
    expect(fixture.creations[0].data).toBe(testTokenDeployment.bytecode);
    expect(fixture.creations[1].data).toBe(encodeDeployData({ abi: escrowDeployment.abi, bytecode: escrowDeployment.bytecode, args: [token] }));
    expect(fixture.creations.every(tx => !tx.to && BigInt(tx.value || "0x0") === 0n)).toBe(true);
  });

  test("a refresh resumes the recorded transaction without asking for another deployment", async ({ page }) => {
    const fixture = await setupWallet(page, { pending: true });
    await connectAndReview(page);
    await page.getByRole("button", { name: "Deploy test token", exact: true }).click();
    await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("fieldwork:deployment:84532:v1") || "null")?.token?.state)).toBe("submitted");
    await page.reload();
    fixture.mine();
    await page.getByRole("button", { name: "Check saved receipt", exact: true }).click();
    await expect(page.locator(".deployment-receipt").getByText("Confirmed on chain", { exact: true })).toBeVisible();
    expect(fixture.creations).toHaveLength(1);
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("fieldwork:deployment:84532:v1") || "null"));
    expect(saved.buildId).toBe(deploymentBuild.buildId);
    expect(saved.token.address.toLowerCase()).toBe(token);
  });

  test("a rejected Rabby request does not display a successful contract or save a fake hash", async ({ page }) => {
    const fixture = await setupWallet(page, { reject: true });
    await connectAndReview(page);
    await page.getByRole("button", { name: "Deploy test token", exact: true }).click();
    await expect(page.locator(".deployment-page").getByRole("alert")).toBeVisible();
    await expect(page.getByRole("button", { name: "Deploy test token", exact: true })).toBeEnabled();
    await expect(page.getByText("Confirmed on chain", { exact: true })).toHaveCount(0);
    expect(fixture.creations).toHaveLength(0);
  });

  test("Ethereum Sepolia cannot be mistaken for Base Sepolia", async ({ page }) => {
    const fixture = await setupWallet(page, { wrongChain: true });
    await page.getByRole("button", { name: "Connect Rabby", exact: true }).click();
    await expect(page.locator(".deployment-page").getByRole("alert")).toContainText("Base Sepolia (84532)");
    await page.getByRole("checkbox").check();
    await expect(page.getByRole("button", { name: "Deploy test token", exact: true })).toBeDisabled();
    expect(fixture.creations).toHaveLength(0);
  });

  test("zero testnet gas balance keeps contract creation disabled", async ({ page }) => {
    const fixture = await setupWallet(page, { zeroBalance: true });
    await page.getByRole("button", { name: "Connect Rabby", exact: true }).click();
    await expect(page.getByText("0 Base Sepolia ETH", { exact: true })).toBeVisible();
    await page.getByRole("checkbox").check();
    await expect(page.getByRole("button", { name: "Deploy test token", exact: true })).toBeDisabled();
    expect(fixture.creations).toHaveLength(0);
  });

  test("deployment instructions and long addresses fit a narrow mobile viewport", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await setupWallet(page);
    await connectAndReview(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    await page.getByRole("button", { name: "Deploy test token", exact: true }).click();
    await expect(page.locator(".deployment-receipt").getByText("Confirmed on chain", { exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  });
});
