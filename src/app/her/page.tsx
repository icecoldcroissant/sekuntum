import type { Metadata } from "next";
import HerPage from "@/components/her/HerPage";

export const metadata: Metadata = {
  title: "All about her",
  description: "What she likes, the days that matter, and every bouquet she got.",
};

export default function Page() {
  return <HerPage />;
}
