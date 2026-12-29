# Base Sepolia validation: payout and disputed refund

The project owner completed two test agreements through the deployed Fieldwork interface using three addresses they control. These demonstrate a normal testnet payment and a reviewer-resolved refund; they are not real customer activity or evidence of paid client work. FIELDTEST has no monetary value.

Public receipts: [agreement 1: payout](https://fieldwork-platform.vercel.app/live/receipt/1) and [agreement 2: disputed refund](https://fieldwork-platform.vercel.app/live/receipt/2).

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

## Agreement 1: client-approved payout

1. Client claimed 10,000 FIELDTEST and created agreement 1 for 100 FIELDTEST.
2. Professional accepted the exact committed terms snapshot.
3. Client approved the exact token amount and funded the agreement.
4. Professional submitted a test delivery commitment.
5. Client approved the delivery and released payment.

The owner approved the transactions in Rabby. Independent read-only checks confirmed the agreement before acceptance and after settlement.

### On-chain result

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

## Agreement 2: reviewer-resolved refund

1. Client created another 100 FIELDTEST agreement with the same professional and reviewer.
2. Professional accepted the exact terms snapshot; client approved and deposited the payment.
3. Professional submitted a deliberately incomplete test delivery reference.
4. Client opened a dispute during the review window.
5. The named reviewer resolved the dispute by returning the full deposit to the client.

### Disputed-state checks

At block **77,808,805**, agreement 2 was Disputed (enum value 4), with no settlement recorded. The escrow held 100 FIELDTEST, matching `totalEscrowed`. Client and professional balances were 9,800 and 100 FIELDTEST respectively. The dispute was opened at **2026-12-28 18:46:08 UTC**.

Read-only `simulateContract` calls used the actual role addresses and this same block. They did not submit transactions or spend gas:

| Call | Caller | Observed result |
| --- | --- | --- |
| `approve(2)` | Client | Reverted with `InvalidState` |
| `claimAfterReview(2)` | Professional | Reverted with `InvalidState` |
| `resolve(2, false)` | Client | Reverted with `NotAuthorized` |
| `resolve(2, false)` | Named reviewer | Simulation succeeded |

### Refunded-state checks

At block **77,810,074**, the agreement, settlement, token balances, and escrow liability were read at the same block:

| Check | Observed value |
| --- | --- |
| Agreement ID | 2 |
| State | Refunded (enum value 6) |
| Committed amount | 100 FIELDTEST |
| Settlement reason | `reviewer-resolved` |
| Settled at | 2026-12-28 18:49:11 UTC |
| Paid to professional for agreement 2 | 0 FIELDTEST |
| Refunded to client | 100 FIELDTEST |
| Client token balance | 9,900 FIELDTEST |
| Professional token balance | 100 FIELDTEST |
| Reviewer token balance | 0 FIELDTEST |
| Escrow token balance | 0 FIELDTEST |
| Contract `totalEscrowed` | 0 FIELDTEST |

The professional's 100 FIELDTEST balance is the earlier payment from agreement 1. Agreement 1 remained Settled, with its original 100 FIELDTEST professional payout, zero client refund, and `client-approved` reason.

Read-only simulations at block 77,810,074 confirmed that a repeated reviewer refund, client approval, and professional payment claim on agreement 2 each reverted with `InvalidState`.

Verification used the deployed contracts' ABIs with `getAgreement(1)`, `getAgreement(2)`, `settlements(1)`, `settlements(2)`, `balanceOf(address)`, `totalEscrowed()`, and the role-specific simulations above. These values are historical snapshots, not automatically updated balances.

## Community workflow: owner-operated validation

The owner reported completing the live community sequence: the client published a public test brief, the professional applied, and the client selected that professional. The selection remained after a refresh. Signing in with the separate reviewer account did not reveal the private application.

An independent anonymous HTTP read returned the public test brief `e22b3dce-7834-4c95-8472-3117064da89e` with status `selected`, a selected member ID, and a 100 FIELDTEST proposed budget. This read did not access the private application or change data. The authenticated application and reviewer-visibility results are owner-reported, not an independent permissions audit. All three accounts are controlled by the project owner.

Agreement preparation and recent-agreement browser tests use isolated authentication, database, wallet, and RPC fixtures. They check fresh selection reads, owner-only preparation, account changes during preparation, editable prefills, persistence, contract scoping, role changes, unavailable RPC records, and storage failures. They submit no live transactions or community writes. Preparing the community brief has not been counted as a third live contract test.

## Scope

These live contract tests cover creation, acceptance, funding, submission, client-approved payout, dispute opening, and a full reviewer-resolved refund. Read-only simulations also check selected role and state restrictions against the deployed contracts. They do not establish live coverage of reviewer-approved professional payout, delivery-expiry refunds, review-expiry claims, reviewer timeouts, or mutual cancellation. Those flows need their own validation; local contract tests are documented separately. The owner-operated community check covers the application and selection path described above, not comprehensive Supabase permission coverage.
