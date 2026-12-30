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
- Owner-reported live community application, collaborator selection, selection persistence after refresh, and private-application isolation from a third reviewer account. A separate public read confirmed that the test brief is selected.
- Actual contract addresses, block numbers, balances, and verification limits are in [TESTNET_VALIDATION.md](TESTNET_VALIDATION.md).

## Community workflow validation

The owner completed this check using the client, professional, and reviewer accounts. Selection survived a refresh, and the reviewer could not see the private application. An independent anonymous read confirmed the selected public brief (`e22b3dce-7834-4c95-8472-3117064da89e`). The private application was not independently inspected. Wallet connection and community authentication are separate actions.

After each sign-in, check the **Community account** address shown under the sign-in button. For this owner-run test, it should end in `8119` for the client, `e065` for the professional, or `5DDd` for the reviewer. Reconnecting a different wallet clears the previous community sign-in and requires signing in with the intended account.

To reproduce the check:

1. Connect the client wallet and use **Sign in to community**. Open **Live community**, save a public profile if needed, and publish a clearly labeled owner-run test brief with a 100 FIELDTEST proposed budget. The completed test used **Fieldwork workflow test - responsive project page**.
2. Switch to the professional wallet, reconnect, and sign in to the community again. Save a professional test profile, open the brief on the project board, and use **Request this work**. Enter a test introduction and the professional's confirmed payment address.
3. Switch back to the client, reconnect, and sign in again. Open **Work requests**, confirm the application, and use **Select this collaborator**. Confirm that the brief and request show `selected` after refresh.
4. Use the reviewer account as a third authenticated user. Its **Work requests** view must not reveal the other two accounts' private introduction. A signed-out visitor can browse public profiles and briefs but cannot submit or select a request.

Selecting a collaborator is a database action. It does not create or fund an on-chain agreement. Keep test content labeled and do not present it as customer activity.

## Prepare and return to an agreement

The client can choose **Prepare agreement** on a selected brief or its selected work request. Fieldwork rechecks the signed-in owner, current selection, and proposed payment address before filling the editable agreement form. The client confirms that address, chooses a separate reviewer, and reviews the terms and policy. Preparation itself requests no signature and spends no gas. Creating, accepting, and funding remain separate explicit steps.

**Recent agreements** remembers up to 12 successfully opened or created IDs in this browser, scoped to the configured escrow and Base Sepolia. It also picks up IDs from existing locally saved terms. State and amount are fetched from the contract, and the displayed role follows the connected wallet. Failed reads show an unavailable record rather than a cached settlement status. This is browser history, not a complete wallet index or a cloud-synced list.

This section is collapsed by default. Choose **Recent agreements** to reveal its records and refresh control; closing it stops further history reads, and reopening checks the latest contract state.

## Sign-out and live chat check

The navigation wallet button opens **Your profile** and **Sign out**. Sign-out clears this browser's community session and the workspace's connected-wallet state. Reconnect and sign in after switching Rabby accounts; the wallet extension itself stays available.

1. As the client ending `8119`, open **Live community → Work requests → Message professional** on the test project. Send **Final chat check** and wait for **Message sent**.
2. Use the navigation wallet menu to **Sign out**. Switch Rabby to the professional ending `e065`, connect again, and sign in to the community. Open **Work requests → Message client**, read the first message, and send a reply.
3. Refresh the page, reopen the conversation, and confirm both messages remain. Use the conversation refresh button or allow up to 10 seconds for a new message to appear while the panel is open.
4. Sign out and switch to the reviewer ending `5DDd`. Connect and sign in again. The client/professional conversation must not appear in **Messages**.

Sending a community message uses no token payment or on-chain transaction. The owner reported on December 30 that live chat was tested and works. The individual reply, refresh, and reviewer-isolation results were not separately reported; the local browser and database tests provide additional evidence of message handling and participant access.

## Release checks

The visual release includes graphite/porcelain light and dark themes, an interactive project folio, consistent wallet/profile access, staggered reveals, scroll-linked progress, and private application messages. The testnet workspace groups community, agreement creation, management, and policy into one navigation rail, with separate wallet and test-token panels and direct access to public settlement receipts. On phones, account and token shortcuts lead to the relevant tools below the working area. The owner reports applying migration `002_brief_messages.sql` successfully and testing the live chat.

| Check | Result |
| --- | --- |
| Production build and TypeScript | Passed |
| Contract regression tests | 17 passed |
| Local browser regression tests | 41 verified across the full suite and focused reruns, including the reorganized workspace and mobile account shortcuts, navigation sign-out, account/session reset, pending-simulation cancellation, collapsed recent records, themes, responsive layouts, keyboard controls, chat, and agreement workflows |
| Local message database policies | 6 passed against both actual migrations in disposable PostgreSQL |
| Browser deployment inputs match compiled contracts | Passed |
| Production payment and refund receipts, without wallet/login | Both passed |
| Public receipt layout at 375px | No horizontal overflow |
| Homepage layout at 375, 768, 900, and 1440px | No horizontal overflow |
| Redesigned key routes at 320, 768, 1024, and 1440px | No horizontal overflow |
| Production Supabase public reads and anonymous request denial | Passed |
| Authenticated community application and selection workflow | Completed by the owner; refresh persistence and reviewer isolation reported; public selected brief independently read |
| Production project messages | Migration applied; owner reports chat works. Individual participant-isolation results are covered by the local database tests. |

Production receipt captures: [payment](screenshots/testnet-payout.png) and [refund](screenshots/testnet-refund.png). These are actual public contract reads; wallet-deployment, profile-feedback, agreement-preparation, and recent-record browser tests use isolated fixtures.

## Submission scope

This is an unaudited testnet prototype using valueless FIELDTEST assets. The first release supports one professional and one deliverable per agreement. Multi-milestone work, team payouts, attachments, instant messaging, and verified repository imports are future work; application messages currently use polling. Reviewer and timeout policies are explicit experimental rules. The project used AI assistance; describe that according to the competition's rules.

Submit the live link and repository link after the final pushed deployment is Ready. No video or slide deck is required for the stated submission format.
