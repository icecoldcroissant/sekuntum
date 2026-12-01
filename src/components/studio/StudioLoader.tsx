"use client";

import dynamic from "next/dynamic";

/*
 * The studio reads your draft and saved bouquets from this browser and draws
 * with WebGL, so it only ever renders in the browser.
 */
const BouquetStudio = dynamic(() => import("./BouquetStudio"), {
  ssr: false,
  loading: () => (
    <p className="wrap hand" style={{ fontSize: 30, color: "var(--deep-rose)", padding: "48px 0" }}>
      Tobi is laying out the workbench…
    </p>
  ),
});

export function StudioLoader() {
  return <BouquetStudio />;
}
