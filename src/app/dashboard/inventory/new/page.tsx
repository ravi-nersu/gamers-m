import type { Metadata } from "next";
import { getInventoryCategoriesAction } from "@/server/actions/inventory.actions";
import { InventoryNewClient } from "./new-client";

export const metadata: Metadata = { title: "Add inventory item" };
export const dynamic = "force-dynamic";

export default async function InventoryNewPage() {
  const categories = await getInventoryCategoriesAction();
  return <InventoryNewClient categories={categories} />;
}
