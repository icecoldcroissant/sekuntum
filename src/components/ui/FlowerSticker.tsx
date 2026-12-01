import { useId } from "react";
import { headRadius } from "@/bouquet/arrange";
import { NATURE } from "@/flowers/palette";
import type { ColourRef, FlowerSpec } from "@/flowers/schema";
import { darken } from "@/lib/colour";

/*
 * A die-cut sticker of a flower, drawn from the same spec as the 3D model.
 * Open flowers are seen from above (each petal is a pipe-cleaner loop);
 * cups like tulips and spikes like stock are seen from the side.
 */

const DEG = Math.PI / 180;

type Props = {
  spec: FlowerSpec;
  main: string;
  detail: string;
  size?: number;
  /** Position inside a parent <svg>, for collages. */
  x?: number;
  y?: number;
  title?: string;
};

export function FlowerSticker({ spec, main, detail, size = 64, x, y, title }: Props) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const paint = (ref: ColourRef): string =>
    ref === "main" ? main : ref === "detail" ? detail : ref in NATURE ? NATURE[ref as keyof typeof NATURE] : ref;

  const petals = spec.head.filter((p) => p.kind === "petals");
  const cup = petals.length > 0 && petals.every((p) => p.tilt < 35);
  const R = headRadius(spec);
  const s = 1 / (R * 1.04);

  let art: React.ReactNode;
  if (spec.florets) art = <Spike spec={spec} paint={paint} />;
  else if (cup) art = <Cup spec={spec} paint={paint} />;
  else {
    art = spec.head.map((part, i) => {
      switch (part.kind) {
        case "petals": {
          const r = part.length * Math.sin(Math.min(part.tilt, 90) * DEG) * spec.headScale * s;
          const w = Math.min(part.width * spec.headScale * s * 0.95, r * 0.55);
          const c = paint(part.colour);
          return (
            <g key={i}>
              {Array.from({ length: part.count }, (_, k) => {
                const a = part.twist + (k * 360) / part.count;
                const col = part.altEvery && part.altColour && k % part.altEvery === 0 ? paint(part.altColour) : c;
                return (
                  <g key={k} transform={`rotate(${a})`}>
                    <ellipse cx={0} cy={-r / 2} rx={w} ry={r / 2} fill={col} fillOpacity={0.42} stroke={col} strokeWidth={0.075} />
                    {part.vein && <line x1={0} y1={-r * 0.1} x2={0} y2={-r * 0.72} stroke={paint(part.vein)} strokeWidth={0.06} strokeLinecap="round" />}
                  </g>
                );
              })}
            </g>
          );
        }
        case "bud":
        case "coil": {
          const r = part.radius * spec.headScale * s;
          const c = paint(part.colour);
          return part.kind === "bud" ? (
            <circle key={i} r={r} fill={c} stroke={darken(c, 0.2)} strokeWidth={0.04} />
          ) : (
            <circle key={i} r={r} fill="none" stroke={c} strokeWidth={0.09} />
          );
        }
        case "stamens":
          return (
            <g key={i}>
              {Array.from({ length: part.count }, (_, k) => {
                const a = ((k * 360) / part.count + 30) * DEG;
                const d = part.spread * spec.headScale * s * 1.6;
                return (
                  <g key={k}>
                    <line x1={0} y1={0} x2={Math.cos(a) * d} y2={Math.sin(a) * d} stroke={paint(part.colour)} strokeWidth={0.03} />
                    <circle cx={Math.cos(a) * d} cy={Math.sin(a) * d} r={0.08} fill={paint(part.tip)} />
                  </g>
                );
              })}
            </g>
          );
        case "cluster":
          return (
            <g key={i}>
              {Array.from({ length: part.twigs }, (_, k) => {
                const a = (k * 137.5 + i * 23) * DEG;
                const d = part.length * part.spread * [0.3, 0.65, 1][k % 3] * s;
                return Array.from({ length: part.buds }, (_, j) => {
                  const n = k * part.buds + j;
                  const alt = part.altEvery && part.altColour && n % part.altEvery === 0;
                  const ba = a + j * 0.9;
                  return (
                    <circle
                      key={`${k}-${j}`}
                      cx={Math.cos(a) * d + Math.cos(ba) * 0.09}
                      cy={Math.sin(a) * d + Math.sin(ba) * 0.09}
                      r={part.budRadius * s * 1.1}
                      fill={paint(alt ? part.altColour! : part.colour)}
                      stroke={darken(paint(part.colour), 0.25)}
                      strokeWidth={0.03}
                    />
                  );
                });
              })}
            </g>
          );
      }
    });
  }

  return (
    <svg
      viewBox="-1.3 -1.3 2.6 2.6"
      width={size}
      height={size}
      x={x}
      y={y}
      className="sticker"
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <defs>
        <filter id={`die${id}`} x="-25%" y="-25%" width="150%" height="150%">
          <feMorphology in="SourceAlpha" operator="dilate" radius="0.13" result="grown" />
          <feFlood floodColor="#ffffff" />
          <feComposite in2="grown" operator="in" result="edge" />
          <feMerge>
            <feMergeNode in="edge" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <g filter={`url(#die${id})`}>{art}</g>
    </svg>
  );
}

type Paint = (ref: ColourRef) => string;

/** Cup flowers (tulips) from the side. */
function Cup({ spec, paint }: { spec: FlowerSpec; paint: Paint }) {
  const rings = spec.head.filter((p) => p.kind === "petals");
  return (
    <g transform="translate(0 0.75)">
      <line x1={0} y1={0.1} x2={0} y2={0.5} stroke={NATURE.stem} strokeWidth={0.12} strokeLinecap="round" />
      {rings.map((ring, i) => {
        const c = paint(ring.colour);
        const angles = i === 0 ? [-24, 24] : [0];
        return angles.map((a) => (
          <ellipse
            key={`${i}-${a}`}
            cx={0}
            cy={-0.75}
            rx={0.42}
            ry={0.78}
            transform={`rotate(${a} 0 0)`}
            fill={c}
            fillOpacity={0.45}
            stroke={c}
            strokeWidth={0.08}
          />
        ));
      })}
    </g>
  );
}

/** Spike flowers (stock) from the side: florets stacked up a stem. */
function Spike({ spec, paint }: { spec: FlowerSpec; paint: Paint }) {
  const f = spec.florets!;
  const n = 7;
  return (
    <g>
      <line x1={0} y1={1.25} x2={0} y2={-1.15} stroke={NATURE.stem} strokeWidth={0.1} strokeLinecap="round" />
      {Array.from({ length: n }, (_, i) => {
        const t = i / (n - 1);
        const y = 0.95 - t * 1.95;
        const r = 0.36 - t * 0.17;
        const xo = (i % 2 ? 1 : -1) * 0.14;
        const c = paint(f.detailEvery && i % f.detailEvery === 0 ? "detail" : "main");
        return (
          <g key={i} transform={`translate(${xo} ${y})`}>
            {[0, 90, 180, 270].map((a) => (
              <ellipse key={a} cx={0} cy={-r / 2} rx={r * 0.42} ry={r / 2} transform={`rotate(${a + 45})`} fill={c} fillOpacity={0.5} stroke={c} strokeWidth={0.06} />
            ))}
            <circle r={0.05} fill={NATURE.pollen} />
          </g>
        );
      })}
    </g>
  );
}
