"use client";

import dynamic from "next/dynamic";

/* The bouquet is read from the link in the browser and drawn with WebGL. */
const SharedBouquet = dynamic(() => import("./SharedBouquet"), {
  ssr: false,
  loading: () => (
    <p className="wrap hand" style={{ fontSize: 30, color: "var(--deep-rose)", padding: "48px 0" }}>
      Unwrapping the order…
    </p>
  ),
});

export function SharedLoader() {
  return <SharedBouquet />;
}
