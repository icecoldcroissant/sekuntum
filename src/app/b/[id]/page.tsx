import type { Metadata } from "next";
import { SharedLoader } from "@/components/shared/SharedLoader";

export const metadata: Metadata = {
  title: "A bouquet order",
  description: "A bouquet designed in 3D, with the list of flowers for the florist.",
  robots: { index: false, follow: false },
};

/** The page a florist opens from the link: the bouquet in 3D and the full order. */
export default function SharedBouquetPage() {
  return <SharedLoader />;
}
