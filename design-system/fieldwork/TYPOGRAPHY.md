# Fieldwork typography

## Selected pairing

**Instrument Sans** carries the wordmark, hero, section headings, project titles, and large amounts. **DM Sans** carries paragraphs, navigation, forms, messages, and supporting labels. The graphite/porcelain palette and the three-chapter project folio remain the basis of the layout.

Instrument Sans brings a sharper, more individual display voice than the preceding rounded Outfit wordmark and Work Sans hero. DM Sans supports the practical reading tasks of an application: scanning budgets, editing a brief, confirming terms, and reading messages. This is a design choice for Fieldwork, not a claim of a universally best typeface.

Manrope, DM Sans used alone, and Instrument Sans were compared as candidates. A contrasting editorial serif would move the interface toward a publication; retain a clear sans-serif system appropriate to the requested Apple-like product direction. The type search supported DM Sans for premium product interfaces, and the Instrument designers' own specimen supplied the display direction.

## Type settings

- Hero: Instrument Sans 600, tracking -0.055em, line height 1.08; size remains responsive and must retain its two complete sentences at tested widths.
- Wordmark: Instrument Sans 650, tracking -0.045em, retaining the existing door mark.
- Section titles and project titles: Instrument Sans 550, tracking between -0.035 and -0.042em.
- Body: DM Sans 400, automatic optical sizing, subtle tracking (-0.008em), comfortable existing line lengths and leading.
- Buttons and labels: DM Sans 500–550, with clear emphasis and no change to accessible names.
- Amounts: tabular figures and medium display weight.

## Delivery and sources

Two WOFF2 files are bundled from the installed Fontsource packages and loaded through `next/font/local`. Both are preloaded, use swap rendering, and use Next.js's adjusted Arial fallback. The DM Sans file retains its optical-size axis. Visitors make no font requests to Google, Fontshare, or another external font CDN. The old Outfit and Work Sans dependencies are removed.

Both selected families are distributed under OFL-1.1; license files remain included with their installed packages. Sources: [Instrument's original repository](https://github.com/Instrument/instrument-sans), [Google Fonts' DM Sans description](https://github.com/google/fonts/blob/main/ofl/dmsans/DESCRIPTION.en_us.html), [Instrument Sans package details](https://fontsource.org/fonts/instrument-sans), and [DM Sans package details](https://fontsource.org/fonts/dm-sans).

Check real rendering and loaded font resources, not just CSS family names. Review small controls and paragraphs, both color themes, the mobile header, folio scenes, and long headings. Refresh the repository screenshots after the final spacing pass.
