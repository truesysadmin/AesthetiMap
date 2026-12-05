# Design master

Measured from `frontend/style.css` on 2026-12-06. Change this file in the same commit as the CSS.

## Direction

- Product: makes printable map posters of a city, with a live preview, for people who want a print for a wall
- Character: quiet, gallery, precise
- World: a framed print on a pale table, with a museum label under it
- Moments: the poster preview itself and the theme thumbnails
- Signature: the museum label under the poster with the scale ruler and the coordinates in mono

## Brand

- Logo: text only, no mark
- Colors: near-black accent on a pale grey table, the poster carries the color
- Fonts: Instrument Sans for the interface, IBM Plex Mono for figures, Roboto only inside the poster

## Tokens

- Source: `:root` in `frontend/style.css`
- Accent: #171717 (also the focus outline)
- Neutral ramp: warm grey. Table #e9e9ea, panel #ffffff, text #23201d, secondary #5d5750, muted #766f67, hairline rgba(35,32,29,.14)
- Negative: #b42318
- Type families: Instrument Sans, IBM Plex Mono for figures
- Type scale: 12, 13, 14 (base, line height 1.5), 15, 22. 11 only in the poster caption. Keep to these sizes

## Density and motion

- Control height: 40px on desktop, 44px minimum below 960px (touch)
- Panel: 336px left column, padding 24px
- Depth: one soft shadow on the panel (0 0 48px rgba(25,22,18,.10)), hairlines elsewhere
- Spacing base and radius scale: 4px base; radius 2, 4, 6, 8, round for dots
- Allowed motion: opacity, transform, color, border-color, box-shadow; 120 to 200ms with --ease cubic-bezier(0.2, 0, 0, 1). The width transition on the progress bar is the one exception
- Reduced motion: transitions off under prefers-reduced-motion: reduce
- Breakpoints: 1199/960 (compact caption), 959 (single column, touch sizes), 479 (narrow phone)

## Component patterns

- Theme thumbnail: aspect 3/4, radius 2, shadow lifts 2px on hover
- Segment and button: 40px high (44px touch), radius 4, 13px text
- Museum label: 12px text with 20px line height, mono figures, ellipsis instead of wrapping

## Checks

- `node <unslop>/scripts/design-audit.mjs --url <page> --gate` must end with PASS or PASS WITH WAIVERS
