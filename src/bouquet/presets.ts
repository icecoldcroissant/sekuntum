import { Bouquet, type BouquetInput } from "./schema";

const g = (flower: string, main: string, detail: string, count: number) => ({ flower, main, detail, count });

const PRESET_INPUTS: { id: string; label: string; bouquet: BouquetInput }[] = [
  {
    id: "sketch",
    label: "Lilies, gerberas and blue daisies",
    bouquet: {
      name: "Lilies, gerberas and blue daisies",
      stems: [
        g("lily", "white", "pink", 2),
        g("lily", "pink", "white", 2),
        g("gerbera", "white", "blush", 1),
        g("gerbera", "pink", "rose", 1),
        g("tulip", "white", "blush", 1),
        g("tulip", "pink", "blush", 1),
        g("daisy", "softblue", "yellow", 6),
      ],
      wrap: { style: "cone", paper: "blush", inner: "white", ribbon: "rose" },
      greenery: 7,
    },
  },
  {
    id: "favourites",
    label: "Her favourites",
    bouquet: {
      name: "Lilies, peonies and stock",
      stems: [
        g("lily", "white", "pink", 3),
        g("peony", "pink", "rose", 3),
        g("stock", "blush", "white", 3),
        g("babys-breath", "white", "white", 3),
      ],
      wrap: { style: "cone", paper: "white", inner: "blush", ribbon: "pink" },
      greenery: 6,
    },
  },
  {
    id: "korean",
    label: "Roses and hydrangea, Korean wrap",
    bouquet: {
      name: "Roses and hydrangea",
      stems: [
        g("rose", "blush", "pink", 5),
        g("hydrangea", "white", "blush", 1),
        g("spray-rose", "pink", "rose", 3),
        g("lisianthus", "white", "pink", 2),
        g("eucalyptus", "sage", "sage", 3),
      ],
      wrap: { style: "korean", paper: "blush", inner: "white", ribbon: "pink" },
      greenery: 3,
    },
  },
  {
    id: "roses",
    label: "Little pink roses",
    bouquet: {
      name: "Little pink roses",
      stems: [g("rose", "pink", "rose", 5), g("rose", "white", "blush", 2), g("babys-breath", "white", "white", 4)],
      shape: "loose",
      wrap: { style: "simple", paper: "blush", inner: "white", ribbon: "white" },
      greenery: 5,
    },
  },
  {
    id: "sunny",
    label: "Sunny day",
    bouquet: {
      name: "Sunny day",
      stems: [g("sunflower", "yellow", "brown", 3), g("daisy", "white", "yellow", 5), g("tulip", "peach", "yellow", 3)],
      shape: "loose",
      wrap: { style: "simple", paper: "white", inner: "white", ribbon: "yellow" },
      greenery: 8,
    },
  },
];

export const PRESETS = PRESET_INPUTS.map((p) => ({ ...p, bouquet: Bouquet.parse(p.bouquet) }));

export const DEFAULT_BOUQUET = PRESETS[0].bouquet;
