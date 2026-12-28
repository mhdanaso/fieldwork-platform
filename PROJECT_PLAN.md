# WorkPact: original research proposal (superseded)

The user selected **Fieldwork**, open to anyone with relevant skills, with a live-link submission due **December 30, 2026**. The current implementation scope is in [docs/FIELDWORK_PLAN.md](docs/FIELDWORK_PLAN.md), and the visual direction is in [design-system/fieldwork/MASTER.md](design-system/fieldwork/MASTER.md). The material below is preserved as earlier research and must not be treated as the current feature list or schedule.

Status: proposal only. No application implementation has started.
Working name: WorkPact; brand and domain availability have not been checked.
The hackathon link, rules, deadline, team size, and required chain are still unknown.
Recommendation assumes a general Web3 track and approximately 1–2 weeks of focused work. Reassess against the actual brief before committing.

## Recommendation

Build a milestone agreement and payment workspace for student freelancers and independent developers who already have a client.

Pitch: Agree on the work. Confirm the money is deposited. Deliver a milestone. Get paid under rules both sides accepted.

The product is a bring-your-own-client tool. A job marketplace, bidding system, and customer acquisition network are outside the initial scope.

## Research and selection

These are qualitative product judgments, not measured market scores or guarantees of winning.

| Direction | Strength | Main constraint | Decision |
| --- | --- | --- | --- |
| Freelance milestone agreements | Programmable custody directly supports the workflow; easy to demonstrate with two users | Existing competitors; disputes and wallet onboarding need careful treatment | Recommended for portfolio value and feasible end-to-end implementation |
| Repair and resale passport | Tangible QR demo and circular-economy relevance | A blockchain cannot verify a physical repair; existing product-passport platforms cover much of the concept | Strong alternative for a sustainability track |
| Transparent community funding | Understandable social impact and visible money movement | Evidence of real-world impact still depends on trusted reviewers; funding platforms already exist | Prefer only with access to a real organization |
| Portable skills credentials | Recruiter-friendly verification experience | Issuer adoption is difficult; credential verification alone does not require a blockchain | Better as a later feature than the whole project |

Evidence:

- The ILO discusses non-payment, clear review periods, understandable terms, and neutral dispute review in its report on digital labour platforms. This supports the problem framing; it does not validate demand for our particular solution. https://www.ilo.org/sites/default/files/wcmsp5/groups/public/%40dgreports/%40dcomm/%40publ/documents/publication/wcms_645337.pdf
- The World Bank describes income uncertainty and limited protections in online gig work. https://documents1.worldbank.org/curated/en/099071923114540864/pdf/P1773020d2b6d40c60b15204f4f7eb4a655.pdf
- LaborX already offers digital contracts, escrow, milestone settlement, and disputes. We must acknowledge this rather than present escrow as a new invention. https://laborx.com/about-us
- ITU reports 62 million tonnes of e-waste generated in 2022 and 22.3% documented formal collection and recycling. This supports the repair-passport alternative, but does not demonstrate that passports would reduce this waste. https://www.itu.int/en/ITU-D/Environment/Pages/Publications/The-Global-E-Waste-Monitor-2024.aspx
- Arianee already offers QR access, product history, maintenance, and ownership transfer. https://www.arianee.com/en/platform/passport-portal
- The W3C credential model describes issuer-holder-verifier claims; blockchain is not an inherent requirement of that model. https://www.w3.org/TR/vc-data-model/
- Giveth is an existing public-goods funding product. https://www.giveth.io/

The proposed differentiation is a focused workflow for first engagements: understandable agreement terms, funded milestone visibility, explicit review deadlines, and consent-based shareable completion receipts. This is a product hypothesis, not a verified unique feature set.

Before expanding beyond a demo, interview 3–5 freelancers and 1–2 clients about their last payment disagreement, current payment tools, and willingness to use a wallet. Prioritize observed behavior over hypothetical enthusiasm. If crypto onboarding is a deal breaker, acknowledge that in the product assessment.

## Why Web3 is useful here

A normal database can store contracts, messages, and project status. It cannot itself hold an asset and enforce payout rules independently of our application server. A smart contract can hold the demo funds and apply the agreed transitions.

Keep the boundary explicit:

- On chain: participant addresses, committed terms, milestone amounts, deadlines, funding and settlement status, evidence commitments, and settlement events.
- Off chain: account preferences, private agreement text, attachments, notifications, and searchable project summaries.
- The database is a cache for payment status; contract reads are authoritative.
- Provide a small recovery interface and documented direct-contract interactions so a broken backend does not have to block settlement.
- An evidence hash demonstrates a commitment to particular bytes. It does not prove that the work is good or that a client is honest.
- A completion receipt demonstrates recorded settlement and any explicitly signed approval. It does not prove identity, skill level, or freedom from collusion.

## Target user and example

A student developer agrees to build a website for a small business. Both accept three deliverables and a review policy. The client deposits all agreed test tokens before work begins. The developer submits a preview for the first deliverable; the client reviews and releases only that milestone's payment.

Use fictional participants and clearly labeled demo amounts. No real customer or personal data is needed for the hackathon.

## Proposed full MVP

1. Public landing page with an interactive, clearly labeled sample agreement and no wallet requirement to explore.
2. Wallet connection for actions; separate freelancer and client identities in the demo.
3. Agreement builder: up to three sequential milestones, amount, acceptance criteria, delivery dates, review period, and agreed mediator policy.
4. Invitation link: both parties inspect and accept the same terms commitment; funding cannot silently change those terms.
5. Funding confirmation: exact amount and token displayed; distinguish wallet approval, transaction submission, and confirmed funding.
6. Project workspace: deliverables, evidence links, milestone timeline, available actions, and payment history.
7. Review and settlement: approve, request an explicitly agreed revision, or open a dispute under the accepted policy.
8. Receipt page: verify contract settlement without signing in; display project details only with explicit publication consent.
9. Testnet deployment with published contract source, automated contract tests, and a reproducible demo setup.

No custom speculative token, multi-chain deployment, job board, bidding system, AI judge, or full chat platform in the MVP. Optional AI assistance for drafting acceptance criteria is a later feature and must not decide payouts.

## Contract behavior to specify before coding

Happy path: proposed -> accepted -> funded -> milestone submitted -> approved -> paid. Repeat for sequential milestones, then mark the agreement completed.

The accepted agreement must specify the following, rather than leave it to frontend behavior:

- Full funding before starting; exact supported token only; no arbitrary token support.
- Participant authorization, distinct roles, and locked terms after acceptance/funding.
- Submission and review windows, including a bounded revision policy. A revision request cannot reset a timer indefinitely.
- Release after approval, or an explicit claim after an undisputed review window expires. Time passing does not send a transaction by itself.
- A funded milestone cannot be unilaterally refunded merely because the client changes their mind while work is in progress.
- A delivery deadline and grace period for a milestone with no submission; define who can claim a refund and how future milestones terminate.
- Disputes freeze the active milestone. A mediator chosen by both participants can allocate that milestone within its deposited amount.
- Mediator inactivity needs a bounded fallback agreed in advance. Proposed demo policy: after a fixed resolution window, split the active disputed milestone 50/50 and return unstarted milestone funds to the client. This is a prototype product choice, not a claim of fair arbitration; make it prominent before acceptance and validate it with users.
- Mutual cancellation defines allocations and requires both parties' approval.
- Define exact deadline boundary semantics and prevent double settlement.
- Terminal paths account for every deposited unit; one agreement cannot spend another agreement's balance.

Use established OpenZeppelin components where applicable. Their availability does not make a custom contract audited. Testnet funds only for the hackathon; production use requires a separate security and operational review.

References: https://docs.openzeppelin.com/contracts/5.x/api/token/erc20 and https://docs.openzeppelin.com/contracts/5.x/api/utils

## Proposed technical stack

The folder has no detected application stack. These are recommendations, not existing project constraints.

| Area | Recommendation | Reason |
| --- | --- | --- |
| Web | Next.js + TypeScript | Public receipt pages and interactive app in one codebase |
| UI | Tailwind CSS + accessible Radix primitives | Custom visual design with established interaction primitives |
| Wallet and contract access | wagmi + viem | Typed EVM reads, writes, and transaction state |
| Contracts | Solidity + OpenZeppelin + Hardhat | A TypeScript-oriented toolchain appropriate to this Windows workspace |
| Chain | Base Sepolia, unless the event requires another chain | EVM testnet; one deployment target keeps scope manageable |
| Demo payment asset | Clearly named mock ERC-20 test token | Reproducible funding without pretending it is real USDC |
| Private metadata | Supabase Postgres and private object storage | Project metadata and access-controlled attachments |
| Verification | Contract reads plus emitted events | Backend data does not become the authority for funds |
| App checks | Playwright plus type checking | Verify the real agreement and settlement flow |

Do not publish private files to public IPFS by default. A public content hash does not make a publicly accessible attachment private. If a sponsor requires decentralized storage, use deliberately public demo evidence or a separately designed encrypted workflow.

Base documents Base Sepolia as chain ID 84532. Public RPCs are rate limited and best effort; use a configured provider for the deployed demo if needed. https://docs.base.org/get-started/connect-to-base

## UI direction

Skills consulted: frontend-design and ui-ux-pro-max. The latter returned an appropriate clean flat workspace direction, progressive disclosure, and interaction/accessibility guidance. Its generic indigo palette and editorial font pairing were not specific enough to this product, so the following is a deliberate custom proposal.

Concept: an approachable agreement desk. The agreement and money timeline are the distinctive elements; surrounding navigation stays quiet.

Palette:

- Mist #F3F6FA: application canvas.
- Paper #FFFFFF: document surface.
- Ink #172B4D: primary text and navigation.
- Cobalt #2457D6: primary actions.
- Teal #087F6D: confirmed funding and paid states.
- Amber #9A5A00: review and time-sensitive states.

Typography proposal: Manrope for headings and Source Sans 3 for body and forms. This is a custom design choice; load locally during implementation if licensing and setup permit. Use tabular numerals for amounts and timestamps, sentence case labels, and readable line lengths.

Layout:

```text
Landing
  WorkPact          How it works   Example agreement    Open workspace
  Start work with payment          Interactive sample agreement
  already in place.               with milestone and funding states
  Create an agreement             View an example

Workspace
  Navigation | Project agreement and deliverables | Payment timeline
             | Current milestone and evidence    | Review deadline
             | Review history                    | Next valid action
```

On mobile, put the current action and funding status before secondary history. Use a compact navigation pattern and one primary action per step.

Design priorities:

- Signature visual: a segmented payment ribbon that distinguishes deposited, in review, and released amounts with text as well as color.
- Accessible focus, labeled inputs, keyboard navigation, readable contrast, reduced-motion support, and at least 44px touch targets.
- Human-readable action previews explaining recipient, amount, network, and consequence before opening a wallet.
- Honest states: awaiting wallet, submitted, confirming, confirmed, failed, and rejected are distinct.
- Empty states lead to creating or opening an agreement; errors explain the recovery action.
- No invented customer logos, reviews, usage numbers, or misleading security badges.
- One purposeful transition when a milestone is paid; avoid constant background motion.

Review actual screens at mobile, tablet, and desktop sizes during implementation. The color proposal still needs measured contrast checks in its final component combinations.

## Build sequence and effort

Provisional full scope: roughly 7–10 focused build days for a developer comfortable with React, with additional time if Solidity is new. This is an estimate, not a guaranteed deadline.

| Stage | Deliverable | Exit condition |
| --- | --- | --- |
| 1. Event fit and product definition | Confirm requirements, user scenario, scope, terms policy | Allowed build window and chain established; one demo story agreed |
| 2. Design | Tokens, landing page, agreement, and workspace prototypes | Core flow understandable without blockchain knowledge |
| 3. Contract | Escrow transitions, accounting, tests, deployment scripts | Normal, timeout, dispute, and cancellation paths pass |
| 4. Vertical slice | Create -> accept -> fund -> submit -> approve -> receipt | Two users complete the flow against a deployed testnet contract |
| 5. Product finish | Remaining screens, responsive layout, error recovery | Failed/rejected transactions recover without corrupting state |
| 6. Showcase | README, demo video, diagrams, verified address | A reviewer can run and understand the project from the repository |

If only 24–72 hours are available, reduce to one milestone, explicit approval and payout, and a verifiable receipt. Omit mediator arbitration and advanced credentials, label the prototype limitations, and prioritize the working vertical slice over extra pages. Use predetermined test accounts on a local chain for repeatable checks; never embed a live private key in client code.

## Meaningful validation

- Contract: unauthorized actions; exact token funding; state transitions; double payout; withdrawal safety; conservation of funds; separate agreement balances; deadline boundaries; refund, revision, cancellation, dispute, and mediator timeout paths.
- Browser: two participants finish the agreement; wrong network, rejected signature, failed transfer, refresh, and duplicate clicks do not fake success.
- Metadata: private evidence requires authorization; submitted evidence commits to a fixed version; publication consent does not expose unrelated attachments.
- Product: a new user can identify whether funds are deposited and what happens next without an explanation from us.

## Demo story

Aim for approximately three minutes, adapting to the actual event rules:

1. Explain the first-client payment problem with one example.
2. Open a clear three-milestone agreement and show both parties' accepted terms.
3. Fund it on the testnet; show the confirmed contract state.
4. Submit and approve the first milestone, then show the changed balances and transaction.
5. Open the public receipt in a separate browser session with no login.
6. Explain the dispute policy and one important limitation: blockchain cannot evaluate the quality of the delivered work.

Timeout and dispute branches can be demonstrated using separately seeded fixtures, clearly labeled as fixtures, and backed by tests. Never imply a local accelerated-clock example is a live testnet transaction.

## GitHub and resume deliverables

- Public repository only when the user is ready; no repository publication has been requested yet.
- README with problem, user flow, screenshots, architecture, stack choices, and tradeoffs.
- Reproducible setup, environment template without secrets, test command, seed script, and deployed addresses.
- Contract source verification and links to actual demo transactions.
- CI for type checking and meaningful tests.
- Short narrated demo, accessibility review notes, and explicit prototype limitations.
- License and third-party/AI attribution consistent with the actual event rules.
- Preserve genuine development history rather than fabricate activity.

Possible resume wording after implementation and verification:

“Built a Web3 milestone-payment application using Next.js, TypeScript, and Solidity, implementing client-funded escrow, explicit review deadlines, and publicly verifiable settlement receipts on an EVM testnet.”

Add only measurements actually collected. Do not claim real users, real funds, an audit, or business impact from a seeded demo.

## Event fit still required

Confirm the event's rules on prior work, AI assistance, team size, eligible chain, and submission artifacts before implementation. ETHGlobal's published example rubric includes technicality, originality, practicality, usability, and wow factor, which informed the comparison; it is not evidence of this unknown hackathon's rules. https://ethglobal.com/events/autonomous/info/details

The initial decision gate is the hackathon brief and the user's choice of direction. Once that is settled, start with the agreement screen and a single tested settlement flow.
