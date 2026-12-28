# December 29 visual refinement

## Direction

A light creative studio with a translucent navigation layer. The door mark, forest-green identity, original project artwork, and locally bundled typography remain the brand anchors. Large, readable content and a tactile project desk carry the personality; glass is reserved for navigation and controls.

## Tokens

| Role | Value |
| --- | --- |
| Canvas | `#F6F7F3` |
| Paper | `#FFFFFF` |
| Forest ink | `#183F38` |
| Pale leaf | `#E4ECCD` |
| Action blue | `#3154D5` |
| Secondary text | `#58675E` |

Outfit is the display and heading face; Work Sans is the reading and interface face. Use 16px body copy, 14px compact UI copy, fluid 56–88px desktop hero type, and 42–58px mobile hero type. Primary text stays left aligned. Use a consistent 1280px content width and fluid gutters.

## Composition

```text
       [ logo | projects · people · how it works · testnet | post ]

       Good work.                  Interactive project desk
       Better company.             on a quiet studio surface
       Short promise + clear CTA   [brief / agreement / delivery]

       disciplines
       considered project briefs
       a clear agreement journey
       real payment / refund records
       people and final invitation
```

The hero enters once. Desk transitions answer a person's selected step. Section introductions use a short, one-time reveal without hiding content before JavaScript runs. Links and controls respond to hover, focus, and press. Native scrolling remains in control; no animation library or scroll interception is required.

## Glass and accessibility

Use a regular, mostly opaque glass material for the sticky navigation, with a subtle reflective edge and moving active indicator. Supply opaque fallbacks for unsupported backdrop filters, reduced transparency, and increased contrast. Mobile navigation uses a dialog with focus management, Escape dismissal, and a visible close button. Keep keyboard focus visible and clear of sticky navigation. Reduced motion disables entrances and movement while preserving content and state.

## Reference decisions

- Apple's [materials guidance](https://developer.apple.com/design/human-interface-guidelines/materials) supports glass on navigation and controls, with content on a distinct layer. This implementation is a CSS interpretation for the web, not Apple's native Liquid Glass API.
- The `liquid-glass` style search matched the navigation material and accessibility requirements. Automatic broad design-system searches suggested dark motion-heavy and purple marketplace themes; neither matched Fieldwork's existing creative-studio identity. Those palettes and testimonial suggestions were not adopted.
- Keep actual test receipts and fictional examples explicitly labeled. No invented testimonials, client counts, or claims of real customer activity.

## Validation

Review landing, project board, people, workspace, forms, and live receipts at narrow mobile, tablet, and desktop widths. Check navigation by keyboard, mobile menu focus and Escape, reduced motion, long labels, and absence of horizontal overflow. Run the existing browser flows after shared component changes.
