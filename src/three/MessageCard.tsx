"use client";

import { useEffect, useMemo, useState } from "react";
import * as THREE from "three";

/** A little white card on a pick, with the message in handwriting. */
export function MessageCard({
  message,
  position,
  from,
}: {
  message: string;
  /** Where the card sits. */
  position: THREE.Vector3;
  /** Where its pick goes into the bouquet. */
  from: THREE.Vector3;
}) {
  const [fontsReady, setFontsReady] = useState(false);
  useEffect(() => {
    let alive = true;
    document.fonts?.load('700 48px "Caveat"').then(() => alive && setFontsReady(true), () => {});
    return () => {
      alive = false;
    };
  }, []);

  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 336;
    const x = canvas.getContext("2d")!;
    x.fillStyle = "#ffffff";
    x.fillRect(0, 0, 512, 336);
    x.strokeStyle = "#EE91B3";
    x.lineWidth = 10;
    x.strokeRect(16, 16, 480, 304);
    x.fillStyle = "#8E1F47";
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.font = `700 ${fontsReady ? 54 : 40}px Caveat, "Comic Sans MS", cursive`;
    const lines: string[] = [];
    let line = "";
    for (const word of message.split(/\s+/)) {
      const next = line ? `${line} ${word}` : word;
      if (x.measureText(next).width > 420 && line) {
        lines.push(line);
        line = word;
      } else line = next;
    }
    if (line) lines.push(line);
    const shown = lines.slice(0, 4);
    shown.forEach((l, i) => x.fillText(l, 256, 168 + (i - (shown.length - 1) / 2) * 58));
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }, [message, fontsReady]);

  useEffect(() => () => texture.dispose(), [texture]);

  const pick = useMemo(() => {
    const bottom = new THREE.Vector3(position.x, position.y - 0.36, position.z);
    const curve = new THREE.CatmullRomCurve3([from, from.clone().lerp(bottom, 0.5), bottom]);
    return new THREE.TubeGeometry(curve, 16, 0.02, 6, false);
  }, [position, from]);
  useEffect(() => () => pick.dispose(), [pick]);

  const facing = useMemo(() => {
    const target = new THREE.Vector3(position.x * 2, position.y + 0.25, position.z * 2 + 3);
    const m = new THREE.Matrix4().lookAt(target, position, new THREE.Vector3(0, 1, 0));
    return new THREE.Quaternion().setFromRotationMatrix(m);
  }, [position]);

  return (
    <group>
      <mesh geometry={pick}>
        <meshStandardMaterial color="#C9B8A6" roughness={0.6} />
      </mesh>
      <group position={position} quaternion={facing}>
        <mesh>
          <planeGeometry args={[1.15, 0.75]} />
          <meshStandardMaterial map={texture} roughness={0.9} />
        </mesh>
        <mesh rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[1.15, 0.75]} />
          <meshStandardMaterial map={texture} roughness={0.9} />
        </mesh>
      </group>
    </group>
  );
}
