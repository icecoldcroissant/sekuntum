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
- **Fontsource** (self-hosted): Fraunces for titles, Nunito for UI, Caveat for handwriting
- **Vitest** for tests
- Planned: **Supabase** (login, saved bouquets, photos), deployed on **Vercel**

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
  components/         page pieces (catalogue, flower studio, Tobi)
  app/                routes: /, /flowers, /flowers/[id]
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

## Roadmap

| Phase | What | Status |
|---|---|---|
| 0 | Name, mood board, Tobi | Done |
| 1 | Flower engine + catalogue (9 flowers) | Done |
| 2 | Bouquet studio: arranging, wrapping, saving | |
| 3 | Gift link + unwrapping experience | |
| 4 | Pressed-flower journal and garden | |
| 5 | Surprise engine, mood-to-bouquet AI, build guides, florist sheet | |
| 6 | More art styles, sound, installable app | |
