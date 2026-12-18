"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { arrange, BIND_Y, type Arrangement, type Vec3 } from "@/bouquet/arrange";
import { isContainer, type Bouquet } from "@/bouquet/schema";
import { getFlower } from "@/flowers/catalog";
import { hexOf, type ColourKey } from "@/flowers/palette";
import { Flower, type Look } from "./Flower";
import { MessageCard } from "./MessageCard";
import { Tobi3D } from "./Tobi3D";
import { Greenery, Wrap } from "./Wrap";

const v = (p: Vec3) => new THREE.Vector3(p.x, p.y, p.z);

/** A whole bouquet: arranged stems, greenery, wrap, ribbon and extras. */
export function BouquetModel({
  bouquet,
  look = "pipe",
  onArranged,
}: {
  bouquet: Bouquet;
  look?: Look;
  /** Called with the layout, e.g. to frame a camera around it. */
  onArranged?: (a: Arrangement) => void;
}) {
  const arrangement = useMemo(() => arrange(bouquet), [bouquet]);
  useEffect(() => onArranged?.(arrangement), [arrangement, onArranged]);

  const stems = useMemo(
    () =>
      arrangement.placements.map((p) => ({
        p,
        spec: getFlower(p.flower)!,
        curve: new THREE.CatmullRomCurve3(p.stem.map(v)),
        facing: v(p.facing),
      })),
    [arrangement],
  );

  const { rim, bounds } = arrangement;
  const wrapped = bouquet.wrap.style !== "none";
  const contained = isContainer(bouquet.wrap.style);
  const card = useMemo(
    () => ({
      at: new THREE.Vector3(rim.radius * 0.8, rim.y + 0.95, rim.radius * 0.6),
      // the pick goes down among the stems, or into the box
      from: new THREE.Vector3(rim.radius * 0.25, contained ? rim.y - 0.2 : BIND_Y + 0.3, rim.radius * 0.2),
    }),
    [rim.radius, rim.y, contained],
  );

  return (
    <group>
      {stems.map(({ p, spec, curve, facing }, i) => (
        <Flower
          key={`${bouquet.seed}-${i}-${p.flower}`}
          spec={spec}
          look={look}
          main={hexOf(p.main)}
          detail={hexOf(p.detail)}
          curve={curve}
          facing={facing}
          showLeaves={false}
          seed={bouquet.seed * 31 + i}
        />
      ))}
      <Greenery count={bouquet.greenery} rim={rim} look={look} />
      <Wrap
        style={bouquet.wrap.style}
        rim={rim}
        top={bounds.top}
        paper={hexOf(bouquet.wrap.paper as ColourKey)}
        inner={hexOf(bouquet.wrap.inner as ColourKey)}
        ribbon={hexOf(bouquet.wrap.ribbon as ColourKey)}
      />
      {bouquet.tobi && (
        <Tobi3D
          position={wrapped ? [0, rim.y + 0.05, rim.radius * 1.03] : [0, BIND_Y + 0.55, 0.45]}
          scale={wrapped ? 1 : 0.8}
        />
      )}
      {bouquet.card && (
        <MessageCard
          message={bouquet.card.message || "For you, with love"}
          position={card.at}
          from={card.from}
        />
      )}
    </group>
  );
}
