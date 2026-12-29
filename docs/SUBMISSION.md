# Fieldwork submission

## Required links

- Live application: https://fieldwork-platform.vercel.app/
- GitHub repository: https://github.com/mhdanaso/fieldwork-platform

## Project description

Fieldwork is a community workspace for independent professionals to find projects, agree on clear deliverables, and inspect how payments are settled. Public profiles, project briefs, private work requests, and collaborator selection use Supabase. A Solidity escrow on Base Sepolia records accepted terms, holds an exact test-token deposit, and applies explicit payment, dispute, and refund rules.

The application includes a clearly labeled, wallet-free example journey and a separate workspace for actual testnet transactions. Two owner-operated live tests demonstrate client-approved payment and a reviewer-resolved refund. Public receipts can be read without signing in or connecting a wallet.

## Why Web3 is useful here

The escrow makes the recorded participants, deposit, terms commitment, permitted state transitions, and settlement inspectable independently of the community database. A database administrator does not gain payout authority through a profile or platform role. People must still agree on scope and reviewer selection; the chain cannot assess work quality or establish identity.

## Two-minute review route

1. Open the landing page and inspect the two completed test receipts in the public records section.
2. Try the [example project workspace](https://fieldwork-platform.vercel.app/workspace/morrow): accept the example agreement, record an example deposit, submit a URL, approve the example payment, and open its illustrative receipt. No wallet is needed.
3. Open the actual [payment receipt](https://fieldwork-platform.vercel.app/live/receipt/1) and [refund receipt](https://fieldwork-platform.vercel.app/live/receipt/2). These read Base Sepolia contract state and are distinct from the local example.
4. Inspect the [live workspace](https://fieldwork-platform.vercel.app/live) and the repository's [validation record](TESTNET_VALIDATION.md), contract tests, and architecture diagram.

## What has been verified

- Live deployment configuration for Supabase, FIELDTEST, and escrow.
- Owner-operated agreement creation, professional acceptance, exact funding, delivery submission, and client-approved payout on Base Sepolia.
- A second funded agreement, dispute opening, named-reviewer refund, and return of the full deposit.
- Read-only checks that normal payout is blocked during a dispute, the client cannot resolve it, and terminal agreements reject repeat payout/refund attempts.
- Actual contract addresses, block numbers, balances, and verification limits are in [TESTNET_VALIDATION.md](TESTNET_VALIDATION.md).

## Community check before submission

This remains a separate manual check until completed with two authenticated users. Wallet connection and community authentication are separate actions.

After each sign-in, check the **Community account** address shown under the sign-in button. For this owner-run test, it should end in `8119` for the client, `e065` for the professional, or `5DDd` for the reviewer. Reconnecting a different wallet clears the previous community sign-in and requires signing in with the intended account.

1. Connect the client wallet and use **Sign in to community**. Open **Live community**, save a public profile if needed, and publish a brief titled **Fieldwork community test — project-page mockup**. Describe it as an owner-run test, with a 100 FIELDTEST proposed budget.
2. Switch to the professional wallet, reconnect, and sign in to the community again. Save a professional test profile, open the brief on the project board, and use **Request this work**. Enter a test introduction and the professional's confirmed payment address.
3. Switch back to the client, reconnect, and sign in again. Open **Work requests**, confirm the application, and use **Select this collaborator**. Confirm that the brief and request show `selected` after refresh.
4. Use the reviewer account as a third authenticated user. Its **Work requests** view must not reveal the other two accounts' private introduction. A signed-out visitor can browse public profiles and briefs but cannot submit or select a request.

Selecting a collaborator is a database action. It does not create or fund an on-chain agreement. Keep test content labeled and do not present it as customer activity.

## Release checks on December 29

| Check | Result |
| --- | --- |
| Production build and TypeScript | Passed |
| Contract regression tests | 17 passed |
| Local browser regression tests | 18 verified, including wallet/community account switching, private-view reset, mobile-menu focus, and reduced motion |
| Browser deployment inputs match compiled contracts | Passed |
| Production payment and refund receipts, without wallet/login | Both passed |
| Public receipt layout at 375px | No horizontal overflow |
| Homepage layout at 375, 768, 900, and 1440px | No horizontal overflow |
| Redesigned key routes at 320, 768, 1024, and 1440px | No horizontal overflow |
| Production Supabase public reads and anonymous request denial | Passed |
| Authenticated community application and selection workflow | Manual check pending |

Production receipt captures: [payment](screenshots/testnet-payout.png) and [refund](screenshots/testnet-refund.png). These are actual public contract reads; wallet-deployment and profile-feedback browser tests use isolated fixtures.

## Submission scope

This is an unaudited testnet prototype using valueless FIELDTEST assets. The first release supports one professional and one deliverable per agreement. Multi-milestone work, team payouts, attachments, chat, and verified repository imports are future work. Reviewer and timeout policies are explicit experimental rules. The project used AI assistance; describe that according to the competition's rules.

Submit the live link and repository link after the final pushed deployment is Ready. No video or slide deck is required for the stated submission format.
