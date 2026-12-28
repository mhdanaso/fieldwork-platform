# Fieldwork: submission release plan

Status: original product plan, retained for design and scope context. The application is now deployed; current implemented behavior and tested flows are described in [README.md](../README.md), [TESTNET_VALIDATION.md](TESTNET_VALIDATION.md), and the [submission guide](SUBMISSION.md). Planned features below are not all part of the shipped release.
Name: **Fieldwork**, selected by the user. Domain availability has not been established.
Audience: anyone with relevant skills, including independent developers, designers, writers, marketers, and other specialists. No student or college requirement.
Setting: a small community competition; the application must be useful as a longer-term GitHub and resume showcase.
Deadline: **December 30, 2026**, exact cutoff unknown. User timezone: India Standard Time.
Internal target: first working live deployment on **December 29**; stabilize and submit early on **December 30**. Plan to have a deployable skeleton during the first implementation session so hosting is tested early.
This document supersedes the original WorkPact/CrewPact proposal. The deadline release and subsequent roadmap are intentionally separate.

## Product decision

Fieldwork is a community workspace where independent professionals find small projects, establish clear agreements, deliver work, and build a visible record of completed collaborations.

Product promise: **Independent work, with people you know.**

The community adds context: who someone has worked with, what they contributed, and which opportunities are available. The escrow adds deposited funds and explicit settlement rules. Human reviewers still assess the work.

Start with one public demonstration community, not a network of organizations. Real accounts can join it. A project has one client and one selected professional for this release. A person can be a client on one project and a professional on another.

## Final feature set for December 30

| Feature | Submission behavior | Completion criterion |
| --- | --- | --- |
| Public landing and guided example | Visitors understand the product and explore a labeled sample without connecting a wallet | Usable deployed walkthrough from brief to receipt |
| Community workspace | Projects and people tabs; search and skill/category filters | Filtering works and project/member URLs can be opened directly |
| Member profiles | Name, avatar, introduction, skills, portfolio/GitHub links, availability, and completed-work references | Authenticated owner can edit; other users cannot |
| Project briefs | Client creates a small fixed-price brief with deliverable, acceptance criteria, due date, and required skills; members request to work on it | Client can select a professional; selection does not pretend funds are deposited |
| Agreement snapshot | Both participants accept a fixed version of the deliverable, amount, token, dates, review policy, and named reviewer | Published terms cannot silently change after acceptance |
| Single-deliverable escrow | Accept, fund, submit evidence, approve and settle; include defined timeout/cancellation/dispute paths | Actual transactions on one testnet, linked to explorer records and backed by tests |
| Project room | Current action, funding state, delivery link, concise comments, and chronological activity | Refresh, rejection, and retry preserve truthful state |
| Work receipt | Public settlement verification; project title and delivery details only when participants opt in | Receipt is readable without a wallet or account and reports the correct contract/network |

Member endorsements are optional submission polish: short, attributed statements with the relationship and relevant project. They are opinions, not identity checks or independently verified skills. Cut this before cutting the payment flow.

Attachment uploads, real-time chat, and automated repository imports are outside the deadline release. Use validated delivery/portfolio links and private text where appropriate. Do not interpret a pasted GitHub URL as proof that the account belongs to the member.

## Four showcase features

### 1. The shared project desk

The landing page presents an interactive brief and its journey: agreed work, confirmed funding, delivery, and receipt. It introduces the same visual language used in the actual project room. Visitors can explore the product before onboarding.

### 2. A readable agreement

Show the exact deliverable, acceptance criteria, review deadline, amount, recipient, and dispute policy before participants accept. Include a version identifier and a clear explanation of which changes would require a new agreement. For this release, funded agreements are immutable; negotiated scope changes become a future version or project rather than an editable promise.

### 3. Evidence and settlement timeline

Combine submissions, approvals, comments, and linked contract events in a useful timeline. Label each event's source. A comment is not a transaction; a pending transaction is not confirmed funding. Keep delivery evidence private unless its publication is explicitly agreed.

### 4. A portfolio receipt

After settlement, publish an opt-in work summary alongside a link to verifiable contract facts. This is a record of a collaboration, not a transferable collectible or an unqualified skill certificate. Distinguish client-approved settlement, timeout settlement, and reviewer-resolved settlement.

## Two honest demo modes

1. **Explore example:** no wallet or account; fictional people and projects; explicitly labeled illustrative data. Any interactive state changes are isolated to the example and resettable.
2. **Try the testnet:** real authentication, database writes, and contract interactions with clearly named test tokens. A public seeded receipt can link to an actual testnet transaction.

Keep example data isolated from real accounts. The UI must not count example jobs as actual paid work or show a simulated balance as a live wallet balance.

## User journey

```text
Explore community -> open brief -> request the work -> client selects member
    -> both accept agreement -> client deposits test tokens
    -> professional submits delivery -> client reviews
    -> settlement -> optional public work receipt
```

Sample content should span disciplines: a neighborhood cafe identity, a booking page for an independent tutor, and product copy for a local maker. Use fictional entities, clearly labeled in demo mode. No assumed student identity, fake testimonials, invented customer counts, or security-audit badges.

## Roles and trust

- Visitor: browse public community, profiles, and public receipts.
- Member: maintain their profile, request work, and submit assigned work.
- Client: publish briefs, select a member, deposit funds, and review their projects.
- Community moderator: manage community membership/listings and remove abusive content.
- Agreed reviewer: address explicitly selected in an agreement; can resolve only disputes authorized by that agreement.

A moderator does not gain permission to move funds by editing a database role. The client and professional must accept the reviewer before funding. Membership, endorsements, and settlement records do not guarantee quality or eliminate collusion.

## Payment policy to finalize before contract coding

One exact mock ERC-20 asset, one EVM testnet, one client, one professional, one deliverable per agreement. No real-money launch in this submission.

Normal states: proposed -> accepted -> funded -> submitted -> settled. Cancellation and dispute are explicit branches. The interface must distinguish actual transferred funds from any outstanding claim.

Required rules:

- Client, professional, and reviewer are recorded in the accepted agreement; reviewers cannot be either contracting party.
- Commitment covers the exact accepted terms. Amount, token, due date, review duration, and reviewer cannot be modified after acceptance/funding.
- The exact deposit is confirmed on chain before work is shown as funded.
- Only the assigned professional can submit; submission records a commitment to fixed evidence.
- Client approval releases the agreed payment. A settled agreement cannot pay again.
- If no submission exists after the delivery deadline and agreed grace period, the client can claim a refund under the accepted policy.
- After submission, the client has a fixed review window. If it expires without a dispute, the professional can submit a claim transaction. Time passing by itself does not send funds.
- Either participant may raise a dispute during the permitted review period. The named reviewer may resolve the active amount to the professional or return it to the client within a fixed period.
- Reviewer inactivity must have a bounded, disclosed fallback. Proposed prototype rule: after the resolution window, either party may trigger a 50/50 split of the disputed amount, with rounding assigned deterministically. This is an explicit experimental policy, not a claim of fair arbitration. Surface it before acceptance.
- Mutual cancellation requires both participants' authenticated approval of the same cancellation allocation.
- Every terminal path accounts for the entire deposit; separate projects cannot spend one another's balances.
- Backend data is never an authority for payout eligibility. Document direct contract recovery actions.

Keep revisions as discussion before acceptance or within the fixed review period; comments do not silently reset contractual clocks. Advanced change orders are deferred.

If these paths cannot be implemented and tested by the deadline, narrow the claimed prototype functionality and feature surface. Do not label incomplete or simulated payment paths as live escrow functionality.

## Technical plan

The project folder currently has no application stack. The following stack was proposed to the user and is the planning baseline; check any new constraint before installing packages.

| Layer | Selection | Purpose |
| --- | --- | --- |
| App | Next.js + TypeScript | Public pages and authenticated application in one project |
| UI | Tailwind CSS and accessible Radix primitives | Custom visual system with established dialog/menu behavior |
| Motion | Motion for React, only where useful | Responsive interactions and one coordinated landing sequence |
| Contract access | wagmi + viem | Wallet selection, reads/writes, network and receipt state |
| Authentication | Supabase Auth Ethereum sign-in | Verified wallet ownership and database authorization |
| Data | Supabase Postgres with tested policies | Profiles, community, projects, requests, submissions, comments |
| Contracts | Solidity, OpenZeppelin, Hardhat | Escrow, test asset, tests, and repeatable deployment |
| Network | Base Sepolia, chain ID 84532 | One clearly labeled testnet |
| Deployment | Vercel for web; configured Supabase project and RPC | Early live preview followed by submission URL |
| Checks | TypeScript, contract tests, critical browser flows | Catch meaningful correctness and integration failures |

Use versions that are mutually compatible when implementation begins; do not copy stale package versions from a plan. Use existing established authentication and token libraries. No custom cryptography.

Browse public data without authentication; require verified sign-in only for writes or personalized access. Wallet connection alone is not authentication. Use Supabase's supported Ethereum authentication rather than inventing a challenge/signature system under the deadline.

Keep server-only secrets out of browser bundles. Protect all exposed database tables with explicit grants and row policies. Apply ownership/participant checks in backend handlers and database policies. Record wallet links based on verified authentication rather than a writable profile field.

Store profiles, briefs, requests, and private evidence off chain. Store terms/evidence commitments, participant addresses, deadlines, and settlement state on chain. Hashes do not prove the quality of work or make low-entropy/private information confidential. Avoid putting personal data or private delivery text in public contract events.

For the short deadline, read each project contract directly and refresh after confirmed receipts. Avoid building a custom indexing service. Show a last-refresh indicator and a recoverable RPC error when live state cannot be fetched.

External setup needed during implementation: hosting account, Supabase project values, an RPC provider if necessary, and testnet gas. A custom domain is optional. Do not delay the first deployment for branding or a domain purchase. Provide a complete environment template without credentials; record any unavailable integration explicitly.

## Data model

Profiles; communities; memberships; projects; work requests; accepted agreement snapshots; submissions; project comments; settlement references; optional endorsements; publication consent records.

Use database identities for access control and verified wallet ownership for transaction roles. Off-chain project status can cache chain status but cannot override it. Public receipts must expose only an explicit public projection of the record. Internal moderation notes and private evidence never belong in that projection.

## Deadline execution plan

| Window (IST) | Work | Exit condition |
| --- | --- | --- |
| Dec 28, first session | Scaffold, tokens, application shell, deployable example; specify contract transitions | A live preview loads, and the core project-room design is reviewable |
| Dec 28, remaining work | Community/profile/brief views; database/auth setup; tested single-deliverable contract | Core UI has working navigation; contract paths pass locally |
| Dec 29, first work block | Connect create/select/accept/fund/submit/review flows; deploy testnet contract | Two test accounts finish an actual testnet project |
| Dec 29, second work block | Receipt, example mode, responsive polish, failure recovery; deploy complete app | Working public submission URL with real transaction verification |
| Dec 30, early | Smoke test live URL, fix blockers, README/screenshots/demo recording; submit | Link is submitted and repository setup is reproducible |

The exact work blocks depend on implementation start time and external-service access. This is a tight delivery target, not a guarantee. Keep a live preview available as soon as possible and cut optional features before compromising the complete flow.

Cut order if needed: endorsements -> comments beyond submission notes -> advanced profile filtering -> decorative motion. Preserve deployment, agreement acceptance, actual settlement, truthful receipt, and mobile usability.

## Validation and release bar

- Contract: authorization, acceptance lock, exact funding, valid transitions, duplicate actions, no-submission refund, review expiry, disputes, reviewer inactivity, cancellation, accounting conservation, and separate-project balances.
- Authentication/data: another user cannot edit a profile or read private project evidence; changing a role in the UI does not grant backend access.
- Browser: visitor can explore; client and professional can finish the flow; rejected signatures and wrong network are recoverable; refresh does not fake or lose transaction state.
- UI: usable at narrow mobile and desktop widths, keyboard-accessible forms/dialogs, visible focus, measured contrast, reduced motion, no horizontal overflow.
- Live deployment: verify production environment values, public routes, deep links, auth origin, network labels, contract address, and explorer links from a fresh browser session.
- Showcase: README, architecture/state diagram, environment template, test command, source-verified contract where available, screenshots, a concise narrated demo, and honest limitations.

Use meaningful checks; do not create tests that simply restate static marketing copy or a CSS implementation.

## After December 30

1. Small teams with role-based contributions and payout splits accepted by every participant before funding.
2. Multiple milestones and versioned change orders affecting only unsettled future work.
3. Optional GitHub OAuth ownership verification and selective public-repository imports.
4. Community-specific reviewers, endorsement moderation, and revocable attestations where they solve an actual interoperability need.
5. Mentor review sessions, richer notifications, and private attachments with access policies.
6. More communities after the first one has useful activity.
7. Optional brief-writing assistance, with user approval and no authority over payout or dispute decisions.

These are roadmap features, not promises for the submission build.

## Official implementation references

- Supabase Ethereum authentication: https://supabase.com/docs/guides/auth/auth-web3
- Supabase JavaScript authentication method: https://supabase.com/docs/reference/javascript/auth-signinwithweb3
- Supabase database authorization: https://supabase.com/docs/guides/database/postgres/row-level-security
- OpenZeppelin token utilities: https://docs.openzeppelin.com/contracts/5.x/api/token/erc20
- Base Sepolia: https://docs.base.org/get-started/connect-to-base

Visual source of truth: [Fieldwork design system](../design-system/fieldwork/MASTER.md).
