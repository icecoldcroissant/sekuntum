"use client";

import { PerformanceMonitor } from "@react-three/drei";
import { Canvas, type CanvasProps } from "@react-three/fiber";
import { useState } from "react";
import { quality as qualityPref, QUALITIES } from "@/lib/prefs";

/**
 * A three.js canvas drawn at the quality picked in settings.
 * Auto starts sharp and drops the resolution if the device can't keep up,
 * then raises it again once things are smooth.
 */
export function QualityCanvas({ gl, children, ...props }: CanvasProps) {
  const q = qualityPref.use();
  const preset = QUALITIES.find((x) => x.id === q)!;
  const screen = typeof window === "undefined" ? 1 : window.devicePixelRatio || 1;
  const top = Math.min(preset.maxDpr, screen);
  const [autoDpr, setAutoDpr] = useState(Math.min(1.5, screen));
  const dpr = q === "auto" ? Math.min(autoDpr, top) : top;
  const glProps = typeof gl === "object" && gl && !("render" in gl) ? gl : {};

  return (
    <Canvas
      // antialiasing is fixed when the drawing context is made, so switching it rebuilds the canvas
      key={preset.antialias ? "aa" : "plain"}
      dpr={dpr}
      gl={{ powerPreference: "high-performance", alpha: true, ...glProps, antialias: preset.antialias }}
      {...props}
    >
      {q === "auto" && (
        <PerformanceMonitor
          flipflops={4}
          onIncline={() => setAutoDpr(Math.min(2, screen))}
          onDecline={() => setAutoDpr(1)}
          onFallback={() => setAutoDpr(1)}
        />
      )}
      {children}
    </Canvas>
  );
}
