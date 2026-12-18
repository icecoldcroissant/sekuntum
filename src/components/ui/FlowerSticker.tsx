import { useId } from "react";
import { headRadius, roleOf } from "@/bouquet/arrange";
import { NATURE } from "@/flowers/palette";
import type { ColourRef, FlowerSpec, HeadPart } from "@/flowers/schema";
import { darken } from "@/lib/colour";

/*
 * A die-cut sticker of a flower, drawn from the same spec as the 3D model.
 * Open flowers are seen from above (each petal is a pipe-cleaner loop);
 * cups like tulips, spikes like stock, sprays and sprigs are seen from the side.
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

type Paint = (ref: ColourRef) => string;

export function FlowerSticker({ spec, main, detail, size = 64, x, y, title }: Props) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const paint: Paint = (ref) =>
    ref === "main" ? main : ref === "detail" ? detail : ref in NATURE ? NATURE[ref as keyof typeof NATURE] : ref;

  const petals = spec.head.filter((p) => p.kind === "petals");
  const cup = petals.length > 0 && petals.every((p) => p.tilt < 35);
  const role = roleOf(spec);

  let art: React.ReactNode;
  if (role === "spike") art = <Spike spec={spec} paint={paint} />;
  else if (role === "foliage") art = <Sprig spec={spec} paint={paint} />;
  else if (spec.florets) art = <Spray spec={spec} paint={paint} />;
  else if (cup) art = <Cup spec={spec} paint={paint} />;
  else art = <TopView parts={spec.head} scale={spec.headScale / (headRadius(spec) * 1.04)} paint={paint} />;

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

/** An open flower from above. `scale` turns spec units into sticker units. */
function TopView({ parts, scale: s, paint }: { parts: readonly HeadPart[]; scale: number; paint: Paint }) {
  return (
    <>
      {parts.map((part, i) => {
        switch (part.kind) {
          case "petals": {
            const r = part.length * Math.sin(Math.min(part.tilt, 90) * DEG) * s;
            const w = Math.min(part.width * s * 0.95, r * 0.55);
            const c = paint(part.colour);
            return (
              <g key={i}>
                {Array.from({ length: part.count }, (_, k) => {
                  const a = part.twist + (k * 360) / part.count;
                  const col = part.altEvery && part.altColour && k % part.altEvery === 0 ? paint(part.altColour) : c;
                  const rim = part.edge ? paint(part.edge) : col;
                  return (
                    <g key={k} transform={`rotate(${a})`}>
                      <ellipse cx={0} cy={-r / 2} rx={w} ry={r / 2} fill={col} fillOpacity={0.42} stroke={rim} strokeWidth={0.075} />
                      {part.vein && <line x1={0} y1={-r * 0.1} x2={0} y2={-r * 0.72} stroke={paint(part.vein)} strokeWidth={0.06} strokeLinecap="round" />}
                    </g>
                  );
                })}
              </g>
            );
          }
          case "bud":
          case "coil": {
            const r = part.radius * s;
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
                  const d = part.spread * s * 1.6;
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
          case "posy": {
            // a ball of little four-petal florets, seen from above
            const n = Math.min(part.count, 26);
            const R = part.radius * s * 0.92;
            const fr = part.floret.length * s * 0.95;
            const main = paint(part.floret.colour);
            const alt = part.altColour ? paint(part.altColour) : main;
            return (
              <g key={i}>
                <circle r={R + fr * 0.4} fill={main} fillOpacity={0.25} />
                {Array.from({ length: n }, (_, k) => {
                  const d = R * Math.sqrt((k + 0.5) / n);
                  const a = k * 137.5 * DEG;
                  const c = part.altEvery && k % part.altEvery === 0 ? alt : main;
                  return (
                    <g key={k} transform={`translate(${Math.cos(a) * d} ${Math.sin(a) * d}) rotate(${k * 37})`}>
                      {[0, 90, 180, 270].map((r) => (
                        <ellipse key={r} cx={0} cy={-fr / 2} rx={fr * 0.36} ry={fr / 2} transform={`rotate(${r})`} fill={c} fillOpacity={0.6} stroke={c} strokeWidth={0.04} />
                      ))}
                    </g>
                  );
                })}
              </g>
            );
          }
        }
      })}
    </>
  );
}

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

/** Sprays (spray roses): the main flower on top and smaller ones on side stems. */
function Spray({ spec, paint }: { spec: FlowerSpec; paint: Paint }) {
  const f = spec.florets!;
  const head = headRadius({ ...spec, florets: undefined });
  const big = 0.52 / head;
  const sides = [
    { x: -0.66, y: 0.2, k: 0.72 },
    { x: 0.66, y: 0.34, k: 0.66 },
    { x: -0.12, y: 0.78, k: 0.5 },
  ].slice(0, Math.max(1, Math.min(3, f.count)));
  // side flowers drawn open if the florets are open flowers, else as smaller copies of the head
  const open = f.parts.some((p) => p.kind === "petals" && p.tilt >= 35);
  return (
    <g>
      <path d="M0 1.25 L0 -0.45" stroke={NATURE.stem} strokeWidth={0.09} strokeLinecap="round" />
      {sides.map((p, i) => (
        <path key={i} d={`M0 ${p.y + 0.45} Q${p.x * 0.35} ${p.y + 0.25} ${p.x} ${p.y}`} stroke={NATURE.stem} strokeWidth={0.06} fill="none" strokeLinecap="round" />
      ))}
      {sides.map((p, i) => (
        <g key={i} transform={`translate(${p.x} ${p.y}) scale(${p.k})`}>
          {open ? <TopView parts={f.parts} scale={big} paint={paint} /> : <Bud parts={f.parts} paint={paint} />}
        </g>
      ))}
      <g transform="translate(0 -0.45)">
        <TopView parts={spec.head} scale={big} paint={paint} />
      </g>
    </g>
  );
}

/** A closed bud from the side. */
function Bud({ parts, paint }: { parts: readonly HeadPart[]; paint: Paint }) {
  const ring = parts.find((p) => p.kind === "petals");
  const c = ring ? paint(ring.colour) : NATURE.leaf;
  const rim = ring?.kind === "petals" && ring.edge ? paint(ring.edge) : c;
  return <ellipse cx={0} cy={-0.1} rx={0.26} ry={0.4} fill={c} fillOpacity={0.6} stroke={rim} strokeWidth={0.08} />;
}

/** Foliage (eucalyptus) from the side: a bending stem with round leaves. */
function Sprig({ spec, paint }: { spec: FlowerSpec; paint: Paint }) {
  const f = spec.florets!;
  const n = 9;
  return (
    <g transform="rotate(14)">
      <path d="M0 1.25 Q0.15 0 -0.05 -1.2" stroke={NATURE.stem} strokeWidth={0.06} fill="none" strokeLinecap="round" />
      {Array.from({ length: n }, (_, i) => {
        const t = i / (n - 1);
        const y = 1.0 - t * 2.1;
        const x = 0.15 * Math.sin(t * 2.6) - 0.05 * t;
        const r = 0.34 - t * 0.17;
        const side = i % 2 ? 1 : -1;
        const c = paint(f.detailEvery && i % f.detailEvery === 0 ? "detail" : "main");
        return <ellipse key={i} cx={x + side * r * 0.85} cy={y} rx={r} ry={r * 0.82} fill={c} fillOpacity={0.55} stroke={darken(c, 0.12)} strokeWidth={0.05} />;
      })}
    </g>
  );
}
