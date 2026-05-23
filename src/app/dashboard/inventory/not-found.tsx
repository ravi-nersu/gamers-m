import Link from "next/link";
import { Package } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function InventoryNotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-muted text-muted-foreground/60">
        <Package className="h-8 w-8" />
      </div>
      <h2 className="mt-4 text-xl font-semibold">Item not found</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        This inventory item may have been removed.
      </p>
      <Button asChild className="mt-4">
        <Link href="/dashboard/inventory">Back to inventory</Link>
      </Button>
    </div>
  );
}
