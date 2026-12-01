# she's the happiest when she gets flowers

A little flower studio made by one person for one person: **make** a bouquet,
**give** it to her, **remember** it. Every flower is a pipe-cleaner model
built live in 3D from a few lines of data.

Short name: **Happiest**. Repo: `sekuntum`.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # flower spec tests
npm run typecheck
npm run build
```

Needs Node 20.9 or newer.

## Stack

- **Next.js 16** (App Router, Cache Components) + TypeScript
- **React Three Fiber** + **drei** for the 3D, on **three.js**
- **zod** for validating flower specs
- **Fontsource** (self-hosted): Fraunces for titles, Nunito for UI, Caveat for
  handwriting, Special Elite for typewriter labels
- **Supabase** for sign-in (email magic link) and saved bouquets
- **Vitest** for tests
- Deployed on **Vercel**

## Supabase

Project `sekuntum` (Singapore). The schema lives in
`supabase/migrations/`: one `bouquets` table with row-level security, so each
signed-in person can only read and change their own rows.

The app ships with the project URL and the **publishable** key built in (both
are safe to be public). To point it at another project, set:

```
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=...
```

Never put the `service_role` / secret key in this app.

Signed out, bouquets save in the browser. After signing in they save to the
account, and the studio offers to move any browser-only bouquets across.
For sign-in links to work on the live site, add its URL under
Supabase → Authentication → URL Configuration (Site URL and Redirect URLs).

## Design

A scrapbook craft table. Paper with grain, kraft and blush cards held on with
washi tape, torn paper labels, stamped tags for buttons, typewriter labels and
handwriting in the margins. Every 3D view sits on a green cutting mat with
rulers. The pieces live in `src/app/globals.css` (`.paper`, `.tape`, `.torn`,
`.tag`, `.hand`, `.type`) and `src/components/ui/` (flower and bouquet
stickers drawn from the same specs as the 3D, Tobi peeking over a card, the
cutting mat, the sticky-note toast). Small sound effects are synthesised with
Web Audio (no files) and can be muted from the header.

## How it's built

```
src/
  flowers/            the flower engine's data side
    schema.ts         the flower spec format (zod), see docs/flower-spec.md
    catalog.ts        every flower, as data
    palette.ts        colours a flower can be made in
  three/              the 3D side
    geometry.ts       wire shapes: petal loops, veins, stamens, cached by shape
    pipeCleaner.ts    the fuzzy material: procedural fibre normal map + sheen
    Flower.tsx        turns a spec into a 3D flower
    Stage.tsx         soft studio light (no downloaded environment maps)
  bouquet/            the bouquet engine (no 3D, fully tested)
    schema.ts         what a bouquet is: stems, shape, wrap, extras
    arrange.ts        where every head goes: golden-angle dome + overlap relaxation
    parts.ts          pipe-cleaner counts and the florist list
    surprise.ts       "Surprise me", avoiding mixes you've already made
    store.ts          saved bouquets: this browser when signed out, Supabase when signed in
  three/
    BouquetModel.tsx  a whole bouquet: stems through one tying point, wrap, extras
    Wrap.tsx          folded paper, satin ribbon and bow, greenery
    Tobi3D.tsx        Tobi as a pipe-cleaner octopus
    MessageCard.tsx   the card, written in Caveat on a canvas texture
  lib/                supabase client, session, sounds, colour helpers
  components/
    ui/               scrapbook pieces: stickers, cutting mat, Tobi peek, sticky note
    studio/           the workbench: buckets, cards, receipt, corkboard of saved bouquets
  app/                routes: /, /studio, /flowers, /flowers/[id]
```

A few decisions worth knowing:

- **Flowers are data, not models.** A flower is rings of looped-wire petals,
  centres, coils and stamens. Adding a flower means adding an object to
  `catalog.ts`; the schema checks it and the renderer builds it.
- **One canvas for the whole catalogue.** The catalogue page draws all of its
  3D cards through a single WebGL canvas using drei's `<View>`, instead of
  one canvas per card.
- **Shared geometry.** Petals with the same shape share one GPU buffer, so a
  gerbera's 38 petals cost about the same as one.
- **Handmade wobble.** Each petal gets a small seeded random tilt, turn and
  size, so flowers look twisted by hand but render the same way every time.
- **Arranging is maths, not 3D.** `bouquet/arrange.ts` is plain TypeScript:
  heads go on a dome along a golden-angle spiral, then get pushed apart
  using each flower's real head size. The same bouquet always gets the same
  layout, and `seed` gives a new one. Tests check nothing overlaps.

## Roadmap

| Phase | What | Status |
|---|---|---|
| 0 | Name, mood board, Tobi | Done |
| 1 | Flower engine + catalogue (9 flowers) | Done |
| 2 | Bouquet studio: arranging, wrapping, saving to Supabase, scrapbook redesign | Done |
| 3 | Gift link + unwrapping experience | |
| 4 | Pressed-flower journal and garden | |
| 5 | Surprise engine, mood-to-bouquet AI, build guides, florist sheet | |
| 6 | More art styles, installable app | |
