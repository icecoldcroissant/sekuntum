import Link from "next/link";
import { PRESETS } from "@/bouquet/presets";
import { ComingUp } from "@/components/her/ComingUp";
import { Tobi } from "@/components/Tobi";
import { BouquetSticker } from "@/components/ui/BouquetSticker";
import { FlowerSticker } from "@/components/ui/FlowerSticker";
import { CATALOG, getFlower } from "@/flowers/catalog";
import { hexOf, type ColourKey } from "@/flowers/palette";
import styles from "./page.module.css";

const FAVOURITES = PRESETS.find((p) => p.id === "favourites")!.bouquet;
const HER_FLOWERS = FAVOURITES.stems.filter((s) => s.flower !== "babys-breath");

/* Loose stickers scattered around the polaroid: [flower, main, detail, x%, y%, size, tilt]. */
const LOOSE: [string, ColourKey, ColourKey, number, number, number, number][] = [
  ["lily", "white", "pink", -4, 6, 92, -14],
  ["peony", "pink", "rose", 78, -2, 84, 12],
  ["stock", "blush", "white", 86, 52, 76, -8],
  ["tulip", "pink", "white", -2, 70, 70, 10],
];

export default function Home() {
  return (
    <main className={styles.page}>
      <div className="wrap">
        <ComingUp />
      </div>
      <section className={`wrap ${styles.spread}`}>
        <div className={`paper ${styles.sheet}`}>
          <span className="tape tl" />
          <span className="tape tr blue" />
          <p className={`type ${styles.eyebrow}`}>no. 001 · a flower studio for one</p>
          <h1 className={styles.title}>
            she&apos;s the happiest when she gets <em>flowers</em>
          </h1>
          <p className={styles.lede}>
            A little workbench for designing her bouquets. Pick the flowers, colours and wrap, see
            it in 3D, and send the florist exactly what you mean. Or twist it from pipe cleaners.
          </p>
          <p className={`hand ${styles.steps}`}>
            make <span aria-hidden="true">✿</span> give <span aria-hidden="true">✿</span> remember
          </p>
          <div className={styles.actions}>
            <Link href="/studio" className="tag red">
              Make a bouquet
            </Link>
            <Link href="/flowers" className="tag kraft">
              See the flowers
            </Link>
            <span className={`hand ${styles.startHere}`} aria-hidden="true">
              <svg viewBox="0 0 80 44" width="64" height="36">
                <path d="M76 8 C52 2 22 6 10 30 M10 30 l-2 -12 M10 30 l11 -5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
              </svg>
              start here
            </span>
          </div>
        </div>

        <div className={styles.collage}>
          {LOOSE.map(([id, main, detail, x, y, size, tilt]) => (
            <span
              key={id}
              className={styles.loose}
              style={{ left: `${x}%`, top: `${y}%`, rotate: `${tilt}deg` }}
              aria-hidden="true"
            >
              <FlowerSticker spec={getFlower(id)!} main={hexOf(main)} detail={hexOf(detail)} size={size} />
            </span>
          ))}
          <figure className={styles.polaroid}>
            <span className="tape" />
            <div className={styles.photo}>
              <BouquetSticker bouquet={FAVOURITES} size={230} />
            </div>
            <figcaption className="hand">her favourites, no. 1</figcaption>
          </figure>
          <div className={styles.tobi} aria-hidden="true">
            <Tobi size={190} />
          </div>
          <p className={`hand ${styles.tobiSays}`}>hi! I&apos;m Tobi. I help.</p>
        </div>
      </section>

      <section className={`wrap ${styles.how}`} aria-labelledby="how-title">
        <h2 id="how-title" className="torn blush">
          how it works
        </h2>
        <ol className={styles.cards}>
          <li className={`paper ${styles.index}`}>
            <span className={`type ${styles.num}`}>01</span>
            <h3 className="hand">make</h3>
            <p>Tap flowers out of the buckets, pick the colours, wrap it up. You get a list for the florist too.</p>
            <Link href="/studio" className={styles.more}>
              open the workbench →
            </Link>
          </li>
          <li className={`paper ${styles.index}`}>
            <span className={`type ${styles.num}`}>02</span>
            <h3 className="hand">give</h3>
            <p>Send her a link. The bouquet unwraps on her phone, card and all.</p>
            <span className={`type ${styles.soon}`}>coming soon</span>
          </li>
          <li className={`paper ${styles.index}`}>
            <span className={`type ${styles.num}`}>03</span>
            <h3 className="hand">remember</h3>
            <p>Every bouquet you give gets pressed into a journal and planted in a little garden.</p>
            <span className={`type ${styles.soon}`}>coming soon</span>
          </li>
        </ol>
      </section>

      <section className={`wrap ${styles.sheetOfStickers}`} aria-labelledby="hers-title">
        <div className={`paper kraft ${styles.stickerSheet}`}>
          <span className="tape butter" />
          <h2 id="hers-title" className="torn">
            the flowers she loves
          </h2>
          <ul className={styles.hers}>
            {HER_FLOWERS.map((s, i) => {
              const spec = getFlower(s.flower)!;
              return (
                <li key={s.flower} style={{ rotate: `${[-6, 4, -3][i % 3]}deg` }}>
                  <Link href={`/flowers/${spec.id}`} className={styles.her}>
                    <FlowerSticker spec={spec} main={hexOf(s.main as ColourKey)} detail={hexOf(s.detail as ColourKey)} size={120} />
                    <span className="hand">{spec.plural.toLowerCase()}</span>
                    <span className={`type ${styles.genus}`}>{spec.genus}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <Link href="/flowers" className={`hand ${styles.allFlowers}`}>
            and {CATALOG.length - HER_FLOWERS.length} more on the flower shelf →
          </Link>
        </div>
      </section>

      <footer className={`wrap hand ${styles.foot}`}>made by hand, for one person</footer>
    </main>
  );
}
