import { getFlower } from "@/flowers/catalog";
import { hexOf, type ColourKey } from "@/flowers/palette";
import { isContainer, type Bouquet } from "@/bouquet/schema";
import { darken } from "@/lib/colour";
import { FlowerSticker } from "./FlowerSticker";

/*
 * A flat little picture of a whole bouquet for polaroids and lists:
 * its wrap (a paper cone, a box, a basket...) with one sticker per kind of
 * flower fanned out on top.
 */

const KRAFT = "#d4b083";
const WICKER = "#c4955c";
const CONE = "M16 58 L84 58 L56 114 L44 114 Z";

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
  const style = bouquet.wrap.style;
  const paper = hexOf(bouquet.wrap.paper as ColourKey);
  const inner = hexOf(bouquet.wrap.inner as ColourKey);
  const ribbon = hexOf(bouquet.wrap.ribbon as ColourKey);
  const contained = isContainer(style);
  const order = kinds.map((k, i) => ({ k, spot: SPOTS[i] })).sort((a, b) => a.spot[1] - b.spot[1]);
  const bowY = style === "box" ? 86 : style === "basket" ? 74 : 96;

  return (
    <svg viewBox="0 0 100 120" width={size} height={size * 1.2} aria-hidden="true">
      {style === "basket" && <path d="M17 68 Q16 -6 50 -4 Q84 -6 83 68" fill="none" stroke={darken(WICKER, 0.1)} strokeWidth="3.2" />}
      {style === "korean" && (
        <path d="M12 60 L20 22 L34 46 L50 14 L66 46 L80 22 L88 60 Z" fill={inner} stroke={darken(inner, 0.15)} strokeWidth="0.8" />
      )}
      {kinds.length === 0 && (
        <text x="50" y="50" textAnchor="middle" fontSize="9" fill="#75606a" fontFamily="var(--font-hand)">
          empty
        </text>
      )}
      <g stroke="#4F7A2E" strokeWidth="2" strokeLinecap="round">
        {order.map(({ spot }, i) => (
          <line key={i} x1={spot[0]} y1={spot[1] + 8} x2={50 + (spot[0] - 50) * (contained ? 0.6 : 0.15)} y2={contained ? 80 : 104} />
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
      <Wrapping style={style} paper={paper} inner={inner} ribbon={ribbon} />
      <g fill={ribbon} stroke={darken(ribbon, 0.25)} strokeWidth="0.8" transform={`translate(0 ${bowY - 96})`}>
        <path d="M50 96 C40 88 34 94 40 100 Z" />
        <path d="M50 96 C60 88 66 94 60 100 Z" />
        <path d="M49 97 L44 112 M51 97 L56 112" strokeWidth="2.4" stroke={ribbon} />
        <circle cx="50" cy="97" r="2.6" />
      </g>
    </svg>
  );
}

/** The wrap in front of the stems. */
function Wrapping({ style, paper, inner, ribbon }: { style: Bouquet["wrap"]["style"]; paper: string; inner: string; ribbon: string }) {
  switch (style) {
    case "none":
      return null;
    case "box":
      return (
        <g>
          <path d="M18 62 L18 106 Q50 116 82 106 L82 62 Z" fill={paper} stroke={darken(paper, 0.18)} strokeWidth="1" />
          <ellipse cx="50" cy="62" rx="32" ry="6" fill={darken(paper, 0.08)} stroke={darken(paper, 0.18)} strokeWidth="1" />
          <path d="M18 82 Q50 92 82 82 L82 89 Q50 99 18 89 Z" fill={ribbon} />
        </g>
      );
    case "basket":
      return (
        <g>
          <path d="M16 68 L22 108 Q50 116 78 108 L84 68 Z" fill={WICKER} stroke={darken(WICKER, 0.25)} strokeWidth="1" />
          <path d="M18 80 Q50 88 82 80 M20 92 Q50 100 80 92 M30 70 L32 111 M50 72 L50 113 M70 70 L68 111" stroke={darken(WICKER, 0.22)} strokeWidth="0.9" fill="none" />
          <ellipse cx="50" cy="68" rx="34" ry="5" fill="none" stroke={darken(WICKER, 0.15)} strokeWidth="2.4" />
        </g>
      );
    case "kraft":
      return (
        <g>
          <path d="M18 60 L26 48 L36 58 L50 46 L64 58 L74 48 L82 60 Z" fill={inner} stroke={darken(inner, 0.15)} strokeWidth="0.8" />
          <path d="M14 58 Q22 54 30 59 Q40 53 50 58 Q60 53 70 59 Q78 54 86 58 L56 114 L44 114 Z" fill={KRAFT} stroke={darken(KRAFT, 0.2)} strokeWidth="1" />
          <path d="M30 64 L40 84 M68 66 L60 86" stroke={darken(KRAFT, 0.15)} strokeWidth="0.8" fill="none" />
        </g>
      );
    case "cellophane":
      return (
        <g>
          <path d="M10 40 L26 58 L50 30 L74 58 L90 40 L56 114 L44 114 Z" fill="#ffffff" fillOpacity="0.28" stroke="#ffffff" strokeOpacity="0.9" strokeWidth="1" />
          <path d="M28 66 L36 80 M70 62 L64 74" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" />
        </g>
      );
    case "mesh":
      return (
        <g>
          <path d={CONE} fill={inner} stroke={darken(inner, 0.18)} strokeWidth="1" />
          <path d="M10 56 Q18 50 26 56 Q34 50 42 56 Q50 50 58 56 Q66 50 74 56 Q82 50 90 56 L56 114 L44 114 Z" fill={paper} fillOpacity="0.35" stroke={paper} strokeWidth="1" />
          <path d="M20 60 L52 112 M36 58 L60 98 M52 58 L66 84 M80 60 L48 112 M64 58 L40 98 M48 58 L34 84" stroke={paper} strokeWidth="0.8" fill="none" />
        </g>
      );
    case "korean":
      return (
        <g>
          <path d="M8 64 L22 50 L36 62 L50 52 L64 62 L78 50 L92 64 L56 114 L44 114 Z" fill={paper} stroke={darken(paper, 0.18)} strokeWidth="1" />
          <path d="M36 62 L46 114 M64 62 L54 114" stroke={darken(paper, 0.14)} strokeWidth="0.8" fill="none" />
        </g>
      );
    case "cone":
    case "simple":
      return (
        <g>
          <path d={CONE} fill={paper} stroke={darken(paper, 0.18)} strokeWidth="1" />
          <path d="M33 58 L47 114 M67 58 L53 114" stroke={darken(paper, 0.14)} strokeWidth="0.8" fill="none" />
        </g>
      );
  }
}
