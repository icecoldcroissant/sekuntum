"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { NATURE } from "@/flowers/palette";
import type { Look } from "@/lib/prefs";
import type { ColourRef, FlowerSpec, HeadPart, PetalRingPart } from "@/flowers/schema";
import {
  ball,
  coil,
  petalLoop,
  seeded,
  stamenTip,
  stamenWire,
  stemCurve,
  twigTip,
  twigWire,
  veinLine,
} from "./geometry";
import { DEFAULT_HINTS, freshLeaf, freshPetal, petalMaterial, smooth, type FreshHints } from "./fresh";
import { pipeCleaner } from "./pipeCleaner";
import { posyGeometry } from "./posy";

const DEG = Math.PI / 180;
const UP = new THREE.Vector3(0, 1, 0);

/** Fresh flowers from a florist, or the pipe-cleaner version you twist yourself. */
export type { Look };

export type FlowerProps = {
  spec: FlowerSpec;
  /** Hex colour for parts marked "main". */
  main: string;
  /** Hex colour for parts marked "detail". */
  detail: string;
  look?: Look;
  /** 0 = assembled, 1 = parts pulled apart to show how it is made. */
  exploded?: number;
  /** Overrides the spec's handmade unevenness. */
  wobble?: number;
  /** Changes which way each petal wobbles, so two of the same flower differ. */
  seed?: number;
  showStem?: boolean;
  /** Leaves on the stem; bouquets hide them inside the wrap. */
  showLeaves?: boolean;
  /** A custom stem path (bouquets route every stem through one tying point). */
  curve?: THREE.CatmullRomCurve3;
  /** Which way the head faces; defaults to the stem's direction. */
  facing?: THREE.Vector3;
};

type Resolve = (ref: ColourRef) => string;

export function Flower({
  spec,
  main,
  detail,
  look = "pipe",
  exploded = 0,
  wobble,
  seed = 7,
  showStem = true,
  showLeaves = true,
  curve: customCurve,
  facing,
}: FlowerProps) {
  const resolve: Resolve = (ref) =>
    ref === "main" ? main : ref === "detail" ? detail : ref in NATURE ? NATURE[ref as keyof typeof NATURE] : ref;
  const fresh = look === "fresh";
  const solid = (hex: string) => (fresh ? smooth(hex) : pipeCleaner(hex));

  const stem = useMemo(() => {
    const curve = customCurve ?? stemCurve(spec.stem.length, spec.stem.bend);
    const radius = fresh ? spec.stem.wire * 0.95 : spec.stem.wire;
    const geometry = new THREE.TubeGeometry(curve, customCurve ? 32 : 64, radius, fresh ? 10 : 8, false);
    const direction = (facing?.clone() ?? curve.getTangent(1)).normalize();
    const axis = direction.lerp(UP, spec.upright).normalize();
    const headTilt = new THREE.Quaternion().setFromUnitVectors(UP, axis);
    return { curve, geometry, headTilt, headAt: curve.getPoint(1) };
  }, [spec, customCurve, facing, fresh]);

  useEffect(() => () => stem.geometry.dispose(), [stem]);

  const amount = wobble ?? spec.wobble;
  const partRefs = useRef<(THREE.Group | null)[]>([]);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => invalidate(), [exploded, invalidate]);

  useFrame((_, dt) => {
    const k = 1 - Math.exp(-dt * 6);
    const middle = (spec.head.length - 1) / 2;
    let moving = false;
    spec.head.forEach((part, i) => {
      const g = partRefs.current[i];
      if (!g) return;
      // spread the parts out around the head's centre, so nothing leaves the frame
      const target = part.lift + exploded * (i - middle) * 0.34;
      const gap = target - g.position.y;
      if (Math.abs(gap) > 0.0005) {
        g.position.y += gap * k;
        moving = true;
      }
    });
    // when the canvas only draws on demand, keep asking for frames until the parts settle
    if (moving) invalidate();
  });

  return (
    <group>
      {showStem && (
        <>
          <mesh geometry={stem.geometry} material={solid(NATURE.stem)} />
          {spec.florets && (
            <Florets florets={spec.florets} curve={stem.curve} resolve={resolve} look={look} wobble={amount} seed={seed} />
          )}
          {showLeaves &&
            spec.stem.leaves.map((leaf, i) => {
              const p = stem.curve.getPoint(leaf.at);
              return (
                <group key={i} position={p} rotation={[0, leaf.turn * DEG, 0]}>
                  <group rotation={[leaf.angle * DEG, 0, 0]}>
                    {fresh ? (
                      <mesh geometry={freshLeaf(leaf.length, leaf.width, 0.18, NATURE.leaf, "#c9dfa2")} material={petalMaterial()} />
                    ) : (
                      <>
                        <mesh geometry={petalLoop(leaf.length, leaf.width, 0.18, 0.032)} material={pipeCleaner(NATURE.leaf)} />
                        <mesh geometry={veinLine(leaf.length, 0.18, 0.018)} material={pipeCleaner(NATURE.stem)} />
                      </>
                    )}
                  </group>
                </group>
              );
            })}
        </>
      )}
      <group position={stem.headAt} quaternion={stem.headTilt} scale={spec.headScale}>
        {spec.head.map((part, i) => (
          <group
            key={i}
            ref={(g) => {
              partRefs.current[i] = g;
            }}
            position={[0, part.lift, 0]}
          >
            <Part part={part} index={i} resolve={resolve} look={look} wobble={amount} seed={seed} />
          </group>
        ))}
      </group>
    </group>
  );
}

/** Small flowers spiralling up the top of the stem (stock, snapdragons). */
function Florets({
  florets,
  curve,
  resolve,
  look,
  wobble,
  seed,
}: {
  florets: NonNullable<FlowerSpec["florets"]>;
  curve: THREE.CatmullRomCurve3;
  resolve: Resolve;
  look: Look;
  wobble: number;
  seed: number;
}) {
  const placed = useMemo(() => {
    const { from, to, count, size, stalk, angle } = florets;
    // how much each floret leans along the stem rather than straight out of it
    const along = 1 / Math.tan(Math.max(1, angle) * DEG);
    return Array.from({ length: count }, (_, i) => {
      const f = count === 1 ? 1 : i / (count - 1);
      const t = from + (to - from) * f;
      const turn = i * 137.5 * DEG;
      const side = new THREE.Vector3(Math.cos(turn), 0, Math.sin(turn));
      const dir = curve.getTangent(t).multiplyScalar(along).add(side).normalize();
      const base = curve.getPoint(t);
      return {
        base,
        position: base.clone().addScaledVector(dir, stalk),
        quaternion: new THREE.Quaternion().setFromUnitVectors(UP, dir),
        scale: size[0] + (size[1] - size[0]) * f,
        swap: florets.detailEvery > 0 && i % florets.detailEvery === 0,
      };
    });
  }, [florets, curve]);

  const swapped: Resolve = (ref) => resolve(ref === "main" ? "detail" : ref);
  const fresh = look === "fresh";
  const stalk = florets.stalk > 0 ? twigWire(florets.stalk, 0, fresh ? 0.022 : 0.03) : null;
  const stalkMaterial = fresh ? smooth(NATURE.stem) : pipeCleaner(NATURE.stem);

  return (
    <>
      {placed.map((p, i) => (
        <group key={i}>
          {stalk && <mesh geometry={stalk} position={p.base} quaternion={p.quaternion} material={stalkMaterial} />}
          {/* real florets crowd the spike more than wire ones */}
          <group position={p.position} quaternion={p.quaternion} scale={fresh && !stalk ? p.scale * 1.3 : p.scale}>
            {florets.parts.map((part, j) => (
              <group key={j} position={[0, part.lift, 0]}>
                <Part part={part} index={i * 10 + j} resolve={p.swap ? swapped : resolve} look={look} wobble={wobble} seed={seed} />
              </group>
            ))}
          </group>
        </group>
      ))}
    </>
  );
}

function hintsFor(part: PetalRingPart): FreshHints {
  const f = part.fresh ?? {};
  return {
    shape: f.shape ?? DEFAULT_HINTS.shape,
    cup: f.cup ?? DEFAULT_HINTS.cup,
    ruffle: f.ruffle ?? DEFAULT_HINTS.ruffle,
    wide: f.wide ?? DEFAULT_HINTS.wide,
    roll: f.roll ?? DEFAULT_HINTS.roll,
    fringe: f.fringe ?? DEFAULT_HINTS.fringe,
  };
}

function Part({
  part,
  index,
  resolve,
  look,
  wobble,
  seed,
}: {
  part: HeadPart;
  index: number;
  resolve: Resolve;
  look: Look;
  wobble: number;
  seed: number;
}) {
  const fresh = look === "fresh";
  const solid = (ref: ColourRef) => (fresh ? smooth(resolve(ref)) : pipeCleaner(resolve(ref)));

  switch (part.kind) {
    case "petals": {
      const rand = seeded(seed * 1000 + index * 97);
      let shapes: {
        normal: THREE.BufferGeometry;
        alt: THREE.BufferGeometry | null;
        vein: THREE.BufferGeometry | null;
        inner: THREE.BufferGeometry | null;
      };
      if (fresh) {
        const hints = hintsFor(part);
        const throat = part.fresh?.throat ? resolve(part.fresh.throat) : null;
        const stripe = part.vein ? resolve(part.vein) : null;
        const edge = part.edge ? resolve(part.edge) : null;
        const make = (colour: ColourRef) =>
          freshPetal(part.fresh?.length ?? part.length, part.width, part.fresh?.curl ?? part.curl, hints, {
            main: resolve(colour),
            stripe,
            throat,
            edge,
          });
        shapes = { normal: make(part.colour), alt: part.altColour ? make(part.altColour) : null, vein: null, inner: null };
      } else {
        shapes = {
          normal: petalLoop(part.length, part.width, part.curl, part.wire),
          alt: null,
          vein: part.vein ? veinLine(part.length, part.curl, part.wire * 0.7) : null,
          // a two-colour petal is a loop inside a loop, the rim colour outside
          inner: part.edge ? petalLoop(part.length * 0.68, part.width * 0.56, part.curl * 0.6, part.wire) : null,
        };
      }
      const base = fresh ? (part.fresh?.base ?? 0) : 0;
      const ringTilt = fresh ? (part.fresh?.tilt ?? part.tilt) : part.tilt;
      return (
        <>
          {Array.from({ length: part.count }, (_, k) => {
            // fresh petals wobble less: real flowers are tidier than hand-twisted wire
            const jitter = fresh ? wobble * 0.45 : wobble;
            const turn = part.twist + (k * 360) / part.count + (rand() - 0.5) * jitter * 10;
            const tilt = ringTilt + (rand() - 0.5) * jitter * 14;
            const size = 1 + (rand() - 0.5) * jitter * 0.14;
            const useAlt = part.altEvery > 0 && part.altColour && k % part.altEvery === 0;
            const colour = useAlt ? part.altColour! : part.colour;
            return (
              <group key={k} rotation={[0, turn * DEG, 0]}>
                <group position={[0, 0, base]} rotation={[tilt * DEG, 0, 0]} scale={size}>
                  {fresh ? (
                    <mesh geometry={useAlt && shapes.alt ? shapes.alt : shapes.normal} material={petalMaterial()} />
                  ) : (
                    <>
                      <mesh geometry={shapes.normal} material={solid(part.edge ?? colour)} />
                      {shapes.inner && <mesh geometry={shapes.inner} material={solid(colour)} />}
                      {shapes.vein && <mesh geometry={shapes.vein} material={solid(part.vein!)} />}
                    </>
                  )}
                </group>
              </group>
            );
          })}
        </>
      );
    }
    case "bud":
      return <mesh geometry={ball(part.radius)} scale={[1, part.squash, 1]} material={solid(part.colour)} />;
    case "coil":
      return fresh && part.freshAs === "dome" ? (
        // a real flower's heart is a soft dome, not a ring
        <mesh geometry={ball(part.radius * 1.15)} scale={[1, 0.55, 1]} material={smooth(resolve(part.colour))} />
      ) : fresh ? (
        // a soft ring of pollen round the eye
        <mesh geometry={coil(part.radius * 0.85, part.wire * 0.75)} position={[0, 0.04, 0]} rotation={[Math.PI / 2, 0, 0]} material={smooth(resolve(part.colour))} />
      ) : (
        <mesh geometry={coil(part.radius, part.wire)} rotation={[Math.PI / 2, 0, 0]} material={solid(part.colour)} />
      );
    case "cluster": {
      const leans = [0.3, 0.65, 1];
      const lengths = [1, 0.8, 0.62];
      return (
        <>
          {Array.from({ length: part.twigs }, (_, k) => {
            const variant = k % 3;
            const lean = part.spread * leans[variant];
            const length = part.length * lengths[variant];
            const tip = twigTip(length, lean);
            return (
              <group key={k} rotation={[0, (k * 137.5 + index * 23) * DEG, 0]}>
                <mesh geometry={twigWire(length, lean, fresh ? 0.01 : 0.014)} material={solid("stem")} />
                {Array.from({ length: part.buds }, (_, j) => {
                  const a = j * 2.1 + k;
                  const n = k * part.buds + j;
                  const alt = part.altEvery > 0 && part.altColour && n % part.altEvery === 0;
                  return (
                    <mesh
                      key={j}
                      geometry={ball(part.budRadius)}
                      position={[
                        tip.x + part.budRadius * 1.2 * Math.cos(a),
                        tip.y + part.budRadius * 0.8 * (j % 2),
                        part.budRadius * 1.2 * Math.sin(a),
                      ]}
                      material={solid(alt ? part.altColour! : part.colour)}
                    />
                  );
                })}
              </group>
            );
          })}
        </>
      );
    }
    case "posy": {
      const g = posyGeometry(part, look, {
        main: resolve(part.floret.colour),
        alt: resolve(part.altColour ?? part.floret.colour),
      });
      return (
        // each flower turns its ball a different way, so a bunch of them don't look stamped
        <group rotation={[0, (seed * 47 + index * 13) % 360 * DEG, 0]}>
          <mesh geometry={g.main} material={fresh ? petalMaterial() : solid(part.floret.colour)} />
          {g.alt && <mesh geometry={g.alt} material={solid(part.altColour!)} />}
          {g.centres && part.centre && <mesh geometry={g.centres} material={solid(part.centre)} />}
        </group>
      );
    }
    case "stamens": {
      const wireGeo = stamenWire(part.length, part.spread, fresh ? 0.01 : 0.014);
      const tip = stamenTip(part.length, part.spread);
      return (
        <>
          {Array.from({ length: part.count }, (_, k) => (
            <group key={k} rotation={[0, ((k * 360) / part.count + 30) * DEG, 0]}>
              <mesh geometry={wireGeo} material={fresh ? smooth("#cfe0a8") : solid(part.colour)} />
              <mesh
                geometry={ball(0.05)}
                position={tip}
                // real anthers are little bars sitting crosswise on the filament
                scale={fresh ? [0.55, 0.5, 1.5] : [1, 0.8, 1]}
                material={solid(part.tip)}
              />
            </group>
          ))}
        </>
      );
    }
  }
}
