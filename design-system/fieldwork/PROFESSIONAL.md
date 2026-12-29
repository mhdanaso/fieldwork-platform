# Fieldwork refinement: a workspace for clear agreements

The palette and miniature workspace hero below have been superseded by [PRODUCT-HERO.md](PRODUCT-HERO.md), following the owner's feedback. The account and messaging behavior remains in use.

## Direction

Keep Fieldwork's original typography and recognizable door mark. Replace the decorative floating-paper hero with a composed, interactive project workspace. A reader can inspect the product before any wallet prompt. Public examples remain explicitly fictional; authenticated community and chain actions stay distinct.

Palette: cloud `#f8f9fc`, paper `#ffffff`, graphite `#20212b`, secondary ink `#606474`, line `#e2e4ec`, iris `#6058d4`. Dark: graphite canvas `#14151a`, raised surface `#1d1f27`, readable ink `#f1f2f7`, secondary ink `#b0b3c4`, line `#383b49`, light iris `#a7a1ff`. Iris is the single interface accent; original project artwork can retain its own colors. Semantic errors use distinct text and an error label. The initial iris was slightly darkened after measuring its contrast against tinted status labels.

Outfit carries the brand and headings; Work Sans carries readable descriptions and forms. Headings align left. Spacing progresses from 8px control gaps to 24–32px panels and 80px sections. Navigation floats quietly above the content, with account access consistently at the right.

```
logo | projects / people / how / workspace | theme | sign in

Good work.                 Interactive workspace
Clear agreements.         project / scope / delivery
explanation + preview     deliverables + budget + timeline

public project examples → how it works → actual public receipts
```

## Critique and choices

The generic design search first suggested a vibrant marketplace with a testimonial carousel and multiple accents. That does not fit an early prototype with no verified customers. A narrower professional-productivity search supported an interactive demo, simpler surfaces, and clear sign-in. Use those structural principles, retain the existing local fonts, and omit testimonials and invented activity. Avoid decorative gradients, unread counts without a backend source, and motion on every card.

## References inspected

- [Contra](https://contra.com/): public discovery and a distinct sign-in path; [project communication](https://contra.com/features/discover) supports contextual messages.
- [Linear](https://linear.app/): concise navigation, clear account action, and an inspectable workspace preview. Used as hierarchy inspiration, not copied artwork or components.
- [Lusion v3 on Awwwards](https://www.awwwards.com/sites/lusion-v3): expressive interaction and visual pacing. Translate the idea into restrained staggered entry and scroll-linked progress appropriate to a work platform; no WebGL or scroll hijacking.
- [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security): database-enforced participant access for application messages.

## Motion and behavior

One staggered hero entrance; below-fold groups reveal once. Scroll-linked document progress and the how-it-works rail use transforms. Controls respond with brief color/opacity/transform feedback. Content is present without animation support. Reduced motion cancels animation and smooth scrolling; reduced transparency replaces glass with opaque surfaces. Theme follows the system until explicitly changed, persists locally, and initializes before hydration.

Messaging is a small application-scoped panel in the live workspace, backed by a separate migration. It uses plain text, participant-only policies, confirmed send feedback, and polling only while open and visible. No email or push delivery, attachments, typing indicators, or end-to-end encryption is implied.
