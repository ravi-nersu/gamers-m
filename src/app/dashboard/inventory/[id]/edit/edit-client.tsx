"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Save, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { InventoryIcon } from "@/components/inventory/inventory-icon";
import { updateInventoryItemAction } from "@/server/actions/inventory.actions";
import { cn } from "@/lib/utils";

interface Category {
  id: string;
  name: string;
  slug: string;
  icon: string | null;
  color: string | null;
  defaultShelfLifeDays: number | null;
}

interface EditItem {
  id: string;
  name: string;
  description: string | null;
  categoryId: string;
  brand: string | null;
  modelNumber: string | null;
  quantity: number;
  unit: string | null;
  location: string | null;
  purchasePrice: string | null;
  purchaseDate: Date | null;
  expiryDate: Date | null;
  warrantyUntil: Date | null;
  notes: string | null;
}

function toInputDate(d: Date | null): string {
  if (!d) return "";
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toISOString().split("T")[0];
}

export function InventoryEditClient({
  item,
  categories,
}: {
  item: EditItem;
  categories: Category[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [categoryId, setCategoryId] = useState(item.categoryId);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    formData.set("categoryId", categoryId);

    startTransition(async () => {
      const res = await updateInventoryItemAction(item.id, formData);
      if (res.success) {
        toast.success("Item updated");
        router.push(`/dashboard/inventory/${item.id}`);
        router.refresh();
      } else {
        toast.error(res.error);
      }
    });
  }

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div className="flex items-center gap-2">
        <Button asChild variant="ghost" size="icon">
          <Link href={`/dashboard/inventory/${item.id}`}>
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Edit item</h1>
          <p className="text-sm text-muted-foreground">Update the details below</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <Card>
          <CardContent className="p-4 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="inv-name">Item name *</Label>
              <Input
                id="inv-name"
                name="name"
                defaultValue={item.name}
                required
                minLength={2}
                maxLength={200}
              />
            </div>

            <div className="space-y-2">
              <Label>Category *</Label>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {categories.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCategoryId(c.id)}
                    className={cn(
                      "flex flex-col items-center gap-1.5 rounded-xl border p-2.5 transition-all active:scale-95",
                      categoryId === c.id
                        ? "border-primary bg-primary/10 ring-2 ring-primary/30"
                        : "hover:bg-accent"
                    )}
                  >
                    <div
                      className="flex h-9 w-9 items-center justify-center rounded-lg"
                      style={{
                        backgroundColor: `${c.color ?? "#94a3b8"}25`,
                        color: c.color ?? "#475569",
                      }}
                    >
                      <InventoryIcon name={c.icon} className="h-5 w-5" />
                    </div>
                    <span className="text-[10px] text-center leading-tight font-medium">{c.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="inv-brand">Brand</Label>
                <Input id="inv-brand" name="brand" defaultValue={item.brand ?? ""} maxLength={100} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="inv-model">Model</Label>
                <Input
                  id="inv-model"
                  name="modelNumber"
                  defaultValue={item.modelNumber ?? ""}
                  maxLength={100}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-2">
                <Label htmlFor="inv-qty">Quantity *</Label>
                <Input
                  id="inv-qty"
                  name="quantity"
                  type="number"
                  min={1}
                  defaultValue={item.quantity}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="inv-unit">Unit</Label>
                <Input id="inv-unit" name="unit" defaultValue={item.unit ?? ""} maxLength={30} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="inv-loc">Location</Label>
                <Input id="inv-loc" name="location" defaultValue={item.location ?? ""} maxLength={100} />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="inv-price">Purchase price (₹)</Label>
                <Input
                  id="inv-price"
                  name="purchasePrice"
                  type="number"
                  step="0.01"
                  min={0}
                  defaultValue={item.purchasePrice ?? ""}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="inv-pdate">Purchase date</Label>
                <Input
                  id="inv-pdate"
                  name="purchaseDate"
                  type="date"
                  defaultValue={toInputDate(item.purchaseDate)}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="inv-exp">Expiry date</Label>
                <Input
                  id="inv-exp"
                  name="expiryDate"
                  type="date"
                  defaultValue={toInputDate(item.expiryDate)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="inv-warr">Warranty until</Label>
                <Input
                  id="inv-warr"
                  name="warrantyUntil"
                  type="date"
                  defaultValue={toInputDate(item.warrantyUntil)}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="inv-desc">Description</Label>
              <Textarea
                id="inv-desc"
                name="description"
                defaultValue={item.description ?? ""}
                rows={2}
                maxLength={2000}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="inv-notes">Personal notes</Label>
              <Textarea
                id="inv-notes"
                name="notes"
                defaultValue={item.notes ?? ""}
                rows={2}
                maxLength={2000}
              />
            </div>
          </CardContent>
        </Card>

        <div className="sticky bottom-20 z-10 flex gap-2 lg:bottom-4">
          <Button
            type="button"
            variant="outline"
            className="flex-1"
            onClick={() => router.back()}
          >
            Cancel
          </Button>
          <Button type="submit" className="flex-1" disabled={isPending}>
            {isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Saving…
              </>
            ) : (
              <>
                <Save className="h-4 w-4" /> Save changes
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
