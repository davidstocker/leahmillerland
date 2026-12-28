# leahmiller.land

Single-page placeholder for Leah Miller. No build step, no dependencies.

    index.html      the page — the only copy is the name and the tagline
    styles.css      background layers, type, ladybug element
    app.js          the ladybug behaviour
    assets/         painting (webp + jpg fallback), ladybug sprite, favicons
    assets/fonts/   self-hosted Mystery Quest (woff2, latin + latin-ext)

## Type

**Mystery Quest** — the closest free face to the curly hand-drawn alphabet in
the reference: upright, monoline, with the same spiralled terminals. It is
self-hosted, so there is no Google Fonts request at runtime.
**Princess Sofia** is bundled as an alternate; to try it, change one line in
`styles.css`:

    --display: "Princess Sofia";

### Colour

The copy is `#992823` — sampled from the deepest red in the ladybug's shell
(the darkest well-populated bucket of saturated red pixels in the sprite). The
tagline sits a half-step lighter at `#a2372f`. Both carry a hairline black
outline (`-webkit-text-stroke`, 45% black, 1.6px on the name and 0.6px on the
tagline, with `paint-order: stroke fill` so the stroke sits behind the fill) —
just enough edge to hold the letterforms against the busy painting. All four
values are tokens at the top of `styles.css`: `--ink`, `--ink-soft`,
`--outline`.

## Background

Three layers cut from the same painting, so no edge is ever visible at any
aspect ratio:

1. a heavily blurred copy scaled past the viewport — always fills the frame,
2. the sharp art on top, feathered into it with a radial mask,
3. a whisper of a vignette plus a warm glow behind the copy.

The page background colour (`--canvas`) is the painting's average tone, so even
a first paint before the image lands matches it.

## Ladybugs

`app.js` sends a visit every 22–58s. A visit is one bug about half the time,
two or three the rest, arriving a second or two apart, and never more than
four on screen at once. Each walks in from a random edge, meanders between
points inside the frame with a crawling sway and the occasional pause, then
after ~16s picks the nearest edge and strolls off. They pass over the type,
not under it. Nothing runs when the tab is hidden, and the whole thing is off
under `prefers-reduced-motion`.

Cadence lives in the constants at the top of `app.js` — `GAP`, `GROUP`,
`MAX_BUGS`, `LIFETIME`.

## Run locally

    python3 -m http.server 4173     # then open http://localhost:4173

## Deploy

    vercel deploy --prod            # then point leahmiller.land at the project
