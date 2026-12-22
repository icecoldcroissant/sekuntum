# she's the happiest when she gets flowers

A little flower studio made by one person for one person: **make** a bouquet,
**give** it to her, **remember** it. Design it in 3D, then show the florist
exactly what you mean. Every flower is built live from a few lines of data,
as a fresh flower or as a pipe-cleaner model you can twist yourself.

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

Phones come first. On a phone the workbench pins the mat to the top of the
screen and puts the flowers, your hand, the wrap, the extras and the list in
tabs along the bottom.

## Flowers and wraps

Fifteen flowers a florist keeps in buckets: rose, spray rose, lily, tulip,
peony, hydrangea, carnation, lisianthus, chrysanthemum, gerbera, sunflower,
daisy, stock, baby's breath and eucalyptus. Hydrangeas are a ball of tiny
florets baked into one mesh (`src/three/posy.ts`); spray roses and
lisianthus carry smaller flowers or buds on side stems; eucalyptus is
greenery, so the arranger puts it round the edge and the wrap is sized to
the flowers, not the leaves.

Nine ways to wrap it (`src/three/Wrap.tsx`): layered cone, Korean layers,
single wrap, kraft paper with tissue, mesh, cellophane, a round flower box,
a basket, or just a ribbon. Each wrap only offers the colours it uses, and
the florist brief says it in a florist's words. In a box or basket the stems
stop short inside it.

## Looks and quality

- **Fresh or pipe cleaner.** One switch, remembered per browser
  (`src/lib/prefs.ts`). Fresh petals are filled surfaces that cup, recurve and
  ruffle (`src/three/fresh.ts`), with colour baked into the geometry so one
  material draws every petal. Each petal ring can carry `fresh` hints in its
  spec (shape, cup, ruffle, width, throat colour).
- **3D quality.** Auto, Smooth, Sharp or Best (`src/three/QualityCanvas.tsx`).
  Auto starts sharp and drops the resolution if the device struggles.
  The studio and flower pages only draw a new frame when something changes,
  unless the bouquet is turning.

## Sending it to the florist

The **Florist** tab holds the brief (budget in RM, size, pickup date and
time, whether swaps are OK, notes) and the **Send to florist** button. It makes:

- **A picture card** (`src/share/card.ts`): the bouquet from the front with a
  number on each kind of flower, the numbered list, then wrap, size, budget,
  pickup, card message, swaps and notes. On phones it goes straight into the
  share sheet, so you can pick WhatsApp and the florist's chat.
- **A 3D link** (`/b/<id>`): signed in, the bouquet is copied to the
  `shared_bouquets` table and the link is short; anyone with it can open
  that one bouquet (through `get_shared_bouquet`), and nobody can list them.
  Signed out, the whole bouquet is packed into the link itself (`/b/x#...`).
- **A PDF** (`src/share/pdf.ts`): the card on one A4 page, written by hand
  without a PDF library.
- **The message** (`src/bouquet/brief.ts`): the same brief as text, ready to
  paste into WhatsApp.

## Remembering her

The **her** page (`/her`) keeps three things, in this browser when signed
out and in your account when signed in:

- **What she likes.** Her favourite flowers and colours, what's not for her,
  her style and notes (`src/her/profile.ts`, one private row in
  `her_profiles`). Favourites get a heart in the flower buckets; "Her
  colours" in Surprise me uses her colours; flowers and colours she doesn't
  like never come up.
- **Days that matter.** Birthdays, anniversaries and one-off dates with a
  countdown and an "order by" date two days ahead for the florist
  (`src/her/occasions.ts`). Anything within three weeks shows as a note on
  the home page and the workbench.
- **Every bouquet she got.** On a saved bouquet, "Given it" records the date,
  occasion, her reaction in hearts, price, florist, a note and a photo of the
  real bouquet (`src/bouquet/given.ts`, the `given` column). Photos are shrunk
  and go to the private `given-photos` bucket under your user id, or to this
  browser's IndexedDB when signed out (`src/bouquet/photos.ts`); they move to
  your account with the bouquets when you sign in. Surprise me never leads
  with the same flower and colour as the last three bouquets she got.

## How it's built

```
src/
  flowers/            the flower engine's data side
    schema.ts         the flower spec format (zod), see docs/flower-spec.md
    catalog.ts        every flower, as data
    palette.ts        colours a flower can be made in
  three/              the 3D side
    geometry.ts       wire shapes: petal loops, veins, stamens, cached by shape
    fresh.ts          real petals: filled, cupped, ruffled surfaces with baked colour
    posy.ts           a ball of tiny florets (hydrangea) merged into one mesh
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
    Wrap.tsx          paper cones and sheets, mesh, cellophane, box, basket, ribbon, greenery
    Tobi3D.tsx        Tobi as a pipe-cleaner octopus
    MessageCard.tsx   the card, written in Caveat on a canvas texture
  lib/                supabase client, session, sounds, colour helpers
  components/
    ui/               scrapbook pieces: stickers, cutting mat, Tobi peek, sticky note
    studio/           the workbench: buckets, cards, receipt, corkboard of saved bouquets
  her/                her profile and the dates that matter
  app/                routes: /, /studio, /flowers, /flowers/[id], /her, /b/[id]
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
| 1 | Flower engine + catalogue (9 flowers, 15 since phase B) | Done |
| 2 | Bouquet studio: arranging, wrapping, saving to Supabase, scrapbook redesign | Done |
| A | Phone-first workbench, adjustable 3D quality, drawing on demand | Done |
| B | Fresh-flower look for every flower, six more florist flowers, six more wraps | Done |
| C | Florist brief: WhatsApp image card, 3D link, PDF and copy text | Done |
| D | Variety and memory: given history with photos, her profile, dates that matter, surprises that avoid repeats | Done |
| E | Ready for other people: profiles, sign-up, first-time walkthrough | |
