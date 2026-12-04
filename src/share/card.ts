import { briefRows } from "@/bouquet/brief";
import { flowerGroups } from "@/bouquet/parts";
import { totalStems, type Bouquet } from "@/bouquet/schema";
import { hexOf } from "@/flowers/palette";

/*
 * The picture you send the florist: the bouquet from the front with a number
 * on each kind of flower, the numbered list underneath, then the wrap, size,
 * budget, pickup, card and notes. Drawn on a 2D canvas so it can be shared
 * as one image in WhatsApp.
 */

const W = 1080;
const PAD = 64;
const PHOTO_H = 1000;

const INK = "#2a1f22";
const SOFT = "#5a4249";
const MUTED = "#75606a";
const TOBI = "#a3172e";
const LINE = "#e9d3cb";

const TITLE = '"Fraunces Variable", Georgia, serif';
const BODY = '"Nunito Variable", "Trebuchet MS", system-ui, sans-serif';
const TYPE = '"Special Elite", "Courier New", monospace';

export type Badge = { n: number; x: number; y: number };

async function fontsReady() {
  if (typeof document === "undefined" || !document.fonts) return;
  await Promise.allSettled([
    document.fonts.load(`italic 700 64px ${TITLE}`),
    document.fonts.load(`700 34px ${BODY}`),
    document.fonts.load(`400 26px ${TYPE}`),
  ]);
}

/** Split text into lines that fit `width`. */
function wrap(ctx: CanvasRenderingContext2D, text: string, width: number): string[] {
  const lines: string[] = [];
  for (const para of text.split("\n")) {
    let line = "";
    for (const word of para.split(/\s+/)) {
      const next = line ? `${line} ${word}` : word;
      if (ctx.measureText(next).width > width && line) {
        lines.push(line);
        line = word;
      } else line = next;
    }
    lines.push(line);
  }
  return lines;
}

function badge(ctx: CanvasRenderingContext2D, n: number, x: number, y: number, r = 26) {
  ctx.save();
  ctx.shadowColor = "rgba(60,30,20,0.35)";
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 3;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.restore();
  ctx.lineWidth = 5;
  ctx.strokeStyle = TOBI;
  ctx.stroke();
  ctx.fillStyle = TOBI;
  ctx.font = `800 ${Math.round(r * 1.1)}px ${BODY}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(String(n), x, y + 1);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Lays the card out; draws only when `draw` is true. Returns the height used. */
function layout(ctx: CanvasRenderingContext2D, b: Bouquet, photo: CanvasImageSource | null, badges: Badge[], link: string | null, draw: boolean): number {
  let y = PAD;
  const inner = W - PAD * 2;

  // header strip
  ctx.font = `400 24px ${TYPE}`;
  if (draw) {
    ctx.fillStyle = MUTED;
    ctx.fillText("FLOWER ORDER", PAD, y + 20);
    const date = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
    ctx.textAlign = "right";
    ctx.fillText(date.toUpperCase(), W - PAD, y + 20);
    ctx.textAlign = "left";
  }
  y += 52;

  // title
  ctx.font = `italic 700 66px ${TITLE}`;
  for (const line of wrap(ctx, b.name.trim() || "A bouquet for her", inner)) {
    if (draw) {
      ctx.fillStyle = TOBI;
      ctx.fillText(line, PAD, y + 58);
    }
    y += 74;
  }
  ctx.font = `700 30px ${BODY}`;
  if (draw) {
    ctx.fillStyle = SOFT;
    ctx.fillText(`${totalStems(b)} stems, made from the picture and the list below`, PAD, y + 30);
  }
  y += 56;

  // the photo, with numbers on the flowers
  if (photo) {
    if (draw) {
      ctx.save();
      roundRect(ctx, PAD, y, inner, PHOTO_H, 28);
      const g = ctx.createRadialGradient(W / 2, y + PHOTO_H * 0.35, 40, W / 2, y + PHOTO_H * 0.45, PHOTO_H * 0.8);
      g.addColorStop(0, "#ffffff");
      g.addColorStop(1, "#f8dde5");
      ctx.fillStyle = g;
      ctx.fill();
      ctx.clip();
      ctx.drawImage(photo, PAD, y, inner, PHOTO_H);
      ctx.restore();
      for (const bd of badges) badge(ctx, bd.n, PAD + bd.x, y + bd.y);
    }
    y += PHOTO_H + 44;
  }

  // the numbered flowers
  const groups = flowerGroups(b);
  for (const gr of groups) {
    ctx.font = `700 34px ${BODY}`;
    const lines = wrap(ctx, gr.text, inner - 230);
    if (draw) {
      badge(ctx, gr.n, PAD + 26, y + 30, 24);
      ctx.beginPath();
      ctx.arc(PAD + 78, y + 30, 13, 0, Math.PI * 2);
      ctx.fillStyle = hexOf(gr.main);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "rgba(42,31,34,0.35)";
      ctx.stroke();
      ctx.fillStyle = INK;
      lines.forEach((l, i) => ctx.fillText(l, PAD + 108, y + 42 + i * 44));
      ctx.textAlign = "right";
      ctx.font = `800 36px ${BODY}`;
      ctx.fillText(`× ${gr.count}`, W - PAD, y + 42);
      ctx.textAlign = "left";
    }
    y += Math.max(64, 20 + lines.length * 44);
  }

  // divider
  y += 14;
  if (draw) {
    ctx.setLineDash([10, 8]);
    ctx.strokeStyle = LINE;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(PAD, y);
    ctx.lineTo(W - PAD, y);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  y += 34;

  // the details
  const labelW = 190;
  for (const row of briefRows(b)) {
    ctx.font = `600 31px ${BODY}`;
    const lines = wrap(ctx, row.value, inner - labelW);
    if (draw) {
      ctx.font = `400 24px ${TYPE}`;
      ctx.fillStyle = MUTED;
      ctx.fillText(row.label.toUpperCase(), PAD, y + 30);
      ctx.font = `600 31px ${BODY}`;
      ctx.fillStyle = row.label === "Swaps" && !b.brief.swapOk ? TOBI : INK;
      lines.forEach((l, i) => ctx.fillText(l, PAD + labelW, y + 32 + i * 42));
    }
    y += 18 + lines.length * 42;
  }

  // footer
  y += 26;
  if (link) {
    ctx.font = `400 22px ${TYPE}`;
    const text = `See it in 3D: ${link.replace(/^https?:\/\//, "")}`;
    const lines = wrap(ctx, text.length > 90 ? "See it in 3D: open the link in the message" : text, inner);
    if (draw) {
      ctx.fillStyle = MUTED;
      lines.forEach((l, i) => ctx.fillText(l, PAD, y + 24 + i * 30));
    }
    y += lines.length * 30 + 10;
  }
  return y + PAD - 20;
}

/** Draws the florist card. `badges` are in the photo's own pixels, scaled to the card. */
export async function drawBriefCard(
  b: Bouquet,
  photo: HTMLCanvasElement | null,
  badges: Badge[],
  link: string | null,
): Promise<HTMLCanvasElement> {
  await fontsReady();
  const scale = photo ? (W - PAD * 2) / photo.width : 1;
  const scaled = badges.map((bd) => ({ n: bd.n, x: bd.x * scale, y: bd.y * (PHOTO_H / (photo?.height ?? PHOTO_H)) }));

  const measure = document.createElement("canvas").getContext("2d")!;
  const height = Math.ceil(layout(measure, b, photo, scaled, link, false));

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  // paper
  ctx.fillStyle = "#fffaf6";
  ctx.fillRect(0, 0, W, height);
  ctx.fillStyle = TOBI;
  ctx.fillRect(0, 0, W, 10);
  layout(ctx, b, photo, scaled, link, true);
  return canvas;
}

export const CARD_PHOTO = { width: W - PAD * 2, height: PHOTO_H };
