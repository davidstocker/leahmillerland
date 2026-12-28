# leahmiller.land

Placeholder landing page for **Leah Miller** — singer, songwriter, multi-instrumentalist.

One name, centred, over a slow-drifting fog.

## The background

`dream.js` renders a single full-screen quad through one fragment shader
(three.js, vendored). Two things happen in it:

**The fog.** A domain-warped fBm field — noise fed through noise twice over,
which is what makes it curl rather than merely scroll. Portland fog pooling up
and to the left, a Southern California sunset low and to the right, over a
night-blue base. It breathes on a ~100-second cycle and dithers its own output
to kill banding in the dark areas.

**The crackles.** Five slots on mismatched periods, each striking a short
jagged bolt every 4–14 seconds that flickers and dies inside half a second —
so one fires every few seconds on average, with real lulls between. Each bolt
is three filaments that diverge and rejoin, drawn against 1-D noise
interpolated *linearly* rather than smoothly: the kinks are the whole point,
they're what make it look struck instead of drawn. The bolt re-rolls its own
shape six times while it burns. Colours run aqua, rose, gold and lilac over a
near-white core.

Both fade toward the centre of the screen, so bolts crackle *behind* the name
rather than through it and the name always wins.

**The strikes.** Click or tap anywhere and a bolt comes down from off the top
of the screen and lands on that exact point — the jag is wide up top and
tapers to nothing at the end, so it reads as struck rather than merely passing
through, and the impact blooms and dies with it over about six tenths of a
second. Four slots cycle, so rapid taps overlap instead of cutting each other
off. Struck bolts hold up a little better than the ambient ones where they
cross the name, since they were asked for.

It pauses when the tab is hidden, and holds a single still frame for anyone
with `prefers-reduced-motion` — who also get no bolt on click, by the same
token. If WebGL is unavailable the canvas hides itself and the flat ink
background stands in.

Type is **Fraunces** (variable, with the `SOFT` and `WONK` axes engaged).

## Privacy

Leah is a minor. This site deliberately contains **no photograph, no email
address, no location, no age, no school, and no social links** — nothing but her
name. No analytics, no cookies, no forms. The only external request is to Google
Fonts; see below to remove even that.

## Structure

```
index.html              the name, and a canvas
styles.css              all styling
dream.js                the fog
vendor/three.module.js  three.js r180 (ESM build — needs both files)
vendor/three.core.min.js
favicon.svg  robots.txt  sitemap.xml
tools/make_figures.py   unused — see below
```

No build step. Plain static files.

## Local preview

```sh
python3 -m http.server 8000
# → http://localhost:8000
```

## Deploy

Any static host. On Vercel, from this directory:

```sh
vercel        # preview
vercel --prod # production
```

Then point `leahmiller.land` at the project in Project → Settings → Domains.

## Notes

- `tools/make_figures.py` generates a cast of drifting dream figures (giraffes,
  a winged grand piano, labradoodles, a whale, a unicorn, a sasquatch, firs,
  palms, a crescent moon, rain, surf, eighth notes) as SVG. That layer was cut
  from the page; the generator is kept in case it's wanted back. It is excluded
  from deploys by `.vercelignore` and can be deleted outright.
- To drop the Google Fonts request, download the two Fraunces woff2 files into
  `vendor/` and swap the `<link>` in `index.html` for an `@font-face` rule.
- There is no OG preview image yet (`/og.png`, 1200×630 — artwork only, no photo).
