# Base Sepolia validation: agreement 1

The project owner completed a test agreement through the deployed Fieldwork interface using three addresses they control. This demonstrates the normal testnet payment flow; it is not real customer activity or evidence of paid client work. FIELDTEST has no monetary value.

Public receipt: [agreement 1](https://fieldwork-platform.vercel.app/live/receipt/1).

## Deployment and participants

| Item | Value |
| --- | --- |
| Network | Base Sepolia, chain ID 84532 |
| FIELDTEST | [0xff4f099f173b8de0249bcd61a45914fda4ac7abb](https://sepolia.basescan.org/address/0xff4f099f173b8de0249bcd61a45914fda4ac7abb) |
| Escrow | [0x0a25c6f6d3fba9b830153beb93aa30653bda1225](https://sepolia.basescan.org/address/0x0a25c6f6d3fba9b830153beb93aa30653bda1225) |
| Client | 0x192E0C3f1A5Be7c8020a6dB8AfE2E5fB829F8119 |
| Professional | 0x98A83A2F45D507976Dd61401375065018506e065 |
| Reviewer | 0x11E22c7a1ACD6B202A00F9bCf76c915Be72b5DDd |

The deployed runtime bytecode was separately compared with the local compiled contracts, including the escrow's immutable payment-token address. This comparison is distinct from publishing verified source on a block explorer.

## Completed flow

1. Client claimed 10,000 FIELDTEST and created agreement 1 for 100 FIELDTEST.
2. Professional accepted the exact committed terms snapshot.
3. Client approved the exact token amount and funded the agreement.
4. Professional submitted a test delivery commitment.
5. Client approved the delivery and released payment.

The owner approved the transactions in Rabby. Independent read-only checks confirmed the agreement before acceptance and after settlement.

## On-chain result

These values were read at Base Sepolia block **77,766,052** using the deployed contracts' ABIs. Agreement, settlement, token balances, and total escrow liability were read at that same block.

| Check | Observed value |
| --- | --- |
| Agreement ID | 1 |
| State | Settled (enum value 5) |
| Committed amount | 100 FIELDTEST |
| Settlement reason | `client-approved` |
| Settled at | 2026-12-28 16:19:03 UTC |
| Paid to professional | 100 FIELDTEST |
| Refunded to client | 0 FIELDTEST |
| Client token balance | 9,900 FIELDTEST |
| Professional token balance | 100 FIELDTEST |
| Reviewer token balance | 0 FIELDTEST |
| Escrow token balance | 0 FIELDTEST |
| Contract `totalEscrowed` | 0 FIELDTEST |

Verification used `eth_chainId`, `eth_blockNumber`, `getAgreement(1)`, `settlements(1)`, `balanceOf(address)`, and `totalEscrowed()`. Amounts use 18 decimals. Balances above are a historical snapshot and can change with subsequent transactions.

## Scope

This live test covers creation, acceptance, funding, submission, and client-approved payout. It does not establish live coverage of disputes, refunds, timeouts, mutual cancellation, or Supabase permissions across separate user sessions. Those flows need their own validation; local contract tests are documented separately.
