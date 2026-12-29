# Fieldwork design system

Status: implemented visual direction for the December 30 release. The current palette, header, and folio are specified in [PRODUCT-HERO.md](PRODUCT-HERO.md); the current Instrument Sans/DM Sans system is specified in [TYPOGRAPHY.md](TYPOGRAPHY.md). Those notes supersede the older palette and type choices below. [REFINEMENT.md](REFINEMENT.md) retains the earlier glass and motion rationale. `globals.css` and `studio.css` supply the original application structure; `refined.css`, `hero-folio.css`, and `typography.css` supply the subsequent product refinements.

## Identity

Fieldwork is a small creative community for independent professionals. Membership is based on relevant skills and shared work, with no student requirement. The interface should feel like a thoughtfully organized shared studio: capable, welcoming, and quietly expressive.

Primary job: help a person understand the opportunity, the people, the agreement, and the next action.

Current headline: **Good work. On clear terms.**
Primary actions: **Explore the community** and **Try the example**. Wallet sign-in stays in the header. Transaction buttons describe their consequence: **Deposit test tokens**, **Submit delivery**, **Approve payment**, **Open dispute**.

## Skill findings and editorial decisions

The frontend-design skill supplies the subject-led design process and critique standard. ui-ux-pro-max searches returned progressive disclosure, a minimal workspace, legible interaction states, and an applicable Outfit/Work Sans pairing. A targeted form search returned focusable error summaries and preservation of entered values after validation failure.

The automated default indigo palette and editorial font suggestion were too generic for the selected identity. Replace them with the marine/blue palette below and the geometric/humanist pairing. Keep the useful progressive disclosure and accessibility guidance. Search results are recommendations; these choices form the actual design system.

## Palette

| Token | Hex | Role |
| --- | --- | --- |
| Chalk | #F6F7F3 | Canvas and quiet negative space |
| Paper | #FFFFFF | Document surfaces and dialogs |
| Forest | #183F38 | Primary text, navigation, strong anchors |
| Pale leaf | #E4ECCD | Studio surface and selected controls |
| Work blue | #3154D5 | Primary actions and interactive emphasis |
| Confirmed teal | #26745D | Confirmed funding and completed actions |
| Review amber | #98652B | Review deadlines and attention states |

Derive subtle surface/border tints from this palette. Add a semantic destructive red only when needed for errors or destructive actions. Check every actual foreground/background pairing before release; do not assume that a named palette is automatically accessible. Never rely on color alone to indicate money or agreement status.

## Type and spacing

- Outfit, weights 500–700: wordmark, main headings, and concise project titles.
- Work Sans, weights 400–600: body, forms, navigation, and activity.
- Use tabular numerals for amounts and dates, not a monospace font for every label.
- Body: 16px baseline, about 1.5 line height. Keep reading widths below approximately 75 characters.
- Heading scale: approximately 64–90px desktop hero, 43–61px small-phone hero, 42–65px page heading, and 25–49px supporting headings. Adapt to actual text wrapping.
- Spacing scale: 4, 8, 12, 16, 24, 32, 48, 64, 96px. Use denser spacing for transaction history and more space for briefs.
- Sentence case, precise labels, and visible field labels. No decorative numbering unless it represents an actual sequence.

Load fonts through the chosen framework's supported optimized path. Keep reasonable system fallbacks so layout is usable before fonts load.

## Layout exploration

Considered: an avatar-led social feed and a document-led studio. Select the document-led studio because the central activity is delivering paid work; the people remain visible around the project.

Landing concept: left-aligned promise beside one interactive shared project desk. Supporting sections show opportunities, the agreement flow, and the people involved. Use actual fictional example content labeled as a demo, with no fabricated social proof.

```text
Fieldwork           Projects   People   How it works         Open workspace

Independent work,                 [ sample client brief               ]
with people you know.            [ deliverable / due date / amount   ]
                                 [ member contribution / acceptance  ]
Explore projects                 [ agreement -> funded -> delivered  ]
Explore an example               [ settlement receipt                ]
```

Application concept: a compact community rail, central working document, and contextual next-action column. Use the action column for funding status and review deadlines rather than generic analytics.

```text
Community rail  |  Project title, participants, agreement version |  Funding
Projects        |  Deliverable and acceptance criteria            |  Deadline
People          |  Delivery link and submission                   |  Next action
My work         |  Evidence and activity timeline                 |  Agreement
```

On mobile, put current status and the next valid action before long history. Collapse navigation, stack columns, and preserve readable project titles. Use a sticky action area only if it does not obscure content, focus, or the mobile keyboard.

## Distinctive components

1. **Shared project desk:** an interactive brief with participant context and a short state journey. The one main expressive element on the landing page.
2. **Agreement sheet:** strong content hierarchy, acceptance criteria, version, participants, and payment policy in a readable document layout.
3. **Payment ribbon:** deposited, pending review, and settled amounts with text labels and numbers. It must reflect actual data source and state.
4. **Evidence timeline:** distinguish human comments, submitted links, and confirmed contract events through icons and labels.
5. **Work receipt:** printable/readable public summary with opt-in project details and source verification links.

Vary component shapes according to purpose: document surfaces about 12px radius, compact controls about 8px, avatar circles only for people. Borders separate information groups; shadows indicate elevation rather than decorate every block.

## Interaction and motion

- One coordinated landing introduction, then quiet UI. Avoid perpetual motion that competes with reading.
- Brief and example interactions should reveal a consequence: agreement accepted, funding confirmed, delivery submitted, receipt opened.
- Standard control feedback around 150–220ms; larger contextual changes around 220–320ms if appropriate.
- Respect reduced motion. All functionality remains usable without animation, dragging, or hover.
- No Three.js dependency for this deadline. The distinctive project desk can be built with semantic HTML, SVG accents, and lightweight motion.
- Use consistent SVG icons; no emoji substitutes for interface icons.

## Transaction and form behavior

- Distinguish wallet connection, authentication, token approval, transaction submission, receipt confirmation, and final settlement.
- Explain amount, token, network, recipient, and consequence before requesting a signature.
- A rejected wallet prompt returns to a recoverable state and preserves entered data.
- Failed form submission keeps values, marks fields inline, and focuses a linked error summary.
- Dialogs have a focus trap and restore focus; links and buttons use their correct semantics.
- Avoid announcing transaction success solely from a click or transaction hash. Read the confirmed outcome and refresh contract state.
- Clear empty states explain how to post a project or open an example.

## Accessibility and quality checks

Keyboard navigation; visible focus; labeled controls; error messages associated with fields; readable contrast; at least 44px touch targets; non-color state cues; reduced motion; alt text for informative images; appropriate live announcements for asynchronous states.

Review screenshots at approximately 375px, 768px, and 1440px widths. Check real long names, titles, wallet addresses, loading states, and failed transactions. Acceptance is based on the actual rendered screens, not the token list alone.

## Critique before release

- Does the first screen explain shared paid work without a verbal introduction?
- Can someone identify whether funds are actually deposited?
- Are people and their work more prominent than decorative metrics?
- Can a visitor explore the example without an account or wallet?
- Do the private and public views expose only intended information?
- Is motion useful, and is the core flow easy on a phone?

Remove decorative elements that do not help answer these questions. Keep the shared project desk as the memorable element and let the rest of the site support it.
