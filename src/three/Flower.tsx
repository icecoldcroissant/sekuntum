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
    const { from, to, count, size } = florets;
    return Array.from({ length: count }, (_, i) => {
      const f = count === 1 ? 1 : i / (count - 1);
      const t = from + (to - from) * f;
      const angle = i * 137.5 * DEG;
      const side = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle));
      const dir = curve.getTangent(t).multiplyScalar(0.55).add(side).normalize();
      return {
        position: curve.getPoint(t),
        quaternion: new THREE.Quaternion().setFromUnitVectors(UP, dir),
        scale: size[0] + (size[1] - size[0]) * f,
        swap: florets.detailEvery > 0 && i % florets.detailEvery === 0,
      };
    });
  }, [florets, curve]);

  const swapped: Resolve = (ref) => resolve(ref === "main" ? "detail" : ref);

  return (
    <>
      {placed.map((p, i) => (
        // real florets crowd the spike more than wire ones
        <group key={i} position={p.position} quaternion={p.quaternion} scale={look === "fresh" ? p.scale * 1.3 : p.scale}>
          {florets.parts.map((part, j) => (
            <group key={j} position={[0, part.lift, 0]}>
              <Part part={part} index={i * 10 + j} resolve={p.swap ? swapped : resolve} look={look} wobble={wobble} seed={seed} />
            </group>
          ))}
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
      let shapes: { normal: THREE.BufferGeometry; alt: THREE.BufferGeometry | null; vein: THREE.BufferGeometry | null };
      if (fresh) {
        const hints = hintsFor(part);
        const throat = part.fresh?.throat ? resolve(part.fresh.throat) : null;
        const stripe = part.vein ? resolve(part.vein) : null;
        const make = (colour: ColourRef) =>
          freshPetal(part.length, part.width, part.curl, hints, { main: resolve(colour), stripe, throat });
        shapes = { normal: make(part.colour), alt: part.altColour ? make(part.altColour) : null, vein: null };
      } else {
        shapes = {
          normal: petalLoop(part.length, part.width, part.curl, part.wire),
          alt: null,
          vein: part.vein ? veinLine(part.length, part.curl, part.wire * 0.7) : null,
        };
      }
      return (
        <>
          {Array.from({ length: part.count }, (_, k) => {
            // fresh petals wobble less: real flowers are tidier than hand-twisted wire
            const jitter = fresh ? wobble * 0.45 : wobble;
            const turn = part.twist + (k * 360) / part.count + (rand() - 0.5) * jitter * 10;
            const tilt = part.tilt + (rand() - 0.5) * jitter * 14;
            const size = 1 + (rand() - 0.5) * jitter * 0.14;
            const useAlt = part.altEvery > 0 && part.altColour && k % part.altEvery === 0;
            return (
              <group key={k} rotation={[0, turn * DEG, 0]}>
                <group rotation={[tilt * DEG, 0, 0]} scale={size}>
                  {fresh ? (
                    <mesh geometry={useAlt && shapes.alt ? shapes.alt : shapes.normal} material={petalMaterial()} />
                  ) : (
                    <>
                      <mesh geometry={shapes.normal} material={solid(useAlt ? part.altColour! : part.colour)} />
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
      return fresh ? (
        // a real flower's heart is a soft dome, not a ring
        <mesh geometry={ball(part.radius * 1.15)} scale={[1, 0.55, 1]} material={smooth(resolve(part.colour))} />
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
