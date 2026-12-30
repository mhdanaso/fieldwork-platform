# Fieldwork

A community workspace for independent people to find projects, establish clear agreements, deliver work, and inspect testnet settlement records.

**Status:** deployed on Vercel with Base Sepolia escrow and Supabase integration for the December 30 community-competition submission. This is a testnet prototype, not audited financial software.

[Live application](https://fieldwork-platform.vercel.app/) · [Submission and review guide](docs/SUBMISSION.md) · [Verified payment](https://fieldwork-platform.vercel.app/live/receipt/1) · [Verified refund](https://fieldwork-platform.vercel.app/live/receipt/2)

![Fieldwork landing page](docs/screenshots/home-desktop.png)

<details>
<summary>View the dark theme</summary>

![Fieldwork dark theme](docs/screenshots/home-dark.png)

</details>

## Try it locally

Requires Node.js 22.16 or newer and npm.

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:3000. The clearly labeled example community works without external credentials. It includes searchable briefs, saved projects, profiles, a local brief builder, and an agreement-to-receipt walkthrough.

Example changes stay in browser storage. Reset them from **My workspace → Reset the example**. Example balances are not on-chain transactions or monetary assets.

## Actual testnet integration

The `/live` workspace contains separate, actual wallet/contract interactions. It never substitutes example data for a failed network request. Public verification lives at `/live/receipt/[agreementId]` and requires no wallet.

![Testnet workspace with account, token tools, and public settlement records](docs/screenshots/live-workspace.png)

Two 100 FIELDTEST agreements completed owner-operated Base Sepolia tests: a client-approved payout and a disputed delivery followed by a full reviewer-resolved refund. Read the [on-chain validation record](docs/TESTNET_VALIDATION.md), [payout receipt](https://fieldwork-platform.vercel.app/live/receipt/1), and [refund receipt](https://fieldwork-platform.vercel.app/live/receipt/2). These are tests using three owner-controlled addresses, not customer activity.

Copy `.env.example` to `.env.local` and configure the integrations you need:

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public anon/publishable key, protected by RLS |
| `NEXT_PUBLIC_BASE_RPC_URL` | Base Sepolia JSON-RPC endpoint |
| `NEXT_PUBLIC_ESCROW_ADDRESS` | Deployed `FieldworkEscrow` contract |
| `NEXT_PUBLIC_TOKEN_ADDRESS` | Deployed `FieldworkTestToken` contract |
| `BASE_SEPOLIA_RPC_URL` | RPC used by the contract deployment script |
| `DEPLOYER_PRIVATE_KEY` | Server-only, dedicated testnet deployment key |

Never commit `.env.local`, a private key, or a service-role key. The browser does not require a Supabase service-role key. Wallet connection alone does not authenticate database access.

### Deploy contracts

**Recommended with Rabby:** open `/deploy`, connect to Base Sepolia, and approve the two contract creations in the wallet. The page checks receipts and produces the public Vercel values. No private-key export is required. See [the Rabby deployment guide](docs/RABBY_DEPLOYMENT.md).

To regenerate or check the committed browser deployment inputs:

```sh
npm run prepare:deployment
npm run check:deployment
```

The CLI below remains an alternative for maintainers who already manage a dedicated testnet deployment key.

Use a dedicated testnet wallet with Base Sepolia gas. No real assets are required.

```sh
npm run test:contracts
npm run deploy:contracts
```

The deployment script prints public contract configuration and writes an ignored local deployment record. Set the resulting public addresses in the web application's environment and rebuild. `FIELDTEST` is freely claimed once per address and has no monetary value.

The compiler uses the installed `solc` package, so compiler downloads are not required during checks.

### Configure live community data

1. Create a Supabase project and enable Ethereum Web3 authentication.
2. Apply `supabase/migrations/001_community.sql` once in the SQL editor or through migrations.
3. Configure the application origin in Supabase Auth; set the public environment variables.
4. Sign in from `/live`, then open **Live community**.

The live community supports authenticated profile editing, public briefs, private work requests, and owner-only collaborator selection. Listing a project or selecting a member does not create or fund an on-chain agreement. Participants separately confirm payment addresses and create the accepted contract.

The connection panel separately displays the signed-in community account. Reconnecting with a different wallet clears the previous community session, and changing authenticated users resets account-specific views and pending reads.

Click the signed-in wallet button in the navigation to open **Your profile** or **Sign out** from any page. Sign-out clears the community session in this browser, the workspace's connected-wallet state, private views, and chat drafts. It also prevents a pending simulation from requesting a later wallet transaction. It does not lock Rabby or revoke the wallet extension's site permissions. If server confirmation is unavailable after the local session is removed, the interface reports that distinction.

After selecting a professional, the brief owner can use **Prepare agreement** from the selected brief or work request. The application rechecks ownership and the selected request, then fills the editable professional address, budget, and terms. The client must confirm the payment address and choose a separate reviewer. Preparation creates no contract, deposit, or signature request.

**Recent agreements** keeps up to 12 successfully created or opened agreement IDs in browser storage, scoped to Base Sepolia and the configured escrow. Existing locally saved terms contribute their IDs without copying their contents. Status and amount are read from the contract; roles follow the connected wallet. Unavailable reads show an error instead of a cached status. This list is local browser history, not a complete wallet index or cloud-synced account history.

The recent-agreement section is collapsed by default. Open its heading to see saved records and refresh controls. It makes no history-related RPC requests while collapsed and checks the records again when reopened.

The migration enables row-level policies and restricts column updates. A platform profile or database role cannot confer authority over deposited assets.

### Enable private project messages

Apply `supabase/migrations/002_brief_messages.sql` **once, after migration 001**, in the same Supabase project's SQL Editor. It adds a message table and participant access policies. Existing profiles, briefs, contracts, and public environment variables stay in place; no Realtime publication is required.

In **Live community → Work requests**, choose **Message professional** or **Message client**, or use **Messages** beside the workspace's network label. Conversations belong to a specific work application. Only that applicant and the brief owner can read or send messages through the application policies; a reviewer is not automatically a conversation participant. Messages are plain text, up to 2,000 characters, and stored in Supabase, without end-to-end encryption. The panel shows the latest 50 messages and refreshes every 10 seconds while open and visible. Up to 100 recent applications are listed. Drafts stay in page memory, are preserved after failed sends, and clear when the authenticated user changes.

The UI reports confirmed sends and missing setup explicitly. The owner reports that the live chat works after applying the migration. Local database tests execute both actual migrations against disposable PostgreSQL and verify participant access, separate conversations, sender integrity, immutable timestamps and messages, and anonymous denial.

## Agreement workflow

```mermaid
stateDiagram-v2
    [*] --> Proposed: Client creates fixed terms
    Proposed --> Accepted: Professional accepts
    Accepted --> Funded: Client deposits exact amount
    Funded --> Submitted: Professional commits delivery
    Submitted --> Settled: Client approves / review expires
    Submitted --> Disputed: Either participant disputes
    Disputed --> Settled: Reviewer pays / disclosed timeout split
    Disputed --> Refunded: Reviewer refunds
    Funded --> Refunded: No delivery after deadline + grace
    Proposed --> Cancelled: Participant cancels unfunded terms
    Accepted --> Cancelled: Participant cancels unfunded terms
    Funded --> Cancelled: Mutual allocation
    Submitted --> Cancelled: Mutual allocation
    Disputed --> Cancelled: Mutual allocation
```

Contract details:

- A single professional, deliverable, fixed asset, and distinct reviewer per agreement.
- Fixed terms include amount, due date, review period, reviewer, and a terms commitment.
- The client shares the exact exported terms snapshot off chain. The interface checks its commitment and recorded payment parameters before allowing acceptance.
- Live UI defaults: 48-hour review, seven-day reviewer decision, and one-day delivery grace.
- Review expiry requires an explicit professional claim transaction.
- Reviewer inactivity has an experimental, disclosed 50/50 fallback; the smallest-unit remainder returns to the client. This is not a guarantee of equitable arbitration.
- Mutual cancellation requires the other participant to accept the exact proposed allocation. A changed amount invalidates stale acceptance.
- Contract state is authoritative; profile data and listing selection do not override it.

## Architecture

| Component | Responsibility |
| --- | --- |
| Next.js / React / TypeScript | Public routes, example workspace, actual testnet interface |
| CSS / Tailwind v4 / Radix Dialog | Custom studio identity and accessible dialog behavior |
| viem | Wallet discovery, typed ABI encoding, contract reads and receipt confirmation |
| Supabase Auth / Postgres | Optional live accounts, profiles, briefs, and private requests |
| Solidity / OpenZeppelin | Exact-asset custody, role checks, state transitions, settlement |
| Hardhat / solc | Contract compilation, repeatable local tests and deployment |
| Playwright | Browser workflow and responsive checks |

Instrument Sans shapes the headlines and wordmark; DM Sans handles paragraphs, controls, forms, and messages. Both variable fonts are bundled through Fontsource and optimized with `next/font/local`, with preloading and adjusted fallbacks. No external font service is contacted by visitors. See the [typography notes](design-system/fieldwork/TYPOGRAPHY.md). Project identity artwork is original HTML/CSS; example people and businesses are fictional. No third-party portrait or stock-photo downloads are required.

The interface uses graphite, porcelain, and silver across light and dark themes, with a slim glass navigation bar and keyboard-accessible mobile menu. An original interactive project folio presents the brief, agreement, and handover as three inspectable chapters. Theme follows the system until a local preference is saved. Wallet sign-in stays in the navigation, and signed-in people get a profile shortcut. Staggered entry, scroll-linked progress, and control feedback respect reduced-motion and reduced-transparency preferences. The [current header and hero notes](design-system/fieldwork/PRODUCT-HERO.md) record the palette, layout choices, and Apple/Mercury references; the [earlier refinement notes](design-system/fieldwork/PROFESSIONAL.md) document the preceding direction.

## Verification

```sh
npm run typecheck
npm run build
npm run test:contracts
npm run test:database
npx playwright install chromium
npm run test:e2e
```

Run the local web server before browser tests. For visual inspection, `node scripts/visual-check.cjs` captures desktop and mobile screenshots in `docs/screenshots/`. Tests exercise persistence, filtering, brief creation, the example handover, responsive layout, and disabled unconfigured payment actions. Isolated fixtures also cover community account switching, selected-application preparation without wallet writes, recent-agreement reads and persistence, RPC failures, and unavailable browser storage.

Run `npm run check:demo` to check the two actual production receipts in a fresh browser without a wallet or login. It checks settlement amounts, refund amounts, state, and mobile layout, then captures the public receipts in `docs/screenshots/`. This read-only check needs network access and does not submit transactions or write community data.

With the local app running, `node scripts/check-theme-contrast.cjs` checks text contrast on eight public routes in both themes. This is a limited automated check, not a complete accessibility audit; original illustrative artwork is excluded.

## Deployment

The app can be deployed to Vercel using its Next.js preset. No environment values are required for the isolated example. Actual live features need the configuration above. A static marketing deployment alone is not a configured live Web3 product.

```sh
npm run build
npx vercel deploy --prod
```

The repository author performs Git commits and pushes manually. The assistant must report a stable checkpoint and suggested commit message instead of committing on the author's behalf.

## Limits and roadmap

The prototype is unaudited and uses test assets only. A blockchain commitment does not evaluate work quality, prove identity, certify authorship, or guarantee reviewer honesty. Low-entropy commitments are not a privacy mechanism.

Current deadline scope excludes multiple milestones, team payout splits, automated repository imports, file attachments, push notifications, instant message delivery, and an open multi-community network. Project text messages use periodic refresh. Public receipts expose contract facts; private names or deliverables are not automatically added.

Next: accepted team splits, multi-milestone agreements, versioned scope changes, improved private term sharing, and opt-in portfolio summaries. The owner completed the live community application and selection check, including refresh persistence and private-request isolation from the reviewer account; a separate anonymous read confirmed the selected public brief. See the [submission guide](docs/SUBMISSION.md) for the review route and validation limits.

## Development notes

The original product research and current visual specification are in `docs/FIELDWORK_PLAN.md` and `design-system/fieldwork/MASTER.md`. Implementation uses direct viem wallet integration instead of wagmi to keep this first release focused. Motion uses CSS and interaction state; there is no heavy 3D dependency.

AI tools assisted with product planning, design, implementation, and tests. The author should disclose assistance according to competition rules and be able to explain the implementation and limitations. Do not describe seeded example activity as real customer usage.
