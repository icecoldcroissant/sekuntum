import { defineFlower, type FlowerSpec } from "./schema";

/*
 * The flower catalogue. Each entry is plain data: the renderer builds the
 * pipe-cleaner geometry from it. Tilt and twist are in degrees.
 */

export const lily = defineFlower({
  id: "lily",
  name: "Lily",
  plural: "lilies",
  genus: "Lilium",
  meaning:
    "Traditionally devotion and purity. Pink lilies are often given for admiration and love.",
  detailLabel: "Stripes",
  defaults: { main: "white", detail: "pink" },
  head: [
    { kind: "petals", count: 6, length: 0.85, width: 0.2, curl: 0.4, tilt: 46, colour: "main", vein: "detail", fresh: { shape: "lance", cup: 0.35, ruffle: 0.15, wide: 1.75, throat: "heart" } },
    { kind: "stamens", count: 6, length: 0.62, spread: 0.22, colour: "stem", tip: "anther" },
    { kind: "bud", radius: 0.06, squash: 1, lift: 0.02, colour: "heart" },
  ],
  wobble: 0.35,
  stem: {
    length: 3,
    bend: 0.14,
    leaves: [
      { at: 0.35, length: 0.7, width: 0.09, angle: 38, turn: 0 },
      { at: 0.5, length: 0.65, width: 0.09, angle: 34, turn: 130 },
      { at: 0.65, length: 0.55, width: 0.08, angle: 30, turn: 250 },
    ],
  },
  pipeCleaners: { main: 3, detail: 1, green: 1.5 },
});

export const gerbera = defineFlower({
  id: "gerbera",
  name: "Gerbera",
  plural: "gerberas",
  genus: "Gerbera",
  meaning: "Cheerfulness. The flower you give to brighten someone's whole day.",
  detailLabel: "Inner ring",
  defaults: { main: "pink", detail: "blush" },
  head: [
    { kind: "petals", count: 22, length: 0.62, width: 0.075, curl: -0.05, tilt: 81, wire: 0.03, colour: "main", fresh: { shape: "lance", cup: 0.05, wide: 1.7 } },
    { kind: "petals", count: 16, length: 0.4, width: 0.06, curl: 0, tilt: 72, twist: 6, lift: 0.03, wire: 0.028, colour: "detail", fresh: { shape: "lance", cup: 0.1, wide: 1.6 } },
    { kind: "bud", radius: 0.2, squash: 0.5, lift: 0.05, colour: "heart" },
    { kind: "coil", radius: 0.2, wire: 0.04, lift: 0.06, colour: "pollen" },
  ],
  wobble: 0.3,
  stem: { length: 3.1, bend: 0.08, leaves: [] },
  pipeCleaners: { main: 4, detail: 2, green: 1 },
});

export const tulip = defineFlower({
  id: "tulip",
  name: "Tulip",
  plural: "tulips",
  genus: "Tulipa",
  meaning:
    "Traditionally a declaration of love. Pink tulips speak of affection and care.",
  detailLabel: "Inner petals",
  defaults: { main: "pink", detail: "blush" },
  head: [
    { kind: "petals", count: 3, length: 0.72, width: 0.3, curl: -0.12, tilt: 13, wire: 0.038, colour: "main", fresh: { shape: "round", cup: 0.75, wide: 1.45 } },
    { kind: "petals", count: 3, length: 0.66, width: 0.27, curl: -0.16, tilt: 7, twist: 60, colour: "detail", fresh: { shape: "round", cup: 0.75, wide: 1.45 } },
  ],
  upright: 0.5,
  wobble: 0.25,
  stem: {
    length: 2.8,
    bend: 0.1,
    leaves: [
      { at: 0.12, length: 1.4, width: 0.2, angle: 16, turn: 0 },
      { at: 0.28, length: 1.1, width: 0.18, angle: 22, turn: 180 },
    ],
  },
  pipeCleaners: { main: 2, detail: 1, green: 2 },
});

export const daisy = defineFlower({
  id: "daisy",
  name: "Daisy",
  plural: "daisies",
  genus: "Bellis",
  meaning: "Innocence and loyal love. Small, simple and always honest.",
  detailLabel: "Centre",
  defaults: { main: "white", detail: "yellow" },
  head: [
    { kind: "petals", count: 12, length: 0.34, width: 0.065, tilt: 80, wire: 0.026, colour: "main", fresh: { shape: "round", cup: 0.05, wide: 1.55 } },
    { kind: "petals", count: 12, length: 0.3, width: 0.06, tilt: 74, twist: 15, lift: 0.015, wire: 0.026, colour: "main", fresh: { shape: "round", cup: 0.05, wide: 1.55 } },
    { kind: "bud", radius: 0.1, squash: 0.55, lift: 0.03, colour: "detail" },
  ],
  headScale: 1.15,
  wobble: 0.4,
  stem: {
    length: 2.4,
    bend: 0.18,
    leaves: [{ at: 0.25, length: 0.45, width: 0.1, angle: 40, turn: 40 }],
  },
  pipeCleaners: { main: 2, detail: 0.5, green: 1 },
});

export const peony = defineFlower({
  id: "peony",
  name: "Peony",
  plural: "peonies",
  genus: "Paeonia",
  meaning: "Romance, good fortune and a happy marriage.",
  detailLabel: "Heart",
  defaults: { main: "blush", detail: "pink" },
  head: [
    { kind: "petals", count: 9, length: 0.6, width: 0.3, curl: -0.08, tilt: 74, twist: 84, colour: "main", fresh: { shape: "heart", cup: 0.5, ruffle: 0.18, wide: 1.5 } },
    { kind: "petals", count: 8, length: 0.58, width: 0.32, curl: -0.12, tilt: 60, twist: 63, colour: "main", fresh: { shape: "heart", cup: 0.6, ruffle: 0.16, wide: 1.5 } },
    { kind: "petals", count: 7, length: 0.52, width: 0.3, curl: -0.12, tilt: 43, twist: 42, colour: "main", fresh: { shape: "round", cup: 0.7, ruffle: 0.14, wide: 1.55 } },
    { kind: "petals", count: 6, length: 0.42, width: 0.26, curl: -0.12, tilt: 23, twist: 21, colour: "detail", fresh: { shape: "round", cup: 0.8, ruffle: 0.12, wide: 1.6 } },
    { kind: "petals", count: 5, length: 0.32, width: 0.2, curl: -0.12, tilt: 7, twist: 0, colour: "detail", fresh: { shape: "round", cup: 0.9, ruffle: 0.1, wide: 1.6 } },
    { kind: "coil", radius: 0.08, lift: 0.12, colour: "detail" },
  ],
  headScale: 1.1,
  wobble: 0.3,
  stem: {
    length: 3,
    bend: 0.12,
    leaves: [
      { at: 0.4, length: 0.6, width: 0.16, angle: 42, turn: 30 },
      { at: 0.55, length: 0.5, width: 0.14, angle: 36, turn: 200 },
    ],
  },
  pipeCleaners: { main: 5, detail: 1, green: 1.5 },
});

export const rose = defineFlower({
  id: "rose",
  name: "Rose",
  plural: "roses",
  genus: "Rosa",
  meaning:
    "Love and romance. Red is the classic \"I love you\"; pink says gratitude and admiration.",
  detailLabel: "Inner bud",
  defaults: { main: "pink", detail: "rose" },
  head: [
    { kind: "petals", count: 6, length: 0.5, width: 0.3, curl: 0.05, tilt: 76, twist: 0, colour: "main", fresh: { shape: "heart", cup: 0.35, ruffle: 0.12, wide: 1.4 } },
    { kind: "petals", count: 6, length: 0.46, width: 0.3, curl: -0.1, tilt: 60, twist: 30, colour: "main", fresh: { shape: "heart", cup: 0.5, ruffle: 0.1, wide: 1.4 } },
    { kind: "petals", count: 5, length: 0.4, width: 0.27, curl: -0.12, tilt: 43, twist: 12, colour: "main", fresh: { shape: "heart", cup: 0.6, ruffle: 0.08, wide: 1.4 } },
    { kind: "petals", count: 4, length: 0.32, width: 0.23, curl: -0.1, tilt: 23, twist: 45, colour: "main", fresh: { shape: "heart", cup: 0.75, wide: 1.4 } },
    { kind: "petals", count: 3, length: 0.24, width: 0.18, curl: -0.08, tilt: 7, twist: 20, colour: "detail", fresh: { shape: "heart", cup: 0.85, wide: 1.4 } },
    { kind: "bud", radius: 0.07, lift: 0.1, colour: "detail" },
  ],
  wobble: 0.3,
  stem: {
    length: 3,
    bend: 0.1,
    leaves: [
      { at: 0.45, length: 0.42, width: 0.16, angle: 44, turn: 20 },
      { at: 0.62, length: 0.36, width: 0.14, angle: 40, turn: 200 },
    ],
  },
  pipeCleaners: { main: 4, detail: 1, green: 1.5 },
});

export const sunflower = defineFlower({
  id: "sunflower",
  name: "Sunflower",
  plural: "sunflowers",
  genus: "Helianthus",
  meaning: "Adoration and loyalty, after the way young sunflowers turn to follow the sun.",
  detailLabel: "Centre",
  defaults: { main: "yellow", detail: "brown" },
  head: [
    { kind: "petals", count: 24, length: 0.7, width: 0.09, curl: -0.04, tilt: 81, wire: 0.032, colour: "main", fresh: { shape: "lance", cup: 0.15, wide: 1.6 } },
    { kind: "petals", count: 18, length: 0.5, width: 0.08, tilt: 74, twist: 7.5, lift: 0.02, wire: 0.03, colour: "main", fresh: { shape: "lance", cup: 0.15, wide: 1.6 } },
    { kind: "bud", radius: 0.34, squash: 0.4, lift: 0.04, colour: "detail" },
  ],
  headScale: 1.15,
  wobble: 0.3,
  stem: {
    length: 3.2,
    wire: 0.05,
    bend: 0.1,
    leaves: [
      { at: 0.4, length: 0.6, width: 0.22, angle: 48, turn: 60 },
      { at: 0.6, length: 0.5, width: 0.2, angle: 44, turn: 240 },
    ],
  },
  pipeCleaners: { main: 4, detail: 1, green: 1.5 },
});

export const stock = defineFlower({
  id: "stock",
  name: "Stock",
  plural: "stock stems",
  genus: "Matthiola",
  meaning: "Lasting beauty and a happy life. Loved for its sweet, clove-like scent.",
  detailLabel: "Second colour",
  defaults: { main: "blush", detail: "white" },
  head: [{ kind: "bud", radius: 0.07, squash: 1.3, colour: "leaf" }],
  wobble: 0.3,
  stem: {
    length: 3,
    bend: 0.06,
    leaves: [
      { at: 0.25, length: 0.55, width: 0.1, angle: 30, turn: 10 },
      { at: 0.4, length: 0.5, width: 0.1, angle: 28, turn: 160 },
    ],
  },
  florets: {
    from: 0.58,
    to: 0.97,
    count: 16,
    parts: [
      { kind: "petals", count: 4, length: 0.17, width: 0.1, tilt: 63, wire: 0.028, colour: "main", fresh: { shape: "heart", cup: 0.3, ruffle: 0.35, wide: 1.5 } },
      { kind: "bud", radius: 0.035, colour: "pollen" },
    ],
    size: [1.25, 0.7],
    detailEvery: 3,
  },
  pipeCleaners: { main: 4, detail: 2, green: 1 },
});

export const babysBreath = defineFlower({
  id: "babys-breath",
  name: "Baby's breath",
  plural: "baby's breath sprigs",
  genus: "Gypsophila",
  meaning: "Everlasting love and pure feelings. The soft cloud around every other flower.",
  detailLabel: "Some buds",
  defaults: { main: "white", detail: "white" },
  head: [
    {
      kind: "cluster",
      twigs: 16,
      length: 0.62,
      spread: 0.95,
      buds: 3,
      budRadius: 0.045,
      colour: "main",
      altEvery: 4,
      altColour: "detail",
    },
  ],
  wobble: 0.4,
  stem: {
    length: 2.6,
    wire: 0.03,
    bend: 0.2,
    leaves: [{ at: 0.3, length: 0.3, width: 0.05, angle: 36, turn: 90 }],
  },
  pipeCleaners: { main: 2, detail: 0, green: 1 },
});

export const CATALOG: readonly FlowerSpec[] = [
  rose,
  lily,
  tulip,
  peony,
  gerbera,
  sunflower,
  daisy,
  stock,
  babysBreath,
];

export function getFlower(id: string): FlowerSpec | undefined {
  return CATALOG.find((f) => f.id === id);
}
