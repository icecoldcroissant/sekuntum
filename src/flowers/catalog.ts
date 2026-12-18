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
    { kind: "petals", count: 22, length: 0.62, width: 0.075, curl: -0.05, tilt: 81, wire: 0.03, colour: "main", fresh: { shape: "strap", cup: 0.15, wide: 1.4, fringe: 0.03, curl: 0.04 } },
    { kind: "petals", count: 16, length: 0.4, width: 0.06, curl: 0, tilt: 72, twist: 6, lift: 0.03, wire: 0.028, colour: "detail", fresh: { shape: "strap", cup: 0.2, wide: 1.1, fringe: 0.03, tilt: 64 } },
    { kind: "bud", radius: 0.2, squash: 0.5, lift: 0.05, colour: "heart" },
    { kind: "coil", radius: 0.2, wire: 0.04, lift: 0.06, colour: "pollen", freshAs: "ring" },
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
    { kind: "petals", count: 3, length: 0.72, width: 0.3, curl: -0.12, tilt: 13, wire: 0.038, colour: "main", fresh: { shape: "round", cup: 0.6, wide: 1.2, tilt: 24, curl: -0.24, base: 0.07 } },
    { kind: "petals", count: 3, length: 0.66, width: 0.27, curl: -0.16, tilt: 7, twist: 60, colour: "detail", fresh: { shape: "round", cup: 0.6, wide: 1.2, tilt: 18, curl: -0.24, base: 0.05 } },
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
    { kind: "petals", count: 12, length: 0.34, width: 0.065, tilt: 80, wire: 0.026, colour: "main", fresh: { shape: "strap", cup: 0.12, wide: 1.05, fringe: 0.02 } },
    { kind: "petals", count: 12, length: 0.3, width: 0.06, tilt: 74, twist: 15, lift: 0.015, wire: 0.026, colour: "main", fresh: { shape: "strap", cup: 0.12, wide: 1.05, fringe: 0.02 } },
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
    { kind: "petals", count: 6, length: 0.5, width: 0.3, curl: 0.05, tilt: 76, twist: 0, colour: "main", fresh: { shape: "round", cup: 0.55, roll: 0.85, ruffle: 0.04, wide: 1.4, tilt: 42, curl: 0.12, base: 0.09, length: 0.46 } },
    { kind: "petals", count: 6, length: 0.46, width: 0.3, curl: -0.1, tilt: 60, twist: 30, colour: "main", fresh: { shape: "round", cup: 0.65, roll: 0.6, wide: 1.4, tilt: 29, curl: 0.05, base: 0.065, length: 0.46 } },
    { kind: "petals", count: 5, length: 0.4, width: 0.27, curl: -0.12, tilt: 43, twist: 12, colour: "main", fresh: { shape: "round", cup: 0.75, roll: 0.35, wide: 1.4, tilt: 18, curl: -0.02, base: 0.045, length: 0.44 } },
    { kind: "petals", count: 4, length: 0.32, width: 0.23, curl: -0.1, tilt: 23, twist: 45, colour: "main", fresh: { shape: "round", cup: 0.85, wide: 1.4, tilt: 9, curl: -0.06, base: 0.028, length: 0.4 } },
    { kind: "petals", count: 3, length: 0.24, width: 0.18, curl: -0.08, tilt: 7, twist: 20, colour: "detail", fresh: { shape: "round", cup: 0.95, wide: 1.4, tilt: 3, curl: -0.06, base: 0.012, length: 0.35 } },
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
    { kind: "petals", count: 24, length: 0.7, width: 0.09, curl: -0.04, tilt: 81, wire: 0.032, colour: "main", fresh: { shape: "lance", cup: 0.3, ruffle: 0.08, wide: 1.6, curl: 0.06 } },
    { kind: "petals", count: 18, length: 0.5, width: 0.08, tilt: 74, twist: 7.5, lift: 0.02, wire: 0.03, colour: "main", fresh: { shape: "lance", cup: 0.3, ruffle: 0.08, wide: 1.55 } },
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


export const sprayRose = defineFlower({
  id: "spray-rose",
  name: "Spray rose",
  plural: "spray roses",
  genus: "Rosa",
  meaning: "Love in many small ways: several little roses on one stem, open and in bud.",
  detailLabel: "Inner bud",
  defaults: { main: "blush", detail: "pink" },
  head: [
    { kind: "petals", count: 5, length: 0.3, width: 0.18, curl: 0.04, tilt: 70, colour: "main", fresh: { shape: "round", cup: 0.55, roll: 0.8, wide: 1.4, tilt: 46, curl: 0.06, base: 0.04 } },
    { kind: "petals", count: 4, length: 0.26, width: 0.17, curl: -0.08, tilt: 45, twist: 36, colour: "main", fresh: { shape: "round", cup: 0.7, roll: 0.4, wide: 1.4, tilt: 26, base: 0.025, length: 0.28 } },
    { kind: "petals", count: 3, length: 0.2, width: 0.14, curl: -0.06, tilt: 15, twist: 12, colour: "detail", fresh: { shape: "round", cup: 0.9, wide: 1.4, tilt: 6, base: 0.01, length: 0.24 } },
    { kind: "bud", radius: 0.045, lift: 0.06, colour: "detail" },
  ],
  wobble: 0.3,
  stem: {
    length: 2.8,
    bend: 0.12,
    leaves: [
      { at: 0.38, length: 0.36, width: 0.13, angle: 44, turn: 40 },
      { at: 0.55, length: 0.32, width: 0.12, angle: 40, turn: 220 },
    ],
  },
  florets: {
    from: 0.74,
    to: 0.9,
    count: 4,
    stalk: 0.34,
    angle: 30,
    parts: [
      { kind: "petals", count: 5, length: 0.26, width: 0.16, curl: 0, tilt: 50, colour: "main", fresh: { shape: "round", cup: 0.7, roll: 0.6, wide: 1.4, tilt: 30, curl: 0.04, base: 0.03 } },
      { kind: "petals", count: 3, length: 0.2, width: 0.14, curl: -0.06, tilt: 12, twist: 30, colour: "detail", fresh: { shape: "round", cup: 0.9, wide: 1.4, tilt: 6, base: 0.01 } },
    ],
    size: [0.82, 0.7],
  },
  pipeCleaners: { main: 5, detail: 2, green: 2 },
});

export const carnation = defineFlower({
  id: "carnation",
  name: "Carnation",
  plural: "carnations",
  genus: "Dianthus",
  meaning: "Admiration and a love that lasts. Pink carnations are the classic for someone you'll never forget.",
  detailLabel: "Inner petals",
  defaults: { main: "pink", detail: "rose" },
  head: [
    { kind: "petals", count: 10, length: 0.36, width: 0.14, curl: 0.06, tilt: 80, colour: "main", fresh: { shape: "fan", cup: 0.1, ruffle: 0.8, fringe: 0.09, wide: 1.6 } },
    { kind: "petals", count: 9, length: 0.33, width: 0.14, curl: 0.02, tilt: 62, twist: 18, colour: "main", fresh: { shape: "fan", cup: 0.2, ruffle: 0.85, fringe: 0.09, wide: 1.6 } },
    { kind: "petals", count: 8, length: 0.29, width: 0.13, tilt: 42, twist: 9, colour: "main", fresh: { shape: "fan", cup: 0.3, ruffle: 0.9, fringe: 0.09, wide: 1.6 } },
    { kind: "petals", count: 6, length: 0.23, width: 0.12, tilt: 22, twist: 27, colour: "detail", fresh: { shape: "fan", cup: 0.4, ruffle: 0.9, fringe: 0.09, wide: 1.6 } },
    { kind: "petals", count: 4, length: 0.16, width: 0.1, tilt: 8, colour: "detail", fresh: { shape: "fan", cup: 0.5, ruffle: 0.9, fringe: 0.09, wide: 1.6 } },
    { kind: "bud", radius: 0.1, squash: 1.5, lift: -0.14, colour: "leaf" },
  ],
  wobble: 0.3,
  stem: {
    length: 3,
    wire: 0.04,
    bend: 0.08,
    leaves: [
      { at: 0.35, length: 0.5, width: 0.06, angle: 30, turn: 0 },
      { at: 0.35, length: 0.5, width: 0.06, angle: 30, turn: 180 },
      { at: 0.6, length: 0.42, width: 0.05, angle: 28, turn: 90 },
      { at: 0.6, length: 0.42, width: 0.05, angle: 28, turn: 270 },
    ],
  },
  pipeCleaners: { main: 5, detail: 1, green: 1.5 },
});

export const hydrangea = defineFlower({
  id: "hydrangea",
  name: "Hydrangea",
  plural: "hydrangeas",
  genus: "Hydrangea",
  meaning: "Heartfelt feelings and gratitude for being understood. One big, generous head.",
  detailLabel: "Mixed in",
  defaults: { main: "softblue", detail: "lavender" },
  head: [
    {
      kind: "posy",
      count: 44,
      radius: 0.46,
      cap: 105,
      squash: 0.85,
      floret: { kind: "petals", count: 4, length: 0.15, width: 0.09, tilt: 74, wire: 0.02, colour: "main", fresh: { shape: "round", cup: 0.18, wide: 1.6 } },
      altEvery: 3,
      altColour: "detail",
      centre: "#f4efe6",
    },
  ],
  wobble: 0.3,
  stem: {
    length: 2.7,
    wire: 0.055,
    bend: 0.08,
    leaves: [
      { at: 0.5, length: 0.55, width: 0.24, angle: 46, turn: 30 },
      { at: 0.5, length: 0.55, width: 0.24, angle: 46, turn: 210 },
    ],
  },
  pipeCleaners: { main: 8, detail: 3, green: 1.5 },
});

export const lisianthus = defineFlower({
  id: "lisianthus",
  name: "Lisianthus",
  plural: "lisianthus stems",
  genus: "Eustoma",
  meaning: "Appreciation and a lifelong bond. Soft, rose-like cups that last for days.",
  detailLabel: "Edges",
  defaults: { main: "white", detail: "lavender" },
  head: [
    { kind: "petals", count: 5, length: 0.42, width: 0.24, curl: 0.1, tilt: 40, colour: "main", edge: "detail", fresh: { shape: "round", cup: 0.55, ruffle: 0.25, roll: 0.3, wide: 1.8, tilt: 32, base: 0.04 } },
    { kind: "petals", count: 5, length: 0.36, width: 0.22, curl: -0.05, tilt: 22, twist: 36, colour: "main", edge: "detail", fresh: { shape: "round", cup: 0.7, ruffle: 0.25, wide: 1.8, tilt: 14, base: 0.025 } },
    { kind: "stamens", count: 5, length: 0.22, spread: 0.06, colour: "stem", tip: "pollen" },
    { kind: "bud", radius: 0.04, lift: 0.02, colour: "heart" },
  ],
  wobble: 0.3,
  stem: {
    length: 2.9,
    wire: 0.035,
    bend: 0.12,
    leaves: [
      { at: 0.35, length: 0.42, width: 0.12, angle: 34, turn: 0 },
      { at: 0.35, length: 0.42, width: 0.12, angle: 34, turn: 180 },
    ],
  },
  florets: {
    from: 0.8,
    to: 0.92,
    count: 2,
    stalk: 0.3,
    angle: 32,
    parts: [
      { kind: "petals", count: 3, length: 0.26, width: 0.09, curl: -0.04, tilt: 6, colour: "main", edge: "detail", fresh: { shape: "lance", cup: 0.85, wide: 1.5, tilt: 4 } },
    ],
    size: [1, 0.9],
  },
  pipeCleaners: { main: 3, detail: 2, green: 1.5 },
});

export const chrysanthemum = defineFlower({
  id: "chrysanthemum",
  name: "Chrysanthemum",
  plural: "chrysanthemums",
  genus: "Chrysanthemum",
  meaning: "Joy, friendship and a long, happy life. A round pompom of tightly packed petals.",
  detailLabel: "Centre",
  defaults: { main: "white", detail: "green" },
  head: [
    { kind: "petals", count: 14, length: 0.3, width: 0.06, curl: -0.04, tilt: 92, wire: 0.026, colour: "main", fresh: { shape: "round", cup: 0.70, wide: 2.2, tilt: 100, length: 0.3, base: 0.03 } },
    { kind: "petals", count: 12, length: 0.28, width: 0.06, curl: -0.04, tilt: 75, twist: 12, wire: 0.026, colour: "main", fresh: { shape: "round", cup: 0.70, wide: 2.2, tilt: 82, length: 0.31, base: 0.03 } },
    { kind: "petals", count: 11, length: 0.26, width: 0.06, curl: -0.04, tilt: 58, twist: 5, wire: 0.026, colour: "main", fresh: { shape: "round", cup: 0.75, wide: 2.2, tilt: 64, length: 0.3, base: 0.03 } },
    { kind: "petals", count: 9, length: 0.23, width: 0.06, curl: -0.04, tilt: 41, twist: 17, wire: 0.026, colour: "main", fresh: { shape: "round", cup: 0.80, wide: 2.2, tilt: 46, length: 0.28, base: 0.03 } },
    { kind: "petals", count: 7, length: 0.19, width: 0.055, tilt: 25, twist: 3, wire: 0.026, colour: "main", fresh: { shape: "round", cup: 0.85, wide: 2.2, tilt: 28, length: 0.25, base: 0.03 } },
    { kind: "petals", count: 5, length: 0.14, width: 0.05, tilt: 10, twist: 24, wire: 0.026, colour: "detail", fresh: { shape: "round", cup: 0.90, wide: 2.2, tilt: 12, length: 0.21, base: 0.03 } },
  ],
  headScale: 1.05,
  wobble: 0.25,
  stem: {
    length: 2.8,
    wire: 0.04,
    bend: 0.1,
    leaves: [
      { at: 0.4, length: 0.4, width: 0.16, angle: 42, turn: 20 },
      { at: 0.58, length: 0.34, width: 0.14, angle: 38, turn: 200 },
    ],
  },
  pipeCleaners: { main: 6, detail: 1, green: 1.5 },
});

export const eucalyptus = defineFlower({
  id: "eucalyptus",
  name: "Eucalyptus",
  plural: "eucalyptus sprigs",
  genus: "Eucalyptus",
  meaning: "Protection and healing. Silvery round leaves that frame a bouquet and smell fresh.",
  detailLabel: "Some leaves",
  defaults: { main: "sage", detail: "sage" },
  role: "foliage",
  head: [{ kind: "bud", radius: 0.035, squash: 1.3, colour: "main" }],
  wobble: 0.35,
  stem: { length: 2.8, wire: 0.03, bend: 0.22, leaves: [] },
  florets: {
    from: 0.32,
    to: 0.98,
    count: 18,
    angle: 72,
    parts: [
      { kind: "petals", count: 1, length: 0.24, width: 0.12, curl: 0.04, tilt: 0, wire: 0.026, colour: "main", fresh: { shape: "round", cup: -0.05, wide: 1.75 } },
    ],
    size: [1, 0.55],
    detailEvery: 4,
  },
  pipeCleaners: { main: 4, detail: 0, green: 1 },
});

export const CATALOG: readonly FlowerSpec[] = [
  rose,
  sprayRose,
  lily,
  tulip,
  peony,
  hydrangea,
  carnation,
  lisianthus,
  chrysanthemum,
  gerbera,
  sunflower,
  daisy,
  stock,
  babysBreath,
  eucalyptus,
];

export function getFlower(id: string): FlowerSpec | undefined {
  return CATALOG.find((f) => f.id === id);
}
