import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getInventoryItemAction,
  getInventoryCategoriesAction,
} from "@/server/actions/inventory.actions";
import { InventoryEditClient } from "./edit-client";

export const metadata: Metadata = { title: "Edit item" };
export const dynamic = "force-dynamic";

export default async function InventoryEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [item, categories] = await Promise.all([
    getInventoryItemAction(id),
    getInventoryCategoriesAction(),
  ]);
  if (!item) notFound();
  return <InventoryEditClient item={item} categories={categories} />;
}
