"use client";

import { useMemo, useState, useTransition } from "react";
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
import {
  ImageUploader,
  uploadPendingImages,
  type PendingImage,
} from "@/components/inventory/image-uploader";
import {
  createInventoryItemAction,
  addInventoryImagesAction,
} from "@/server/actions/inventory.actions";
import { cn } from "@/lib/utils";

interface Category {
  id: string;
  name: string;
  slug: string;
  icon: string | null;
  color: string | null;
  defaultShelfLifeDays: number | null;
}

export function InventoryNewClient({ categories }: { categories: Category[] }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [pending, setPending] = useState<PendingImage[]>([]);
  const [categoryId, setCategoryId] = useState("");
  const [purchaseDate, setPurchaseDate] = useState(() => new Date().toISOString().split("T")[0]);

  const selectedCategory = useMemo(
    () => categories.find((c) => c.id === categoryId),
    [categoryId, categories]
  );

  // Derive default expiry from category shelf life when category changes
  const suggestedExpiry = useMemo(() => {
    if (!selectedCategory?.defaultShelfLifeDays) return undefined;
    if (!purchaseDate) return undefined;
    const base = new Date(purchaseDate);
    base.setDate(base.getDate() + selectedCategory.defaultShelfLifeDays);
    return base.toISOString().split("T")[0];
  }, [selectedCategory, purchaseDate]);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formEl = e.currentTarget;
    const formData = new FormData(formEl);
    formData.set("categoryId", categoryId);

    startTransition(async () => {
      const created = await createInventoryItemAction(formData);
      if (!created.success) {
        toast.error(created.error);
        return;
      }

      const itemId = created.data.id;

      if (pending.length > 0) {
        const uploadingToast = toast.loading(`Uploading ${pending.length} image${pending.length > 1 ? "s" : ""}…`);
        try {
          const uploaded = await uploadPendingImages(pending, itemId);
          if (uploaded.length > 0) {
            const res = await addInventoryImagesAction({
              itemId,
              images: uploaded.map((u) => ({
                url: u.url,
                thumbnailUrl: u.thumbnailUrl,
                cloudinaryPublicId: u.cloudinaryPublicId,
                width: u.width,
                height: u.height,
                bytes: u.bytes,
                format: u.format,
                capturedAt: new Date(),
              })),
            });
            toast.dismiss(uploadingToast);
            if (!res.success) toast.error(res.error);
            else toast.success(`Added with ${uploaded.length} image${uploaded.length > 1 ? "s" : ""}`);
          } else {
            toast.dismiss(uploadingToast);
            toast.warning("Item saved, but images failed to upload");
          }
        } catch (err) {
          toast.dismiss(uploadingToast);
          console.error(err);
          toast.error("Item saved, but image upload failed");
        }
      } else {
        toast.success("Item added");
      }

      router.push(`/dashboard/inventory/${itemId}`);
      router.refresh();
    });
  }

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div className="flex items-center gap-2">
        <Button asChild variant="ghost" size="icon">
          <Link href="/dashboard/inventory">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Add to inventory</h1>
          <p className="text-sm text-muted-foreground">Capture details and photos for safekeeping</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Photos first — mobile-friendly */}
        <Card>
          <CardContent className="p-4 space-y-3">
            <Label className="text-sm font-semibold">Photos</Label>
            <ImageUploader pending={pending} onPendingChange={setPending} mode="deferred" />
          </CardContent>
        </Card>

        {/* Basic info */}
        <Card>
          <CardContent className="p-4 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="inv-name">Item name *</Label>
              <Input
                id="inv-name"
                name="name"
                placeholder="e.g. Samsung Microwave, Apples (1kg)"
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
              {!categoryId && (
                <p className="text-xs text-muted-foreground">Pick a category to continue</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="inv-brand">Brand</Label>
                <Input id="inv-brand" name="brand" placeholder="Optional" maxLength={100} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="inv-model">Model</Label>
                <Input id="inv-model" name="modelNumber" placeholder="Optional" maxLength={100} />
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
                  defaultValue={1}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="inv-unit">Unit</Label>
                <Input id="inv-unit" name="unit" placeholder="pcs, kg, L" maxLength={30} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="inv-loc">Location</Label>
                <Input id="inv-loc" name="location" placeholder="Kitchen, Bedroom…" maxLength={100} />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Dates & money */}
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
                  placeholder="0.00"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="inv-pdate">Purchase date</Label>
                <Input
                  id="inv-pdate"
                  name="purchaseDate"
                  type="date"
                  value={purchaseDate}
                  onChange={(e) => setPurchaseDate(e.target.value)}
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
                  defaultValue={suggestedExpiry}
                  key={suggestedExpiry}
                />
                {suggestedExpiry && (
                  <p className="text-[11px] text-muted-foreground">
                    Suggested from category shelf life
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="inv-warr">Warranty until</Label>
                <Input id="inv-warr" name="warrantyUntil" type="date" />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="inv-desc">Description</Label>
              <Textarea
                id="inv-desc"
                name="description"
                placeholder="Color, size, special notes…"
                rows={2}
                maxLength={2000}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="inv-notes">Personal notes</Label>
              <Textarea
                id="inv-notes"
                name="notes"
                placeholder="Receipt #, where you bought it…"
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
          <Button type="submit" className="flex-1" disabled={isPending || !categoryId}>
            {isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Saving…
              </>
            ) : (
              <>
                <Save className="h-4 w-4" /> Save item
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
