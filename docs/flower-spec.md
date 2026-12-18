# The flower spec format

Every flower in Happiest is a plain object. The renderer turns it into
3D geometry, as a fresh flower or as pipe cleaners, so you never model a
flower by hand. Specs live in
`src/flowers/catalog.ts` and are checked by the schema in
`src/flowers/schema.ts` when the app starts and in `npm test`.

## Units

- Lengths are in **stem units**. A typical stem is 3 long, a lily petal 0.85.
- Angles are in **degrees**.
- The head is built pointing up (+y). Its centre sits on top of the stem.

## Colours

Each flower has two colours a person picks, and parts refer to them by role:

| Value | Meaning |
|---|---|
| `"main"` | The flower's main colour (petals, usually) |
| `"detail"` | The second colour; `detailLabel` names it ("Stripes", "Centre") |
| `"stem"`, `"leaf"`, `"pollen"`, `"anther"`, `"heart"` | Fixed natural colours from `NATURE` in `palette.ts` |
| `"#rrggbb"` | Any fixed colour |

## Head parts

`head` is a list of parts. List them **from the outside in**: outer petals
first, centre last. The "Show how it's made" view pulls the parts apart in
that order, outer pieces at the bottom and the heart on top, the same order
you would assemble them by hand.

### `petals`: a ring of wire petal loops

| Field | Default | What it does |
|---|---|---|
| `count` | | Number of petals in the ring |
| `length` | | Length of each petal loop |
| `width` | | Half-width of a petal at its widest |
| `tilt` | | 0 = pointing straight up, 90 = lying flat |
| `curl` | 0 | Bend toward the tip: + curls outward (lily), − cups inward (tulip, peony) |
| `twist` | 0 | Rotates the ring so stacked rings don't line up |
| `lift` | 0 | Raises the ring along the head |
| `wire` | 0.035 | Pipe-cleaner thickness |
| `colour` | | Colour role |
| `vein` | | Optional stripe up the middle of each petal |
| `altEvery`, `altColour` | 0 | Every nth petal in another colour |
| `edge` | | A rim in another colour (picotee lisianthus). Pipe cleaners make it a loop inside a loop. |
| `fresh` | | How the petals look as a real flower; see below |

#### `fresh`: real petals

The pipe-cleaner look only uses the wire outline. The fresh look fills each
petal in, and these hints shape it. None of them change the pipe-cleaner
version.

| Field | Default | What it does |
|---|---|---|
| `shape` | `"round"` | `round` spoon, `lance` long and pointed (lily), `heart` broad with a notch, `strap` parallel sides (gerbera, daisy), `fan` narrow base and square tip (carnation) |
| `cup` | 0.2 | How far the edges fold toward the centre |
| `ruffle` | 0 | Waves along the edge (peony, carnation) |
| `wide` | 1.15 | Real petals overlap more than loops: widen them by this much |
| `roll` | 0 | The top corners roll back outward (rose) |
| `fringe` | 0 | Small teeth cut into the tip (carnation) |
| `base` | 0 | Petals start this far out, round a fat base (tulip, rose) |
| `throat` | | A tint at the base of each petal (lily) |
| `tilt`, `curl`, `length` | | Override the ring's own values for the fresh look only |

### `bud`: a fuzzy ball or button

`radius`, `squash` (1 = ball, 0.3 = flat button), `lift`, `colour`.

### `coil`: a wire wound into a ring

`radius`, `wire`, `lift`, `colour`, and `freshAs`: as a fresh flower, a soft
`"dome"` (peony heart, the default) or a `"ring"` of pollen (gerbera eye).

### `stamens`: thin wires with a pom-pom tip

`count`, `length`, `spread` (how far the tips lean out), `lift`, `colour`, `tip`.

### `cluster`: a spray of tiny pom-poms on twigs

For baby's breath and other airy fillers.

| Field | Default | What it does |
|---|---|---|
| `twigs` | | Number of twigs |
| `length` | | Length of the longest twigs |
| `spread` | | How far they lean out: 0 = straight up, 1 = sideways |
| `buds` | | Pom-poms at the end of each twig |
| `budRadius` | | Size of each pom-pom |
| `lift` | 0 | Raises the spray along the head |
| `colour` | | Colour role |
| `altEvery`, `altColour` | 0 | Every nth pom-pom in another colour |

### `posy`: a ball of tiny flowers

For hydrangeas. The florets are spread over a ball on a golden-angle spiral
and baked into one mesh, so forty-odd florets cost one draw call.

| Field | Default | What it does |
|---|---|---|
| `count` | | Number of florets |
| `radius` | | Radius of the ball |
| `cap` | 90 | How far round the ball they reach: 90 = a half ball |
| `squash` | 1 | Below 1 is a flatter mophead |
| `floret` | | One floret, as a `petals` ring; its `colour` is the posy's main colour |
| `altEvery`, `altColour` | 0 | Every nth floret in another colour |
| `centre` | | A tiny dot in the middle of each floret |

## Florets: small flowers up the stem

Spike flowers like stock carry their flowers along the stem instead of in
one head. Add `florets` and each one is built from `parts`, like a tiny
head (`petals`, `bud` and `coil` only). They spiral round the stem at the
golden angle, so they never line up in rows.

| Field | Default | What it does |
|---|---|---|
| `from`, `to` | `to`: 1 | Where the florets start and stop up the stem, 0 to 1 |
| `count` | | Number of florets |
| `stalk` | 0 | A side stem to each floret, for sprays (spray roses, lisianthus buds). 0 = sitting on the stem |
| `angle` | 61 | How far each floret leans out from the stem, in degrees |
| `parts` | | What one floret is made of |
| `size` | `[1.2, 0.75]` | Floret size at the bottom and the top of the spike |
| `detailEvery` | 0 | Every nth floret swaps `"main"` for `"detail"` |

## The rest of a spec

| Field | What it does |
|---|---|
| `id` | Lowercase, used in URLs and saved bouquets. Never rename one. |
| `name`, `plural`, `genus` | Shown in the catalogue |
| `meaning` | What the flower traditionally says, in a sentence or two |
| `defaults` | The `main` and `detail` colour keys it starts in |
| `role` | Where it goes in a bouquet: `"spike"` stands in the middle, `"foliage"` fans out round the edge. Left out, florets without stalks make a spike, everything else is a flower. |
| `headScale` | Scales the whole head |
| `upright` | 0 = head follows the stem, 1 = always faces the sky (tulips: 0.5) |
| `wobble` | Handmade unevenness, 0 to 1 |
| `stem` | `length`, `wire`, `bend`, and `leaves` (each with `at` 0–1 up the stem, `length`, `width`, `angle`, `turn`) |
| `pipeCleaners` | Rough 30 cm pipe cleaners per stem, by `main`, `detail` and `green` |

## Example: a daisy

```ts
export const daisy = defineFlower({
  id: "daisy",
  name: "Daisy",
  plural: "daisies",
  genus: "Bellis",
  meaning: "Innocence and loyal love. Small, simple and always honest.",
  detailLabel: "Centre",
  defaults: { main: "white", detail: "yellow" },
  head: [
    { kind: "petals", count: 12, length: 0.34, width: 0.065, tilt: 80, wire: 0.026, colour: "main", fresh: { shape: "strap", cup: 0.12, wide: 1.05, fringe: 0.02 } },
    { kind: "petals", count: 12, length: 0.3, width: 0.06, tilt: 74, twist: 15, lift: 0.015, wire: 0.026, colour: "main", fresh: { shape: "strap", cup: 0.12, wide: 1.05, fringe: 0.02 } },
    { kind: "bud", radius: 0.1, squash: 0.55, lift: 0.03, colour: "detail" },
  ],
  headScale: 1.15,
  stem: { length: 2.4, bend: 0.18, leaves: [{ at: 0.25, length: 0.45, width: 0.1, angle: 40, turn: 40 }] },
  pipeCleaners: { main: 2, detail: 0.5, green: 1 },
});
```

Add it to `CATALOG` and it appears on `/flowers` with its own page.
