import { getFlower } from "@/flowers/catalog";
import { hexOf, type ColourKey } from "@/flowers/palette";
import type { Bouquet } from "@/bouquet/schema";
import { darken } from "@/lib/colour";
import { FlowerSticker } from "./FlowerSticker";

/*
 * A flat little picture of a whole bouquet for polaroids and lists:
 * a paper cone with one sticker per kind of flower fanned out on top.
 */

const SPOTS = [
  [50, 30, 34],
  [30, 40, 30],
  [70, 40, 30],
  [40, 18, 28],
  [62, 16, 28],
  [20, 26, 24],
  [80, 26, 24],
] as const;

export function BouquetSticker({ bouquet, size = 160 }: { bouquet: Bouquet; size?: number }) {
  const kinds = bouquet.stems.slice(0, SPOTS.length);
  const paper = hexOf(bouquet.wrap.paper as ColourKey);
  const ribbon = hexOf(bouquet.wrap.ribbon as ColourKey);
  const wrapped = bouquet.wrap.style !== "none";
  const order = kinds.map((k, i) => ({ k, spot: SPOTS[i] })).sort((a, b) => a.spot[1] - b.spot[1]);

  return (
    <svg viewBox="0 0 100 120" width={size} height={size * 1.2} aria-hidden="true">
      {kinds.length === 0 && (
        <text x="50" y="50" textAnchor="middle" fontSize="9" fill="#75606a" fontFamily="var(--font-hand)">
          empty
        </text>
      )}
      <g stroke="#4F7A2E" strokeWidth="2" strokeLinecap="round">
        {order.map(({ spot }, i) => (
          <line key={i} x1={spot[0]} y1={spot[1] + 8} x2={50 + (spot[0] - 50) * 0.15} y2={104} />
        ))}
      </g>
      {order.map(({ k, spot }, i) => {
        const spec = getFlower(k.flower);
        if (!spec) return null;
        const [cx, cy, s] = spot;
        return (
          <FlowerSticker
            key={i}
            spec={spec}
            main={hexOf(k.main as ColourKey)}
            detail={hexOf(k.detail as ColourKey)}
            size={s}
            x={cx - s / 2}
            y={cy - s / 2}
          />
        );
      })}
      {wrapped && (
        <g>
          <path d="M16 58 L84 58 L56 114 L44 114 Z" fill={paper} stroke={darken(paper, 0.18)} strokeWidth="1" />
          <path d="M33 58 L47 114 M67 58 L53 114" stroke={darken(paper, 0.14)} strokeWidth="0.8" fill="none" />
        </g>
      )}
      <g fill={ribbon} stroke={darken(ribbon, 0.25)} strokeWidth="0.8">
        <path d="M50 96 C40 88 34 94 40 100 Z" />
        <path d="M50 96 C60 88 66 94 60 100 Z" />
        <path d="M49 97 L44 112 M51 97 L56 112" strokeWidth="2.4" stroke={ribbon} />
        <circle cx="50" cy="97" r="2.6" />
      </g>
    </svg>
  );
}
