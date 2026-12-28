import { encodeDeployData, isAddress, type Address, type Hash, type Hex } from "viem";
import { deploymentBuild, escrowDeployment, testTokenDeployment } from "./deployment-artifacts";
import { publicClient, escrowAbi } from "./chain";

export type DeploymentKind = "token" | "escrow";
export type DeploymentEntry = { hash: Hash; state: "submitted" | "confirmed" | "reverted" | "cancelled"; address?: Address; blockNumber?: string };
export type DeploymentJournal = { version: 1; chainId: 84532; buildId: string; deployer: Address; token?: DeploymentEntry; escrow?: DeploymentEntry };
export const deploymentStorageKey = "fieldwork:deployment:84532:v1";
export const isTransactionHash = (value: string): value is Hash => /^0x[a-fA-F0-9]{64}$/.test(value);

export function parseDeploymentJournal(raw: string | null): DeploymentJournal | null {
  if (!raw) return null;
  const value = JSON.parse(raw);
  if (value?.version !== 1 || value.chainId !== 84532 || typeof value.buildId !== "string" || !isAddress(value.deployer || "")) throw new Error("The saved deployment record is invalid. Recover using the transaction hashes from Rabby.");
  for (const kind of ["token", "escrow"] as const) {
    const entry = value[kind];
    if (entry && (!isTransactionHash(entry.hash || "") || !["submitted", "confirmed", "reverted", "cancelled"].includes(entry.state) || (entry.address && !isAddress(entry.address)))) throw new Error("A saved transaction record is invalid. Recover the exact deployment transaction hash from Rabby.");
  }
  return value as DeploymentJournal;
}

export function freshDeployment(deployer: Address): DeploymentJournal {
  return { version: 1, chainId: 84532, buildId: deploymentBuild.buildId, deployer };
}

export function deploymentData(kind: DeploymentKind, token?: Address): Hex {
  if (kind === "token") return encodeDeployData({ abi: testTokenDeployment.abi, bytecode: testTokenDeployment.bytecode });
  if (!token) throw new Error("Confirm the test-token deployment before deploying the escrow.");
  return encodeDeployData({ abi: escrowDeployment.abi, bytecode: escrowDeployment.bytecode, args: [token] });
}

export async function assertBaseSepoliaRpc() {
  if (await publicClient.getChainId() !== 84532) throw new Error("The configured RPC is not Base Sepolia (84532). No deployment was requested.");
}

export async function confirmDeployment(kind: DeploymentKind, journal: DeploymentJournal): Promise<DeploymentEntry> {
  await assertBaseSepoliaRpc();
  if (journal.buildId !== deploymentBuild.buildId) throw new Error("This record uses a different contract build. Do not redeploy blindly; retain the original transaction hashes.");
  const entry = journal[kind];
  if (!entry) throw new Error("No deployment transaction has been recorded for this step.");
  const receipt = await publicClient.waitForTransactionReceipt({ hash: entry.hash, confirmations: 1, timeout: 120000 });
  const transaction = await publicClient.getTransaction({ hash: receipt.transactionHash });
  if (receipt.transactionHash !== entry.hash && transaction.from.toLowerCase() === journal.deployer.toLowerCase() && transaction.to?.toLowerCase() === journal.deployer.toLowerCase() && transaction.value === 0n && transaction.input === "0x") {
    return { hash: receipt.transactionHash, state: "cancelled", blockNumber: receipt.blockNumber.toString() };
  }
  if (transaction.to !== null || transaction.value !== 0n || transaction.from.toLowerCase() !== journal.deployer.toLowerCase() || transaction.input.toLowerCase() !== deploymentData(kind, journal.token?.address).toLowerCase()) {
    throw new Error("The transaction does not match this Fieldwork contract deployment. Check its sender, network, and source before continuing.");
  }
  if (receipt.status !== "success") return { hash: receipt.transactionHash, state: "reverted", blockNumber: receipt.blockNumber.toString() };
  if (!receipt.contractAddress || !isAddress(receipt.contractAddress)) throw new Error("The confirmed transaction has no contract address.");
  const code = await publicClient.getCode({ address: receipt.contractAddress });
  if (!code || code === "0x") throw new Error("No contract code was found at the reported address.");
  if (kind === "escrow") {
    const paymentToken = await publicClient.readContract({ address: receipt.contractAddress, abi: escrowAbi, functionName: "token" });
    if (paymentToken.toLowerCase() !== journal.token?.address?.toLowerCase()) throw new Error("The escrow's payment token does not match the confirmed test-token deployment.");
  }
  return { hash: receipt.transactionHash, state: "confirmed", address: receipt.contractAddress, blockNumber: receipt.blockNumber.toString() };
}
