import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FlowerStudio } from "@/components/FlowerStudio";
import { CATALOG, getFlower } from "@/flowers/catalog";

export function generateStaticParams() {
  return CATALOG.map((f) => ({ id: f.id }));
}

export async function generateMetadata({ params }: PageProps<"/flowers/[id]">): Promise<Metadata> {
  const { id } = await params;
  const flower = getFlower(id);
  return { title: flower ? flower.name : "Flower not found" };
}

export default async function FlowerPage({ params }: PageProps<"/flowers/[id]">) {
  const { id } = await params;
  if (!getFlower(id)) notFound();
  return <FlowerStudio id={id} />;
}
