import type { Metadata } from "next";
import {
  getInventoryListAction,
  getInventoryStatsAction,
  getInventoryCategoriesAction,
} from "@/server/actions/inventory.actions";
import { InventoryClient } from "./inventory-client";

export const metadata: Metadata = { title: "Home Inventory" };
export const dynamic = "force-dynamic";

export default async function InventoryPage() {
  const [list, stats, categories] = await Promise.all([
    getInventoryListAction({ page: 1, pageSize: 48 }),
    getInventoryStatsAction(),
    getInventoryCategoriesAction(),
  ]);

  return (
    <InventoryClient
      initialData={list}
      stats={stats}
      categories={categories}
    />
  );
}
