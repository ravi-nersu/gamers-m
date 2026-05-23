import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getInventoryItemAction } from "@/server/actions/inventory.actions";
import { InventoryDetailClient } from "./detail-client";

export const metadata: Metadata = { title: "Item details" };
export const dynamic = "force-dynamic";

export default async function InventoryDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const item = await getInventoryItemAction(id);
  if (!item) notFound();
  return <InventoryDetailClient item={item} />;
}
