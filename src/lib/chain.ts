import { createPublicClient, http, isAddress, parseAbi } from "viem";
import { baseSepolia } from "viem/chains";
export const escrowAddress = isAddress(process.env.NEXT_PUBLIC_ESCROW_ADDRESS || "") ? process.env.NEXT_PUBLIC_ESCROW_ADDRESS as `0x${string}` : undefined;
export const tokenAddress = isAddress(process.env.NEXT_PUBLIC_TOKEN_ADDRESS || "") ? process.env.NEXT_PUBLIC_TOKEN_ADDRESS as `0x${string}` : undefined;
export const publicClient = createPublicClient({ chain: baseSepolia, transport: http(process.env.NEXT_PUBLIC_BASE_RPC_URL || "https://sepolia.base.org", { timeout: 15000, retryCount: 1 }) });
export const explorer = "https://sepolia.basescan.org";
export const escrowAbi = parseAbi([
  "function create(address professional, address reviewer, uint256 amount, uint64 dueAt, uint64 reviewWindow, uint64 disputeWindow, bytes32 termsHash) returns (uint256)",
  "function getAgreement(uint256 id) view returns ((address client, address professional, address reviewer, uint256 amount, uint64 dueAt, uint64 reviewWindow, uint64 disputeWindow, uint64 submittedAt, uint64 disputedAt, bytes32 termsHash, bytes32 evidenceHash, uint8 state))",
  "function accept(uint256 id)", "function fund(uint256 id)", "function submit(uint256 id, bytes32 evidenceHash)", "function approve(uint256 id)",
  "function claimAfterReview(uint256 id)", "function refundUndelivered(uint256 id)", "function dispute(uint256 id)", "function resolve(uint256 id, bool payProfessional)",
  "function resolveExpiredDispute(uint256 id)", "function proposeCancellation(uint256 id, uint256 professionalAmount)", "function acceptCancellation(uint256 id, uint256 expectedProfessionalAmount)", "function cancelUnfunded(uint256 id)",
  "function cancellations(uint256 id) view returns (address proposer, uint256 professionalAmount)",
  "function settlements(uint256 id) view returns (uint256 professionalAmount, uint256 clientAmount, uint64 settledAt, string reason)",
  "function token() view returns (address)", "function nextId() view returns (uint256)",
  "event Created(uint256 indexed id, address indexed client, address indexed professional, bytes32 termsHash)",
  "event Settled(uint256 indexed id, uint256 professionalAmount, uint256 clientAmount, string reason)"
]);
export const tokenAbi = parseAbi(["function claim()", "function claimed(address) view returns (bool)", "function approve(address spender, uint256 amount) returns (bool)", "function balanceOf(address) view returns (uint256)", "function allowance(address owner, address spender) view returns (uint256)", "function decimals() view returns (uint8)"]);
export const chainStates = ["Awaiting professional", "Accepted · not funded", "Deposit confirmed", "Delivery in review", "Disputed", "Settled", "Refunded", "Cancelled"];
export type Agreement = { client: `0x${string}`; professional: `0x${string}`; reviewer: `0x${string}`; amount: bigint; dueAt: bigint; reviewWindow: bigint; disputeWindow: bigint; submittedAt: bigint; disputedAt: bigint; termsHash: `0x${string}`; evidenceHash: `0x${string}`; state: number };
export const shortAddress = (address: string) => `${address.slice(0, 6)}…${address.slice(-4)}`;
export function errorText(error: unknown) {
  if (error && typeof error === "object" && "shortMessage" in error) return String(error.shortMessage);
  if (error && typeof error === "object" && "message" in error) return String(error.message);
  return error instanceof Error ? error.message : "The action could not be completed. Check your wallet and try again.";
}
